import { useState, useEffect } from 'react';
import { BarChart3, TrendingUp, Users, Building2, DollarSign, Activity, Calendar, Download, RefreshCw } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useCompanyCurrency } from '../../hooks/useCompanyCurrency';

interface AnalyticsData {
  totalCompanies: number;
  activeCompanies: number;
  totalUsers: number;
  totalRevenue: number;
  monthlyRevenue: number;
  newCompaniesThisMonth: number;
  churnRate: number;
  averageSubscriptionValue: number;
}

interface ChartData {
  month: string;
  revenue: number;
  companies: number;
  users: number;
}

export default function AnalyticsManager() {
  const { currency } = useCompanyCurrency();
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [chartData, setChartData] = useState<ChartData[]>([]);
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState<'7d' | '30d' | '90d' | '1y'>('30d');
  const [selectedMetric, setSelectedMetric] = useState<'revenue' | 'companies' | 'users'>('revenue');

  useEffect(() => {
    loadAnalytics();
  }, [dateRange]);

  const loadAnalytics = async () => {
    try {
      setLoading(true);
      await Promise.all([
        loadOverviewData(),
        loadChartData()
      ]);
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  const loadOverviewData = async () => {
    const { data: companies } = await supabase
      .from('companies')
      .select('id, created_at')
      .neq('id', '00000000-0000-0000-0000-000000000000');

    const { data: subscriptions } = await supabase
      .from('company_subscriptions')
      .select('status, price, created_at, company_id')
      .neq('company_id', '00000000-0000-0000-0000-000000000000');

    const { data: profiles } = await supabase
      .from('profiles')
      .select('id, created_at, company_id')
      .neq('company_id', '00000000-0000-0000-0000-000000000000');

    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const totalCompanies = companies?.length || 0;
    const totalUsers = profiles?.length || 0;

    const activeSubscriptions = subscriptions?.filter(s => s.status === 'active') || [];
    const activeCompanies = activeSubscriptions.length;

    const totalRevenue = activeSubscriptions.reduce((sum, s) => sum + (s.price || 0), 0);

    const newCompaniesThisMonth = companies?.filter(c =>
      new Date(c.created_at) >= startOfMonth
    ).length || 0;

    const cancelledThisMonth = subscriptions?.filter(s =>
      s.status === 'cancelled' && new Date(s.created_at) >= startOfMonth
    ).length || 0;

    const churnRate = activeCompanies > 0 ? (cancelledThisMonth / activeCompanies) * 100 : 0;

    const averageSubscriptionValue = activeSubscriptions.length > 0
      ? totalRevenue / activeSubscriptions.length
      : 0;

    const monthlyRevenue = activeSubscriptions.reduce((sum, s) => {
      const price = s.price || 0;
      return sum + price;
    }, 0);

    setAnalytics({
      totalCompanies,
      activeCompanies,
      totalUsers,
      totalRevenue,
      monthlyRevenue,
      newCompaniesThisMonth,
      churnRate,
      averageSubscriptionValue
    });
  };

  const loadChartData = async () => {
    const months = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Jul', 'Aoû', 'Sep', 'Oct', 'Nov', 'Déc'];
    const data: ChartData[] = [];

    for (let i = 11; i >= 0; i--) {
      const date = new Date();
      date.setMonth(date.getMonth() - i);
      const monthName = months[date.getMonth()];

      const startOfMonth = new Date(date.getFullYear(), date.getMonth(), 1);
      const endOfMonth = new Date(date.getFullYear(), date.getMonth() + 1, 0);

      const { data: companies } = await supabase
        .from('companies')
        .select('id')
        .neq('id', '00000000-0000-0000-0000-000000000000')
        .gte('created_at', startOfMonth.toISOString())
        .lte('created_at', endOfMonth.toISOString());

      const { data: subscriptions } = await supabase
        .from('company_subscriptions')
        .select('price')
        .eq('status', 'active')
        .neq('company_id', '00000000-0000-0000-0000-000000000000')
        .gte('created_at', startOfMonth.toISOString())
        .lte('created_at', endOfMonth.toISOString());

      const { data: users } = await supabase
        .from('profiles')
        .select('id')
        .neq('company_id', '00000000-0000-0000-0000-000000000000')
        .gte('created_at', startOfMonth.toISOString())
        .lte('created_at', endOfMonth.toISOString());

      const revenue = subscriptions?.reduce((sum, s) => sum + (s.price || 0), 0) || 0;

      data.push({
        month: monthName,
        revenue,
        companies: companies?.length || 0,
        users: users?.length || 0
      });
    }

    setChartData(data);
  };

  const handleExport = () => {
    if (!analytics) return;

    const data = {
      date: new Date().toISOString(),
      overview: analytics,
      chartData
    };

    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `analytics_${new Date().toISOString()}.json`;
    link.click();
  };

  const maxValue = Math.max(...chartData.map(d => {
    switch (selectedMetric) {
      case 'revenue': return d.revenue;
      case 'companies': return d.companies;
      case 'users': return d.users;
      default: return 0;
    }
  }));

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Chargement des analyses...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Analyses</h2>
          <p className="text-gray-600 mt-1">Vue d'ensemble des performances de la plateforme</p>
        </div>
        <div className="flex gap-3">
          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value as any)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="7d">7 derniers jours</option>
            <option value="30d">30 derniers jours</option>
            <option value="90d">90 derniers jours</option>
            <option value="1y">1 an</option>
          </select>
          <button
            onClick={loadAnalytics}
            className="flex items-center gap-2 bg-gray-100 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-200 transition-colors"
          >
            <RefreshCw size={20} />
            Actualiser
          </button>
          <button
            onClick={handleExport}
            className="flex items-center gap-2 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors"
          >
            <Download size={20} />
            Exporter
          </button>
        </div>
      </div>

      {analytics && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 bg-blue-100 rounded-lg">
                  <Building2 className="text-blue-600" size={24} />
                </div>
                <TrendingUp className="text-green-500" size={20} />
              </div>
              <h3 className="text-gray-600 text-sm font-medium">Total Entreprises</h3>
              <p className="text-3xl font-bold text-gray-900 mt-2">{analytics.totalCompanies}</p>
              <p className="text-sm text-gray-500 mt-2">
                {analytics.activeCompanies} actives
              </p>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 bg-green-100 rounded-lg">
                  <Users className="text-green-600" size={24} />
                </div>
                <TrendingUp className="text-green-500" size={20} />
              </div>
              <h3 className="text-gray-600 text-sm font-medium">Total Utilisateurs</h3>
              <p className="text-3xl font-bold text-gray-900 mt-2">{analytics.totalUsers}</p>
              <p className="text-sm text-gray-500 mt-2">
                Inscrits sur la plateforme
              </p>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 bg-purple-100 rounded-lg">
                  <DollarSign className="text-purple-600" size={24} />
                </div>
                <TrendingUp className="text-green-500" size={20} />
              </div>
              <h3 className="text-gray-600 text-sm font-medium">Revenu Mensuel</h3>
              <p className="text-3xl font-bold text-gray-900 mt-2">
                {analytics.monthlyRevenue.toLocaleString('fr-FR')} {currency}
              </p>
              <p className="text-sm text-gray-500 mt-2">
                MRR (Monthly Recurring Revenue)
              </p>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 bg-orange-100 rounded-lg">
                  <Activity className="text-orange-600" size={24} />
                </div>
                <TrendingUp className="text-green-500" size={20} />
              </div>
              <h3 className="text-gray-600 text-sm font-medium">Nouvelles Entreprises</h3>
              <p className="text-3xl font-bold text-gray-900 mt-2">
                {analytics.newCompaniesThisMonth}
              </p>
              <p className="text-sm text-gray-500 mt-2">
                Ce mois-ci
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Taux de Désabonnement</h3>
              <p className="text-4xl font-bold text-gray-900">{analytics.churnRate.toFixed(1)}%</p>
              <p className="text-sm text-gray-500 mt-2">Churn rate mensuel</p>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Valeur Moyenne</h3>
              <p className="text-4xl font-bold text-gray-900">
                {analytics.averageSubscriptionValue.toLocaleString('fr-FR')} {currency}
              </p>
              <p className="text-sm text-gray-500 mt-2">Par abonnement</p>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Revenu Total</h3>
              <p className="text-4xl font-bold text-gray-900">
                {analytics.totalRevenue.toLocaleString('fr-FR')} {currency}
              </p>
              <p className="text-sm text-gray-500 mt-2">Toutes les périodes</p>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-semibold text-gray-900">Évolution sur 12 mois</h3>
              <div className="flex gap-2">
                <button
                  onClick={() => setSelectedMetric('revenue')}
                  className={`px-4 py-2 rounded-lg transition-colors ${
                    selectedMetric === 'revenue'
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  Revenus
                </button>
                <button
                  onClick={() => setSelectedMetric('companies')}
                  className={`px-4 py-2 rounded-lg transition-colors ${
                    selectedMetric === 'companies'
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  Entreprises
                </button>
                <button
                  onClick={() => setSelectedMetric('users')}
                  className={`px-4 py-2 rounded-lg transition-colors ${
                    selectedMetric === 'users'
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  Utilisateurs
                </button>
              </div>
            </div>

            <div className="h-80 flex items-end gap-4">
              {chartData.map((data, index) => {
                const value = selectedMetric === 'revenue' ? data.revenue :
                             selectedMetric === 'companies' ? data.companies : data.users;
                const height = maxValue > 0 ? (value / maxValue) * 100 : 0;

                return (
                  <div key={index} className="flex-1 flex flex-col items-center gap-2">
                    <div className="w-full bg-gray-100 rounded-t-lg relative group">
                      <div
                        className="bg-gradient-to-t from-blue-600 to-blue-400 rounded-t-lg transition-all duration-300 hover:from-blue-700 hover:to-blue-500"
                        style={{ height: `${height * 2.5}px`, minHeight: '10px' }}
                      >
                        <div className="absolute -top-8 left-1/2 transform -translate-x-1/2 bg-gray-900 text-white px-2 py-1 rounded text-xs opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                          {selectedMetric === 'revenue'
                            ? `${value.toLocaleString('fr-FR')} {currency}`
                            : value}
                        </div>
                      </div>
                    </div>
                    <span className="text-xs text-gray-600 font-medium">{data.month}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
