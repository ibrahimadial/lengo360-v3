import { useState, useEffect } from 'react';
import { Building2, Users, DollarSign, TrendingUp, Activity, CheckCircle, AlertCircle, Calendar, HeadphonesIcon, Network, CreditCard, MessageSquare, Crown, Zap, Star } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useCompanyCurrency } from '../../hooks/useCompanyCurrency';

interface Stats {
  totalCompanies: number;
  activeCompanies: number;
  totalUsers: number;
  activeSubscriptions: number;
  monthlyRevenue: number;
  pendingInvoices: number;
  openTickets: number;
  upcomingEvents: number;
  vipTickets: number;
  activeNetworkPacks: number;
}

interface PlanDistribution {
  plan_name: string;
  count: number;
  revenue: number;
  color: string;
}

interface TopCompany {
  id: string;
  name: string;
  plan_name: string;
  total_paid: number;
  user_count: number;
}

interface MonthlyRevenue {
  month: string;
  revenue: number;
}

export default function PlatformDashboard() {
  const { currency } = useCompanyCurrency();
  const [stats, setStats] = useState<Stats>({
    totalCompanies: 0,
    activeCompanies: 0,
    totalUsers: 0,
    activeSubscriptions: 0,
    monthlyRevenue: 0,
    pendingInvoices: 0,
    openTickets: 0,
    upcomingEvents: 0,
    vipTickets: 0,
    activeNetworkPacks: 0
  });
  const [planDistribution, setPlanDistribution] = useState<PlanDistribution[]>([]);
  const [topCompanies, setTopCompanies] = useState<TopCompany[]>([]);
  const [monthlyRevenues, setMonthlyRevenues] = useState<MonthlyRevenue[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
    loadPlanDistribution();
    loadTopCompanies();
    loadMonthlyRevenues();

    const companiesChannel = supabase
      .channel('platform-admin-updates')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'companies' }, () => {
        loadStats();
        loadTopCompanies();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'company_subscriptions' }, () => {
        loadStats();
        loadPlanDistribution();
        loadTopCompanies();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'subscription_payments' }, () => {
        loadStats();
        loadMonthlyRevenues();
        loadTopCompanies();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, () => {
        loadStats();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(companiesChannel);
    };
  }, []);

  const loadStats = async () => {
    try {
      const adminData = sessionStorage.getItem('portal_admin');
      if (!adminData) {
        return;
      }

      const admin = JSON.parse(adminData);
      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/portal-admin-stats`;

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
        },
        body: JSON.stringify({ admin_id: admin.id }),
      });

      const data = await response.json();

      if (!response.ok || data.error) {
        return;
      }

      const { count: eventsCount } = await supabase
        .from('private_events')
        .select('*', { count: 'exact', head: true })
        .eq('is_active', true)
        .gte('date', new Date().toISOString().split('T')[0]);

      const { count: vipTicketsCount } = await supabase
        .from('vip_support_tickets')
        .select('*', { count: 'exact', head: true })
        .in('status', ['open', 'in_progress']);

      const { count: networkPacksCount } = await supabase
        .from('company_network_packs')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'active')
        .gte('expires_at', new Date().toISOString());

      setStats({
        ...data.stats,
        upcomingEvents: eventsCount || 0,
        vipTickets: vipTicketsCount || 0,
        activeNetworkPacks: networkPacksCount || 0
      });
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  const loadPlanDistribution = async () => {
    try {
      const { data: subscriptions, error } = await supabase
        .from('company_subscriptions')
        .select(`
          subscription_plans (
            name
          )
        `)
        .eq('status', 'active');

      if (error) throw error;

      const { data: payments } = await supabase
        .from('subscription_payments')
        .select('subscription_id, amount, currency')
        .eq('status', 'completed');

      const planColors: { [key: string]: string } = {
        'Free': 'bg-gray-500',
        'Standard': 'bg-blue-500',
        'Premium': 'bg-purple-500',
        'Enterprise': 'bg-yellow-500'
      };

      const distribution: { [key: string]: { count: number; revenue: number } } = {};

      subscriptions?.forEach((sub: any) => {
        const planName = sub.subscription_plans?.name || 'Unknown';
        if (!distribution[planName]) {
          distribution[planName] = { count: 0, revenue: 0 };
        }
        distribution[planName].count++;
      });

      payments?.forEach((payment: any) => {
        const sub = subscriptions?.find((s: any) => s.id === payment.subscription_id);
        if (sub) {
          const planName = sub.subscription_plans?.name || 'Unknown';
          if (distribution[planName]) {
            distribution[planName].revenue += parseFloat(payment.amount);
          }
        }
      });

      const result = Object.entries(distribution).map(([plan_name, data]) => ({
        plan_name,
        count: data.count,
        revenue: data.revenue,
        color: planColors[plan_name] || 'bg-gray-500'
      }));

      setPlanDistribution(result);
    } catch (error) {
    }
  };

  const loadTopCompanies = async () => {
    try {
      const { data: companies, error } = await supabase
        .from('companies')
        .select(`
          id,
          name,
          company_subscriptions!inner (
            subscription_plans (
              name
            )
          )
        `)
        .eq('company_subscriptions.status', 'active')
        .limit(5);

      if (error) throw error;

      const { data: allPayments } = await supabase
        .from('subscription_payments')
        .select('company_id, amount')
        .eq('status', 'completed');

      const { data: userCounts } = await supabase
        .rpc('get_companies_with_user_count');

      const companiesWithStats = companies?.map((company: any) => {
        const total_paid = allPayments
          ?.filter(p => p.company_id === company.id)
          .reduce((sum, p) => sum + parseFloat(p.amount), 0) || 0;

        const userCountData = userCounts?.find((u: any) => u.company_id === company.id);
        const user_count = userCountData?.user_count || 0;

        return {
          id: company.id,
          name: company.name,
          plan_name: company.company_subscriptions?.[0]?.subscription_plans?.name || 'Free',
          total_paid,
          user_count
        };
      }) || [];

      companiesWithStats.sort((a, b) => b.total_paid - a.total_paid);

      setTopCompanies(companiesWithStats.slice(0, 5));
    } catch (error) {
    }
  };

  const loadMonthlyRevenues = async () => {
    try {
      const sixMonthsAgo = new Date();
      sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

      const { data: payments, error } = await supabase
        .from('subscription_payments')
        .select('amount, created_at')
        .eq('status', 'completed')
        .gte('created_at', sixMonthsAgo.toISOString());

      if (error) throw error;

      const monthlyData: { [key: string]: number } = {};

      payments?.forEach((payment) => {
        const date = new Date(payment.created_at);
        const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
        if (!monthlyData[monthKey]) {
          monthlyData[monthKey] = 0;
        }
        monthlyData[monthKey] += parseFloat(payment.amount);
      });

      const result = Object.entries(monthlyData)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([month, revenue]) => ({
          month: new Date(month + '-01').toLocaleDateString('fr-FR', { month: 'short', year: 'numeric' }),
          revenue
        }));

      setMonthlyRevenues(result);
    } catch (error) {
    }
  };

  const formatRevenue = (amount: number): string => {
    if (amount >= 1000000000) {
      return `${(amount / 1000000000).toFixed(1)}B`;
    }
    return amount.toLocaleString('fr-FR');
  };

  const primaryCards = [
    {
      title: 'Entreprises',
      value: stats.totalCompanies,
      subtitle: `${stats.activeCompanies} actives`,
      icon: Building2,
      color: 'text-blue-600',
      bg: 'bg-blue-50'
    },
    {
      title: 'Utilisateurs',
      value: stats.totalUsers,
      subtitle: 'Total',
      icon: Users,
      color: 'text-green-600',
      bg: 'bg-green-50'
    },
    {
      title: 'Revenu mensuel',
      value: stats.monthlyRevenue >= 1000000000
        ? `${(stats.monthlyRevenue / 1000000000).toFixed(1)}B`
        : stats.monthlyRevenue.toLocaleString('fr-FR'),
      subtitle: 'GNF',
      icon: DollarSign,
      color: 'text-yellow-600',
      bg: 'bg-yellow-50'
    },
    {
      title: 'Abonnements actifs',
      value: stats.activeSubscriptions,
      subtitle: 'Plans',
      icon: CheckCircle,
      color: 'text-purple-600',
      bg: 'bg-purple-50'
    }
  ];

  const secondaryCards = [
    {
      title: 'Packs Réseau',
      value: stats.activeNetworkPacks,
      icon: Network,
      color: 'text-indigo-600'
    },
    {
      title: 'Événements',
      value: stats.upcomingEvents,
      icon: Calendar,
      color: 'text-pink-600'
    },
    {
      title: 'Support VIP',
      value: stats.vipTickets,
      icon: HeadphonesIcon,
      color: 'text-orange-600'
    },
    {
      title: 'Factures',
      value: stats.pendingInvoices,
      icon: CreditCard,
      color: 'text-red-600'
    },
    {
      title: 'Tickets',
      value: stats.openTickets,
      icon: MessageSquare,
      color: 'text-teal-600'
    }
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {primaryCards.map((card, index) => (
          <div key={index} className="bg-white rounded-lg border border-gray-200 p-4 hover:shadow-md transition-shadow">
            <div className="flex items-center gap-3 mb-3">
              <div className={`w-10 h-10 ${card.bg} rounded-lg flex items-center justify-center`}>
                <card.icon className={card.color} size={20} />
              </div>
              <h3 className="text-sm font-medium text-gray-600">{card.title}</h3>
            </div>
            <p className="text-2xl font-bold text-gray-900">{card.value}</p>
            <p className="text-xs text-gray-500 mt-1">{card.subtitle}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {secondaryCards.map((card, index) => (
          <div key={index} className="bg-white rounded-lg border border-gray-200 p-4 hover:border-gray-300 transition-colors">
            <div className="flex flex-col items-center text-center">
              <card.icon className={`${card.color} mb-2`} size={24} />
              <p className="text-2xl font-bold text-gray-900">{card.value}</p>
              <p className="text-xs text-gray-600 mt-1">{card.title}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white rounded-lg border border-gray-200 p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-gray-900">Évolution des revenus</h3>
              <p className="text-xs text-gray-500 mt-0.5">6 derniers mois</p>
            </div>
            <TrendingUp size={18} className="text-green-500" />
          </div>
          <div className="space-y-3">
            {monthlyRevenues.length === 0 ? (
              <p className="text-sm text-gray-500 text-center py-6">Aucune donnée disponible</p>
            ) : (
              <>
                <div className="flex items-end justify-between gap-2 h-32">
                  {monthlyRevenues.map((month, index) => {
                    const maxRevenue = Math.max(...monthlyRevenues.map(m => m.revenue));
                    const heightPercentage = maxRevenue > 0 ? (month.revenue / maxRevenue) * 100 : 0;
                    const isCurrentMonth = index === monthlyRevenues.length - 1;

                    return (
                      <div key={index} className="flex-1 flex flex-col items-center gap-1">
                        <div className="w-full flex items-end justify-center h-28">
                          <div
                            className={`w-full ${isCurrentMonth ? 'bg-green-500' : 'bg-blue-500'} rounded-t transition-all hover:opacity-80`}
                            style={{ height: `${heightPercentage}%` }}
                            title={`${month.month}: ${formatRevenue(month.revenue)} GNF`}
                          ></div>
                        </div>
                        <span className="text-[10px] text-gray-500 text-center leading-tight">
                          {month.month.split(' ')[0]}
                        </span>
                      </div>
                    );
                  })}
                </div>
                <div className="pt-3 border-t border-gray-100">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-gray-50 rounded-lg p-2">
                      <p className="text-xs text-gray-500">Mois en cours</p>
                      <p className="text-sm font-bold text-gray-900 mt-0.5">
                        {monthlyRevenues.length > 0 ? formatRevenue(monthlyRevenues[monthlyRevenues.length - 1].revenue) : '0'} GNF
                      </p>
                    </div>
                    <div className="bg-gray-50 rounded-lg p-2">
                      <p className="text-xs text-gray-500">Moyenne</p>
                      <p className="text-sm font-bold text-gray-900 mt-0.5">
                        {monthlyRevenues.length > 0
                          ? formatRevenue(monthlyRevenues.reduce((sum, m) => sum + m.revenue, 0) / monthlyRevenues.length)
                          : '0'} GNF
                      </p>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        <div className="bg-white rounded-lg border border-gray-200 p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold text-gray-900">Top entreprises</h3>
            <Crown size={18} className="text-yellow-500" />
          </div>
          <div className="space-y-3">
            {topCompanies.length === 0 ? (
              <p className="text-sm text-gray-500 text-center py-6">Aucune entreprise trouvée</p>
            ) : (
              topCompanies.map((company, index) => (
                <div key={company.id} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                  <div className={`w-8 h-8 flex items-center justify-center rounded-full ${
                    index === 0 ? 'bg-yellow-100' :
                    index === 1 ? 'bg-gray-200' :
                    index === 2 ? 'bg-orange-100' :
                    'bg-gray-100'
                  }`}>
                    {index === 0 ? (
                      <Crown className="text-yellow-600" size={16} />
                    ) : index === 1 ? (
                      <Star className="text-gray-600" size={16} />
                    ) : index === 2 ? (
                      <Zap className="text-orange-600" size={16} />
                    ) : (
                      <span className="text-xs font-bold text-gray-600">{index + 1}</span>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">{company.name}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-xs px-2 py-0.5 bg-blue-100 text-blue-700 rounded">
                        {company.plan_name}
                      </span>
                      <span className="text-xs text-gray-500">
                        {company.user_count} utilisateur{company.user_count > 1 ? 's' : ''}
                      </span>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-gray-900">
                      {formatRevenue(company.total_paid)}
                    </p>
                    <p className="text-xs text-gray-500">GNF</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
