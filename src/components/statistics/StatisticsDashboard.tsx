import { useState, useEffect } from 'react';
import {
  TrendingUp, TrendingDown, DollarSign, ShoppingCart, Users, Package,
  FileText, Calendar, BarChart3, PieChart, LineChart, Activity,
  ArrowUpRight, ArrowDownRight, Filter, Download, RefreshCw
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { formatCurrency } from '../../utils/formatCurrency';

interface PeriodStats {
  revenue: number;
  sales: number;
  newClients: number;
  avgOrderValue: number;
  previousRevenue?: number;
  previousSales?: number;
}

interface TopProduct {
  name: string;
  quantity: number;
  revenue: number;
}

interface MonthlyData {
  month: string;
  revenue: number;
  sales: number;
}

export default function StatisticsDashboard() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState<'week' | 'month' | 'quarter' | 'year'>('month');
  const [stats, setStats] = useState<PeriodStats>({
    revenue: 0,
    sales: 0,
    newClients: 0,
    avgOrderValue: 0
  });
  const [topProducts, setTopProducts] = useState<TopProduct[]>([]);
  const [monthlyData, setMonthlyData] = useState<MonthlyData[]>([]);
  const [currency, setCurrency] = useState('XOF');

  useEffect(() => {
    if (user) {
      loadStatistics();
      loadCurrency();
    }
  }, [user, period]);

  const loadCurrency = async () => {
    if (!user) return;

    const { data: profile } = await supabase
      .from('profiles')
      .select('company_id')
      .eq('id', user.id)
      .single();

    if (profile?.company_id) {
      const { data: company } = await supabase
        .from('companies')
        .select('currency')
        .eq('id', profile.company_id)
        .single();

      if (company) {
        setCurrency(company.currency || 'XOF');
      }
    }
  };

  const getPeriodDates = () => {
    const now = new Date();
    const startDate = new Date();
    const previousStartDate = new Date();
    const previousEndDate = new Date();

    switch (period) {
      case 'week':
        startDate.setDate(now.getDate() - 7);
        previousStartDate.setDate(now.getDate() - 14);
        previousEndDate.setDate(now.getDate() - 7);
        break;
      case 'month':
        startDate.setMonth(now.getMonth() - 1);
        previousStartDate.setMonth(now.getMonth() - 2);
        previousEndDate.setMonth(now.getMonth() - 1);
        break;
      case 'quarter':
        startDate.setMonth(now.getMonth() - 3);
        previousStartDate.setMonth(now.getMonth() - 6);
        previousEndDate.setMonth(now.getMonth() - 3);
        break;
      case 'year':
        startDate.setFullYear(now.getFullYear() - 1);
        previousStartDate.setFullYear(now.getFullYear() - 2);
        previousEndDate.setFullYear(now.getFullYear() - 1);
        break;
    }

    return {
      startDate: startDate.toISOString(),
      endDate: now.toISOString(),
      previousStartDate: previousStartDate.toISOString(),
      previousEndDate: previousEndDate.toISOString()
    };
  };

  const loadStatistics = async () => {
    if (!user) return;

    setLoading(true);
    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .single();

      if (!profile?.company_id) return;

      const { startDate, endDate, previousStartDate, previousEndDate } = getPeriodDates();

      const [invoicesData, previousInvoicesData, clientsData, topProductsData, monthlyDataResult] = await Promise.all([
        supabase
          .from('invoices')
          .select('total_amount, created_at')
          .eq('company_id', profile.company_id)
          .not('invoice_number', 'like', 'INV-SUB-%')
          .gte('created_at', startDate)
          .lte('created_at', endDate),
        supabase
          .from('invoices')
          .select('total_amount')
          .eq('company_id', profile.company_id)
          .not('invoice_number', 'like', 'INV-SUB-%')
          .gte('created_at', previousStartDate)
          .lte('created_at', previousEndDate),
        supabase
          .from('customers')
          .select('id')
          .eq('company_id', profile.company_id)
          .gte('created_at', startDate)
          .lte('created_at', endDate),
        supabase
          .from('invoice_items')
          .select(`
            product_name,
            quantity,
            total_price,
            invoices!inner(company_id, created_at, invoice_number)
          `)
          .eq('invoices.company_id', profile.company_id)
          .not('invoices.invoice_number', 'like', 'INV-SUB-%')
          .gte('invoices.created_at', startDate)
          .lte('invoices.created_at', endDate),
        supabase
          .from('invoices')
          .select('total_amount, created_at')
          .eq('company_id', profile.company_id)
          .not('invoice_number', 'like', 'INV-SUB-%')
          .gte('created_at', new Date(new Date().setMonth(new Date().getMonth() - 12)).toISOString())
      ]);

      const revenue = invoicesData.data?.reduce((sum, inv) => sum + (inv.total_amount || 0), 0) || 0;
      const sales = invoicesData.data?.length || 0;
      const newClients = clientsData.data?.length || 0;
      const avgOrderValue = sales > 0 ? revenue / sales : 0;

      const previousRevenue = previousInvoicesData.data?.reduce((sum, inv) => sum + (inv.total_amount || 0), 0) || 0;
      const previousSales = previousInvoicesData.data?.length || 0;

      setStats({
        revenue,
        sales,
        newClients,
        avgOrderValue,
        previousRevenue,
        previousSales
      });

      const productsMap = new Map<string, { quantity: number; revenue: number }>();
      topProductsData.data?.forEach(item => {
        const existing = productsMap.get(item.product_name) || { quantity: 0, revenue: 0 };
        productsMap.set(item.product_name, {
          quantity: existing.quantity + item.quantity,
          revenue: existing.revenue + item.total_price
        });
      });

      const sortedProducts = Array.from(productsMap.entries())
        .map(([name, data]) => ({ name, ...data }))
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, 5);

      setTopProducts(sortedProducts);

      const monthsMap = new Map<string, { revenue: number; sales: number }>();
      monthlyDataResult.data?.forEach(inv => {
        const month = new Date(inv.created_at).toLocaleDateString('fr-FR', { month: 'short', year: 'numeric' });
        const existing = monthsMap.get(month) || { revenue: 0, sales: 0 };
        monthsMap.set(month, {
          revenue: existing.revenue + inv.total_amount,
          sales: existing.sales + 1
        });
      });

      const sortedMonthly = Array.from(monthsMap.entries())
        .map(([month, data]) => ({ month, ...data }))
        .sort((a, b) => new Date(a.month).getTime() - new Date(b.month).getTime())
        .slice(-6);

      setMonthlyData(sortedMonthly);

    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  const calculateChange = (current: number, previous: number) => {
    if (!previous || previous === 0) return 0;
    return ((current - previous) / previous) * 100;
  };

  const revenueChange = stats.previousRevenue ? calculateChange(stats.revenue, stats.previousRevenue) : 0;
  const salesChange = stats.previousSales ? calculateChange(stats.sales, stats.previousSales) : 0;

  const StatCard = ({
    title,
    value,
    icon: Icon,
    change,
    format = 'number',
    color = 'blue'
  }: {
    title: string;
    value: number;
    icon: any;
    change?: number;
    format?: 'number' | 'currency';
    color?: string;
  }) => {
    const colorClasses = {
      blue: 'bg-blue-500',
      green: 'bg-green-500',
      orange: 'bg-orange-500',
      purple: 'bg-purple-500'
    };

    return (
      <div className="bg-white rounded-xl p-6 border border-gray-200 hover:shadow-lg transition-all">
        <div className="flex items-center justify-between mb-4">
          <div className={`w-12 h-12 ${colorClasses[color as keyof typeof colorClasses] || colorClasses.blue} rounded-lg flex items-center justify-center`}>
            <Icon className="text-white" size={24} />
          </div>
          {change !== undefined && (
            <div className={`flex items-center gap-1 text-sm font-semibold ${change >= 0 ? 'text-green-600' : 'text-red-600'}`}>
              {change >= 0 ? <ArrowUpRight size={16} /> : <ArrowDownRight size={16} />}
              {Math.abs(change).toFixed(1)}%
            </div>
          )}
        </div>
        <h3 className="text-gray-600 text-sm font-medium mb-1">{title}</h3>
        <p className="text-2xl font-bold text-gray-900">
          {format === 'currency' ? formatCurrency(value, currency) : value.toLocaleString()}
        </p>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="flex items-center gap-3 text-gray-600">
          <RefreshCw className="animate-spin" size={24} />
          <span className="text-lg">Chargement des statistiques...</span>
        </div>
      </div>
    );
  }

  const maxMonthlyRevenue = Math.max(...monthlyData.map(m => m.revenue), 1);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Statistiques</h1>
          <p className="text-gray-600 mt-1">Analyse détaillée de vos performances</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 bg-white rounded-lg border border-gray-200 p-1">
            {(['week', 'month', 'quarter', 'year'] as const).map((p) => (
              <button
                key={p}
                onClick={() => setPeriod(p)}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                  period === p
                    ? 'bg-blue-600 text-white'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                {p === 'week' ? 'Semaine' : p === 'month' ? 'Mois' : p === 'quarter' ? 'Trimestre' : 'Année'}
              </button>
            ))}
          </div>
          <button
            onClick={loadStatistics}
            className="p-2 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
            title="Actualiser"
          >
            <RefreshCw size={20} className="text-gray-600" />
          </button>
        </div>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Chiffre d'affaires"
          value={stats.revenue}
          icon={DollarSign}
          change={revenueChange}
          format="currency"
          color="green"
        />
        <StatCard
          title="Nombre de ventes"
          value={stats.sales}
          icon={ShoppingCart}
          change={salesChange}
          color="blue"
        />
        <StatCard
          title="Nouveaux clients"
          value={stats.newClients}
          icon={Users}
          color="orange"
        />
        <StatCard
          title="Panier moyen"
          value={stats.avgOrderValue}
          icon={Activity}
          format="currency"
          color="purple"
        />
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl p-6 border border-gray-200">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                <LineChart className="text-blue-600" size={20} />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-900">Évolution du CA</h3>
                <p className="text-sm text-gray-600">6 derniers mois</p>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            {monthlyData.map((data, index) => (
              <div key={index} className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium text-gray-700">{data.month}</span>
                  <span className="font-semibold text-gray-900">{formatCurrency(data.revenue, currency)}</span>
                </div>
                <div className="w-full bg-gray-100 rounded-full h-2.5">
                  <div
                    className="bg-gradient-to-r from-blue-500 to-blue-600 h-2.5 rounded-full transition-all"
                    style={{ width: `${(data.revenue / maxMonthlyRevenue) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          {monthlyData.length === 0 && (
            <div className="text-center py-12 text-gray-500">
              <BarChart3 size={48} className="mx-auto mb-3 opacity-50" />
              <p>Aucune donnée disponible</p>
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl p-6 border border-gray-200">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                <Package className="text-green-600" size={20} />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-900">Top Produits</h3>
                <p className="text-sm text-gray-600">Les plus vendus</p>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            {topProducts.map((product, index) => (
              <div key={index} className="flex items-center gap-4">
                <div className="flex-shrink-0">
                  <div className="w-10 h-10 bg-gradient-to-br from-green-400 to-green-600 rounded-lg flex items-center justify-center">
                    <span className="text-white font-bold">{index + 1}</span>
                  </div>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-gray-900 truncate">{product.name}</p>
                  <p className="text-sm text-gray-600">{product.quantity} unités vendues</p>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-gray-900">{formatCurrency(product.revenue, currency)}</p>
                </div>
              </div>
            ))}
          </div>

          {topProducts.length === 0 && (
            <div className="text-center py-12 text-gray-500">
              <Package size={48} className="mx-auto mb-3 opacity-50" />
              <p>Aucun produit vendu</p>
            </div>
          )}
        </div>
      </div>

      <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-6 border border-blue-200">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-blue-600 rounded-lg flex items-center justify-center">
              <TrendingUp className="text-white" size={24} />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-900">Analyse rapide</h3>
              <p className="text-gray-700 mt-1">
                {revenueChange >= 0 ? (
                  <>Vos performances sont en hausse de <span className="font-bold text-green-700">{revenueChange.toFixed(1)}%</span> par rapport à la période précédente.</>
                ) : (
                  <>Vos performances sont en baisse de <span className="font-bold text-red-700">{Math.abs(revenueChange).toFixed(1)}%</span> par rapport à la période précédente.</>
                )}
              </p>
              {stats.avgOrderValue > 0 && (
                <p className="text-gray-700 mt-2">
                  Le panier moyen est de <span className="font-bold">{formatCurrency(stats.avgOrderValue, currency)}</span>.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
