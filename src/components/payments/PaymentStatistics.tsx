import { useState, useEffect } from 'react';
import { DollarSign, TrendingUp, TrendingDown, Calendar, CreditCard, PieChart, BarChart3, AlertTriangle, CheckCircle, Clock, Percent } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { useCompanyCurrency } from '../../hooks/useCompanyCurrency';

interface PaymentStats {
  totalPayments: number;
  totalAmount: number;
  averagePayment: number;
  averageDelayDays: number;
  fastestPaymentDays: number;
  slowestPaymentDays: number;
  onTimePayments: number;
  latePayments: number;
  byMethod: { method: string; amount: number; count: number; percentage: number }[];
  byMonth: { month: string; amount: number; count: number; growth: number }[];
  topCustomers: { customer: string; amount: number; count: number }[];
  paymentTrends: { metric: string; value: number; change: number; status: 'up' | 'down' | 'stable' }[];
}

export default function PaymentStatistics() {
  const { user } = useAuth();
  const { currency } = useCompanyCurrency();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<PaymentStats>({
    totalPayments: 0,
    totalAmount: 0,
    averagePayment: 0,
    averageDelayDays: 0,
    fastestPaymentDays: 0,
    slowestPaymentDays: 0,
    onTimePayments: 0,
    latePayments: 0,
    byMethod: [],
    byMonth: [],
    topCustomers: [],
    paymentTrends: []
  });
  const [selectedPeriod, setSelectedPeriod] = useState<'month' | 'quarter' | 'year' | 'all'>('month');

  useEffect(() => {
    fetchStats();
  }, [selectedPeriod]);

  const fetchStats = async () => {
    setLoading(true);
    try {
      const { data: profileData } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user?.id)
        .maybeSingle();

      if (!profileData?.company_id) return;

      let query = supabase
        .from('payments')
        .select(`
          *,
          invoices (
            invoice_number,
            invoice_date,
            due_date,
            customers (
              company_name
            )
          )
        `)
        .eq('company_id', profileData.company_id);

      if (selectedPeriod !== 'all') {
        const periodDate = new Date();
        if (selectedPeriod === 'month') {
          periodDate.setMonth(periodDate.getMonth() - 1);
        } else if (selectedPeriod === 'quarter') {
          periodDate.setMonth(periodDate.getMonth() - 3);
        } else {
          periodDate.setFullYear(periodDate.getFullYear() - 1);
        }
        query = query.gte('payment_date', periodDate.toISOString().split('T')[0]);
      }

      const { data: payments, error } = await query.order('payment_date', { ascending: false });

      if (error) throw error;

      const totalPayments = payments?.length || 0;
      const totalAmount = payments?.reduce((sum, p) => sum + parseFloat(p.amount), 0) || 0;
      const averagePayment = totalPayments > 0 ? totalAmount / totalPayments : 0;

      let totalDelayDays = 0;
      let delayCount = 0;
      let fastestPaymentDays = Infinity;
      let slowestPaymentDays = 0;
      let onTimePayments = 0;
      let latePayments = 0;

      payments?.forEach(p => {
        if (p.invoices?.due_date) {
          const dueDate = new Date(p.invoices.due_date);
          const paymentDate = new Date(p.payment_date);
          const delayDays = Math.floor((paymentDate.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24));

          if (delayDays <= 0) {
            onTimePayments++;
          } else {
            latePayments++;
          }

          const absDays = Math.abs(delayDays);
          totalDelayDays += absDays;
          delayCount++;

          if (absDays < fastestPaymentDays) fastestPaymentDays = absDays;
          if (absDays > slowestPaymentDays) slowestPaymentDays = absDays;
        }
      });

      const averageDelayDays = delayCount > 0 ? Math.round(totalDelayDays / delayCount) : 0;
      if (fastestPaymentDays === Infinity) fastestPaymentDays = 0;

      const byMethodMap = new Map<string, { amount: number; count: number }>();
      payments?.forEach(p => {
        const existing = byMethodMap.get(p.payment_method) || { amount: 0, count: 0 };
        byMethodMap.set(p.payment_method, {
          amount: existing.amount + parseFloat(p.amount),
          count: existing.count + 1
        });
      });

      const byMethod = Array.from(byMethodMap.entries()).map(([method, data]) => ({
        method,
        amount: data.amount,
        count: data.count,
        percentage: totalAmount > 0 ? (data.amount / totalAmount) * 100 : 0
      })).sort((a, b) => b.amount - a.amount);

      const byMonthMap = new Map<string, { amount: number; count: number; date: Date }>();
      payments?.forEach(p => {
        const date = new Date(p.payment_date);
        const monthKey = date.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
        const existing = byMonthMap.get(monthKey) || { amount: 0, count: 0, date };
        byMonthMap.set(monthKey, {
          amount: existing.amount + parseFloat(p.amount),
          count: existing.count + 1,
          date
        });
      });

      const byMonthArray = Array.from(byMonthMap.entries())
        .map(([month, data]) => ({ month, ...data }))
        .sort((a, b) => a.date.getTime() - b.date.getTime());

      const byMonth = byMonthArray.map((item, idx) => {
        const prevAmount = idx > 0 ? byMonthArray[idx - 1].amount : item.amount;
        const growth = prevAmount > 0 ? ((item.amount - prevAmount) / prevAmount) * 100 : 0;
        return {
          month: item.month,
          amount: item.amount,
          count: item.count,
          growth
        };
      });

      const topCustomersMap = new Map<string, { amount: number; count: number }>();
      payments?.forEach(p => {
        const customerName = p.invoices?.customers?.company_name || 'Client inconnu';
        const existing = topCustomersMap.get(customerName) || { amount: 0, count: 0 };
        topCustomersMap.set(customerName, {
          amount: existing.amount + parseFloat(p.amount),
          count: existing.count + 1
        });
      });

      const topCustomers = Array.from(topCustomersMap.entries())
        .map(([customer, data]) => ({ customer, ...data }))
        .sort((a, b) => b.amount - a.amount)
        .slice(0, 5);

      const onTimePercentage = totalPayments > 0 ? (onTimePayments / totalPayments) * 100 : 0;
      const latePercentage = totalPayments > 0 ? (latePayments / totalPayments) * 100 : 0;

      const paymentTrends = [
        {
          metric: 'Taux de paiement à temps',
          value: onTimePercentage,
          change: 0,
          status: onTimePercentage >= 80 ? 'up' as const : onTimePercentage >= 60 ? 'stable' as const : 'down' as const
        },
        {
          metric: 'Délai moyen de paiement',
          value: averageDelayDays,
          change: 0,
          status: averageDelayDays <= 7 ? 'up' as const : averageDelayDays <= 15 ? 'stable' as const : 'down' as const
        },
        {
          metric: 'Montant moyen par règlement',
          value: averagePayment,
          change: 0,
          status: 'stable' as const
        }
      ];

      setStats({
        totalPayments,
        totalAmount,
        averagePayment,
        averageDelayDays,
        fastestPaymentDays,
        slowestPaymentDays,
        onTimePayments,
        latePayments,
        byMethod,
        byMonth,
        topCustomers,
        paymentTrends
      });
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  const formatAmount = (amount: number) => {
    return new Intl.NumberFormat('fr-FR', {
      style: 'decimal',
      minimumFractionDigits: 0,
      maximumFractionDigits: 2
    }).format(amount) + ' ' + currency;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('fr-FR', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-black text-dark mb-2">Statistiques des Règlements</h1>
          <p className="text-gray-600">
            Analysez vos encaissements et suivez les tendances
          </p>
        </div>
        <select
          value={selectedPeriod}
          onChange={(e) => setSelectedPeriod(e.target.value as any)}
          className="px-4 py-2 bg-white border-2 border-gray-200 rounded-lg focus:border-primary focus:outline-none font-semibold"
        >
          <option value="month">Ce mois</option>
          <option value="quarter">Ce trimestre</option>
          <option value="year">Cette année</option>
          <option value="all">Toutes les données</option>
        </select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-xl p-6 text-white">
          <div className="flex items-center justify-between mb-4">
            <DollarSign size={32} className="opacity-80" />
            <div className="bg-white/20 rounded-lg px-3 py-1 text-sm font-bold">
              Total
            </div>
          </div>
          <div className="text-3xl font-black mb-1">
            {formatAmount(stats.totalAmount)}
          </div>
          <div className="text-green-100 text-sm">
            Montant total encaissé
          </div>
        </div>

        <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl p-6 text-white">
          <div className="flex items-center justify-between mb-4">
            <CreditCard size={32} className="opacity-80" />
            <div className="bg-white/20 rounded-lg px-3 py-1 text-sm font-bold">
              Règlements
            </div>
          </div>
          <div className="text-3xl font-black mb-1">
            {stats.totalPayments}
          </div>
          <div className="text-blue-100 text-sm">
            Nombre de règlements
          </div>
        </div>

        <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl p-6 text-white">
          <div className="flex items-center justify-between mb-4">
            <TrendingUp size={32} className="opacity-80" />
            <div className="bg-white/20 rounded-lg px-3 py-1 text-sm font-bold">
              Moyenne
            </div>
          </div>
          <div className="text-3xl font-black mb-1">
            {formatAmount(stats.totalPayments > 0 ? stats.totalAmount / stats.totalPayments : 0)}
          </div>
          <div className="text-purple-100 text-sm">
            Montant moyen par règlement
          </div>
        </div>

        <div className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl p-6 text-white">
          <div className="flex items-center justify-between mb-4">
            <Clock size={32} className="opacity-80" />
            <div className="bg-white/20 rounded-lg px-3 py-1 text-sm font-bold">
              Délai moyen
            </div>
          </div>
          <div className="text-3xl font-black mb-1">
            {stats.averageDelayDays}
          </div>
          <div className="text-orange-100 text-sm">
            jours de délai de paiement
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-xl border-2 border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-100 rounded-lg">
                <CheckCircle size={24} className="text-green-600" />
              </div>
              <div>
                <div className="text-sm font-semibold text-gray-600">Paiements à temps</div>
                <div className="text-2xl font-black text-dark">{stats.onTimePayments}</div>
              </div>
            </div>
            <div className="text-3xl font-black text-green-600">
              {stats.totalPayments > 0 ? ((stats.onTimePayments / stats.totalPayments) * 100).toFixed(1) : 0}%
            </div>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className="bg-green-600 h-2 rounded-full"
              style={{ width: `${stats.totalPayments > 0 ? (stats.onTimePayments / stats.totalPayments) * 100 : 0}%` }}
            />
          </div>
        </div>

        <div className="bg-white rounded-xl border-2 border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-red-100 rounded-lg">
                <AlertTriangle size={24} className="text-red-600" />
              </div>
              <div>
                <div className="text-sm font-semibold text-gray-600">Paiements en retard</div>
                <div className="text-2xl font-black text-dark">{stats.latePayments}</div>
              </div>
            </div>
            <div className="text-3xl font-black text-red-600">
              {stats.totalPayments > 0 ? ((stats.latePayments / stats.totalPayments) * 100).toFixed(1) : 0}%
            </div>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className="bg-red-600 h-2 rounded-full"
              style={{ width: `${stats.totalPayments > 0 ? (stats.latePayments / stats.totalPayments) * 100 : 0}%` }}
            />
          </div>
        </div>

        <div className="bg-white rounded-xl border-2 border-gray-200 p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 bg-blue-100 rounded-lg">
              <Clock size={24} className="text-blue-600" />
            </div>
            <div>
              <div className="text-sm font-semibold text-gray-600">Performance</div>
              <div className="text-2xl font-black text-dark">Délais de paiement</div>
            </div>
          </div>
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600">Plus rapide:</span>
              <span className="text-sm font-bold text-green-600">{stats.fastestPaymentDays} jours</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600">Plus lent:</span>
              <span className="text-sm font-bold text-red-600">{stats.slowestPaymentDays} jours</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600">Moyen:</span>
              <span className="text-sm font-bold text-blue-600">{stats.averageDelayDays} jours</span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border-2 border-gray-200 p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 bg-blue-100 rounded-lg">
              <PieChart size={24} className="text-blue-600" />
            </div>
            <div>
              <h2 className="text-xl font-black text-dark">Répartition par mode</h2>
              <p className="text-sm text-gray-600">Règlements par méthode de paiement</p>
            </div>
          </div>

          {stats.byMethod.length > 0 ? (
            <div className="space-y-4">
              {stats.byMethod.map((item, index) => {
                const percentage = (item.amount / stats.totalAmount) * 100;
                return (
                  <div key={index}>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-semibold text-dark">{item.method}</span>
                      <span className="text-sm font-bold text-primary">{percentage.toFixed(1)}%</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="flex-1 bg-gray-200 rounded-full h-3 overflow-hidden">
                        <div
                          className="bg-gradient-to-r from-primary to-secondary h-full rounded-full transition-all"
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                      <span className="text-xs font-semibold text-gray-600 w-20 text-right">
                        {formatAmount(item.amount)}
                      </span>
                    </div>
                    <div className="text-xs text-gray-500 mt-1">
                      {item.count} règlement{item.count > 1 ? 's' : ''}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              Aucune donnée disponible
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl border-2 border-gray-200 p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 bg-green-100 rounded-lg">
              <BarChart3 size={24} className="text-green-600" />
            </div>
            <div>
              <h2 className="text-xl font-black text-dark">Évolution mensuelle</h2>
              <p className="text-sm text-gray-600">Règlements par mois</p>
            </div>
          </div>

          {stats.byMonth.length > 0 ? (
            <div className="space-y-4">
              {stats.byMonth.map((item, index) => {
                const maxAmount = Math.max(...stats.byMonth.map(m => m.amount));
                const percentage = (item.amount / maxAmount) * 100;
                return (
                  <div key={index}>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-semibold text-dark capitalize">{item.month}</span>
                      <span className="text-sm font-bold text-green-600">{formatAmount(item.amount)}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="flex-1 bg-gray-200 rounded-full h-3 overflow-hidden">
                        <div
                          className="bg-gradient-to-r from-green-500 to-green-600 h-full rounded-full transition-all"
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                    <div className="text-xs text-gray-500 mt-1">
                      {item.count} règlement{item.count > 1 ? 's' : ''}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              Aucune donnée disponible
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border-2 border-gray-200 p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 bg-purple-100 rounded-lg">
              <TrendingUp size={24} className="text-purple-600" />
            </div>
            <div>
              <h2 className="text-xl font-black text-dark">Top 5 Clients</h2>
              <p className="text-sm text-gray-600">Clients ayant le plus réglé</p>
            </div>
          </div>

          {stats.topCustomers.length > 0 ? (
            <div className="space-y-4">
              {stats.topCustomers.map((customer, index) => {
                const maxAmount = stats.topCustomers[0]?.amount || 1;
                const percentage = (customer.amount / maxAmount) * 100;
                return (
                  <div key={index}>
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 bg-gradient-to-br from-primary to-secondary rounded-full flex items-center justify-center text-white font-bold text-sm">
                          {index + 1}
                        </div>
                        <span className="text-sm font-semibold text-dark">{customer.customer}</span>
                      </div>
                      <span className="text-sm font-bold text-primary">{formatAmount(customer.amount)}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="flex-1 bg-gray-200 rounded-full h-2 overflow-hidden">
                        <div
                          className="bg-gradient-to-r from-primary to-secondary h-full rounded-full transition-all"
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                    <div className="text-xs text-gray-500 mt-1">
                      {customer.count} règlement{customer.count > 1 ? 's' : ''}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              Aucune donnée disponible
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl border-2 border-gray-200 p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 bg-yellow-100 rounded-lg">
              <Percent size={24} className="text-yellow-600" />
            </div>
            <div>
              <h2 className="text-xl font-black text-dark">Analyse des tendances</h2>
              <p className="text-sm text-gray-600">Indicateurs clés de performance</p>
            </div>
          </div>

          <div className="space-y-4">
            {stats.paymentTrends.map((trend, index) => (
              <div key={index} className="p-4 bg-gray-50 rounded-lg">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-semibold text-dark">{trend.metric}</span>
                  <div className={`flex items-center gap-1 px-2 py-1 rounded-full text-xs font-bold ${
                    trend.status === 'up' ? 'bg-green-100 text-green-700' :
                    trend.status === 'down' ? 'bg-red-100 text-red-700' :
                    'bg-yellow-100 text-yellow-700'
                  }`}>
                    {trend.status === 'up' && <TrendingUp size={14} />}
                    {trend.status === 'down' && <TrendingDown size={14} />}
                    {trend.status === 'stable' && <TrendingUp size={14} />}
                    {trend.status === 'up' ? 'Excellent' : trend.status === 'down' ? 'Attention' : 'Moyen'}
                  </div>
                </div>
                <div className="text-2xl font-black text-dark">
                  {trend.metric.includes('Taux') || trend.metric.includes('pourcentage')
                    ? `${trend.value.toFixed(1)}%`
                    : trend.metric.includes('Délai')
                    ? `${trend.value} jours`
                    : formatAmount(trend.value)}
                </div>
                {trend.status === 'up' && (
                  <p className="text-xs text-green-600 mt-1">
                    {trend.metric.includes('Taux') && '✓ Excellente performance de recouvrement'}
                    {trend.metric.includes('Délai') && '✓ Délais de paiement très satisfaisants'}
                  </p>
                )}
                {trend.status === 'down' && (
                  <p className="text-xs text-red-600 mt-1">
                    {trend.metric.includes('Taux') && '⚠ Amélioration nécessaire du recouvrement'}
                    {trend.metric.includes('Délai') && '⚠ Délais de paiement préoccupants'}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
