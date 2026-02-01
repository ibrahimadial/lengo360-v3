import { useState, useEffect } from 'react';
import { FileText, CheckCircle, XCircle, DollarSign, TrendingUp, Clock, Send, PieChart } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { useCompanyCurrency } from '../../hooks/useCompanyCurrency';

export default function QuoteStatistics() {
  const { user } = useAuth();
  const { currency } = useCompanyCurrency();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    total: 0,
    draft: 0,
    sent: 0,
    signed: 0,
    rejected: 0,
    invoiced: 0,
    closed: 0,
    totalAmount: 0,
    signedAmount: 0,
    conversionRate: 0,
    averageAmount: 0
  });

  useEffect(() => {
    fetchStatistics();
  }, []);

  const fetchStatistics = async () => {
    try {
      setLoading(true);
      const { data: profileData } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user?.id)
        .maybeSingle();

      if (!profileData?.company_id) {
        setLoading(false);
        return;
      }

      const { data: quotes, error } = await supabase
        .from('quotes')
        .select('*')
        .eq('company_id', profileData.company_id);

      if (error) throw error;

      if (quotes && quotes.length > 0) {
        const total = quotes.length;
        const draft = quotes.filter(q => q.status === 'draft').length;
        const sent = quotes.filter(q => q.status === 'sent').length;
        const signed = quotes.filter(q => q.status === 'signed').length;
        const rejected = quotes.filter(q => q.status === 'rejected').length;
        const invoiced = quotes.filter(q => q.status === 'invoiced').length;
        const closed = quotes.filter(q => q.status === 'closed').length;

        const totalAmount = quotes.reduce((sum, q) => sum + parseFloat(q.total_amount || 0), 0);
        const signedAmount = quotes
          .filter(q => q.status === 'signed' || q.status === 'invoiced')
          .reduce((sum, q) => sum + parseFloat(q.total_amount || 0), 0);

        const sentAndProcessed = sent + signed + rejected + invoiced + closed;
        const conversionRate = sentAndProcessed > 0 ? ((signed + invoiced) / sentAndProcessed) * 100 : 0;
        const averageAmount = total > 0 ? totalAmount / total : 0;

        setStats({
          total,
          draft,
          sent,
          signed,
          rejected,
          invoiced,
          closed,
          totalAmount,
          signedAmount,
          conversionRate,
          averageAmount
        });
      }
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-black text-dark mb-2">Statistiques des Devis</h1>
        <p className="text-gray-600">Analyse et performance de vos devis</p>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-2xl p-6 border-2 border-blue-200">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-blue-500 rounded-xl flex items-center justify-center">
              <FileText className="text-white" size={24} />
            </div>
            <span className="text-3xl font-black text-blue-900">{stats.total}</span>
          </div>
          <h3 className="text-sm font-semibold text-blue-900">Total Devis</h3>
        </div>

        <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-2xl p-6 border-2 border-green-200">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-green-500 rounded-xl flex items-center justify-center">
              <CheckCircle className="text-white" size={24} />
            </div>
            <span className="text-3xl font-black text-green-900">{stats.signed + stats.invoiced}</span>
          </div>
          <h3 className="text-sm font-semibold text-green-900">Devis Signés</h3>
        </div>

        <div className="bg-gradient-to-br from-orange-50 to-orange-100 rounded-2xl p-6 border-2 border-orange-200">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-orange-500 rounded-xl flex items-center justify-center">
              <Clock className="text-white" size={24} />
            </div>
            <span className="text-3xl font-black text-orange-900">{stats.sent}</span>
          </div>
          <h3 className="text-sm font-semibold text-orange-900">En Attente</h3>
        </div>

        <div className="bg-gradient-to-br from-red-50 to-red-100 rounded-2xl p-6 border-2 border-red-200">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-red-500 rounded-xl flex items-center justify-center">
              <XCircle className="text-white" size={24} />
            </div>
            <span className="text-3xl font-black text-red-900">{stats.rejected + stats.closed}</span>
          </div>
          <h3 className="text-sm font-semibold text-red-900">Refusés/Fermés</h3>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl p-6 border border-gray-200 shadow-sm">
          <h2 className="text-lg font-bold text-dark mb-6 flex items-center gap-2">
            <DollarSign size={20} className="text-primary" />
            Montants
          </h2>

          <div className="space-y-4">
            <div className="p-4 bg-gradient-to-br from-primary/10 to-secondary/10 rounded-xl">
              <p className="text-sm text-gray-600 mb-1">Montant total des devis</p>
              <p className="text-3xl font-black text-dark">
                {stats.totalAmount.toLocaleString()} {currency}
              </p>
            </div>

            <div className="p-4 bg-green-50 rounded-xl">
              <p className="text-sm text-gray-600 mb-1">Montant signé/facturé</p>
              <p className="text-2xl font-bold text-green-600">
                {stats.signedAmount.toLocaleString()} {currency}
              </p>
            </div>

            <div className="p-4 bg-blue-50 rounded-xl">
              <p className="text-sm text-gray-600 mb-1">Montant moyen par devis</p>
              <p className="text-2xl font-bold text-blue-600">
                {stats.averageAmount.toLocaleString()} {currency}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-gray-200 shadow-sm">
          <h2 className="text-lg font-bold text-dark mb-6 flex items-center gap-2">
            <TrendingUp size={20} className="text-primary" />
            Performance
          </h2>

          <div className="space-y-6">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-semibold text-gray-700">Taux de conversion</span>
                <span className="text-2xl font-black text-primary">{stats.conversionRate.toFixed(1)}%</span>
              </div>
              <div className="w-full h-4 bg-gray-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-primary to-secondary rounded-full transition-all"
                  style={{ width: `${stats.conversionRate}%` }}
                ></div>
              </div>
              <p className="text-xs text-gray-500 mt-1">
                Pourcentage de devis signés parmi ceux envoyés
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 bg-gray-50 rounded-xl text-center">
                <p className="text-xs text-gray-500 mb-1">Brouillons</p>
                <p className="text-2xl font-bold text-gray-700">{stats.draft}</p>
              </div>
              <div className="p-4 bg-purple-50 rounded-xl text-center">
                <p className="text-xs text-gray-500 mb-1">Facturés</p>
                <p className="text-2xl font-bold text-purple-700">{stats.invoiced}</p>
              </div>
            </div>

            <div className="p-4 bg-gradient-to-br from-yellow-50 to-orange-50 rounded-xl">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-gray-600 mb-1">Devis envoyés</p>
                  <p className="text-2xl font-bold text-orange-600">{stats.sent}</p>
                </div>
                <Send className="text-orange-400" size={32} />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl p-6 border border-gray-200 shadow-sm">
        <h2 className="text-lg font-bold text-dark mb-6 flex items-center gap-2">
          <PieChart size={20} className="text-primary" />
          Répartition par statut
        </h2>

        <div className="grid md:grid-cols-3 lg:grid-cols-6 gap-4">
          <div className="p-4 border-2 border-gray-200 rounded-xl text-center hover:border-gray-300 transition-colors">
            <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-2">
              <FileText className="text-gray-600" size={20} />
            </div>
            <p className="text-2xl font-bold text-dark mb-1">{stats.draft}</p>
            <p className="text-xs text-gray-600">Brouillons</p>
          </div>

          <div className="p-4 border-2 border-blue-200 rounded-xl text-center hover:border-blue-300 transition-colors">
            <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-2">
              <Send className="text-blue-600" size={20} />
            </div>
            <p className="text-2xl font-bold text-dark mb-1">{stats.sent}</p>
            <p className="text-xs text-gray-600">Envoyés</p>
          </div>

          <div className="p-4 border-2 border-green-200 rounded-xl text-center hover:border-green-300 transition-colors">
            <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-2">
              <CheckCircle className="text-green-600" size={20} />
            </div>
            <p className="text-2xl font-bold text-dark mb-1">{stats.signed}</p>
            <p className="text-xs text-gray-600">Signés</p>
          </div>

          <div className="p-4 border-2 border-purple-200 rounded-xl text-center hover:border-purple-300 transition-colors">
            <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-2">
              <DollarSign className="text-purple-600" size={20} />
            </div>
            <p className="text-2xl font-bold text-dark mb-1">{stats.invoiced}</p>
            <p className="text-xs text-gray-600">Facturés</p>
          </div>

          <div className="p-4 border-2 border-red-200 rounded-xl text-center hover:border-red-300 transition-colors">
            <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-2">
              <XCircle className="text-red-600" size={20} />
            </div>
            <p className="text-2xl font-bold text-dark mb-1">{stats.rejected}</p>
            <p className="text-xs text-gray-600">Refusés</p>
          </div>

          <div className="p-4 border-2 border-gray-200 rounded-xl text-center hover:border-gray-300 transition-colors">
            <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-2">
              <XCircle className="text-gray-600" size={20} />
            </div>
            <p className="text-2xl font-bold text-dark mb-1">{stats.closed}</p>
            <p className="text-xs text-gray-600">Fermés</p>
          </div>
        </div>
      </div>
    </div>
  );
}
