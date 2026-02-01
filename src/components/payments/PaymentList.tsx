import { useState, useEffect } from 'react';
import { Edit2, Trash2, FileText, Receipt, Search, Filter, TrendingUp, DollarSign, CreditCard, Calendar } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { formatCurrency } from '../../utils/formatCurrency';
import { useCompanyCurrency } from '../../hooks/useCompanyCurrency';
import PaymentReceiptPDF from './PaymentReceiptPDF';

interface Payment {
  id: string;
  invoice_id: string;
  payment_date: string;
  payment_method: string;
  account_credited: string;
  payment_number: string;
  issuer: string;
  bank: string;
  amount: number;
  currency: string;
  notes: string;
  invoices: {
    invoice_number: string;
    customers: {
      company_name: string;
      name: string;
    };
  };
}

interface PaymentListProps {
  onEdit?: (payment: Payment) => void;
  onView?: (payment: Payment) => void;
}

export default function PaymentList({ onEdit, onView }: PaymentListProps) {
  const [selectedPaymentForReceipt, setSelectedPaymentForReceipt] = useState<Payment | null>(null);
  const { user } = useAuth();
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterMethod, setFilterMethod] = useState('all');
  const [filterPeriod, setFilterPeriod] = useState('all');
  const { currency: companyCurrency } = useCompanyCurrency();

  useEffect(() => {
    fetchPayments();
  }, []);

  const fetchPayments = async () => {
    setLoading(true);
    try {
      const { data: profileData } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user?.id)
        .maybeSingle();

      if (!profileData?.company_id) return;

      const { data, error } = await supabase
        .from('payments')
        .select(`
          *,
          invoices (
            invoice_number,
            customers (
              company_name,
              name
            )
          )
        `)
        .eq('company_id', profileData.company_id)
        .order('payment_date', { ascending: false });

      if (error) throw error;
      setPayments(data || []);
    } catch (error) {
          } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer ce règlement ?')) return;

    try {
      const { error } = await supabase
        .from('payments')
        .delete()
        .eq('id', id);

      if (error) throw error;
      fetchPayments();
    } catch (error) {
      alert('Erreur lors de la suppression du règlement');
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('fr-FR', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const getPaymentMethodColor = (method: string) => {
    const methodLower = method.toLowerCase();
    if (methodLower.includes('chèque') || methodLower.includes('cheque')) {
      return 'bg-blue-100 text-blue-700 border-blue-200';
    } else if (methodLower.includes('virement')) {
      return 'bg-green-100 text-green-700 border-green-200';
    } else if (methodLower.includes('espèces') || methodLower.includes('especes') || methodLower.includes('cash')) {
      return 'bg-yellow-100 text-yellow-700 border-yellow-200';
    } else if (methodLower.includes('carte')) {
      return 'bg-purple-100 text-purple-700 border-purple-200';
    } else if (methodLower.includes('mobile') || methodLower.includes('lengo')) {
      return 'bg-orange-100 text-orange-700 border-orange-200';
    }
    return 'bg-gray-100 text-gray-700 border-gray-200';
  };

  const getFilteredPayments = () => {
    let filtered = payments;

    if (searchTerm) {
      filtered = filtered.filter(payment =>
        payment.invoices?.invoice_number?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        payment.invoices?.customers?.company_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        payment.invoices?.customers?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        payment.payment_number?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (filterMethod !== 'all') {
      filtered = filtered.filter(payment =>
        payment.payment_method.toLowerCase().includes(filterMethod.toLowerCase())
      );
    }

    if (filterPeriod !== 'all') {
      const today = new Date();
      filtered = filtered.filter(payment => {
        const paymentDate = new Date(payment.payment_date);
        switch (filterPeriod) {
          case 'today':
            return paymentDate.toDateString() === today.toDateString();
          case 'week':
            const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
            return paymentDate >= weekAgo;
          case 'month':
            const monthAgo = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);
            return paymentDate >= monthAgo;
          case 'year':
            return paymentDate.getFullYear() === today.getFullYear();
          default:
            return true;
        }
      });
    }

    return filtered;
  };

  const filteredPayments = getFilteredPayments();

  const calculateStats = () => {
    const total = filteredPayments.reduce((sum, p) => sum + (p.amount || 0), 0);
    const count = filteredPayments.length;
    const uniqueMethods = new Set(filteredPayments.map(p => p.payment_method)).size;
    const todayPayments = filteredPayments.filter(p => {
      const paymentDate = new Date(p.payment_date);
      const today = new Date();
      return paymentDate.toDateString() === today.toDateString();
    });
    const todayTotal = todayPayments.reduce((sum, p) => sum + (p.amount || 0), 0);

    return { total, count, uniqueMethods, todayTotal, todayCount: todayPayments.length };
  };

  const stats = calculateStats();

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-xl p-6 text-white shadow-lg">
          <div className="flex items-center justify-between mb-2">
            <div className="p-3 bg-white/20 rounded-lg backdrop-blur-sm">
              <DollarSign size={24} />
            </div>
            <TrendingUp size={20} className="opacity-70" />
          </div>
          <div className="mt-4">
            <p className="text-sm opacity-90 font-medium">Total Encaissé</p>
            <p className="text-2xl font-black mt-1">
              {formatCurrency(stats.total, companyCurrency)}
            </p>
          </div>
        </div>

        <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl p-6 text-white shadow-lg">
          <div className="flex items-center justify-between mb-2">
            <div className="p-3 bg-white/20 rounded-lg backdrop-blur-sm">
              <Receipt size={24} />
            </div>
          </div>
          <div className="mt-4">
            <p className="text-sm opacity-90 font-medium">Total Règlements</p>
            <p className="text-2xl font-black mt-1">{stats.count}</p>
          </div>
        </div>

        <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl p-6 text-white shadow-lg">
          <div className="flex items-center justify-between mb-2">
            <div className="p-3 bg-white/20 rounded-lg backdrop-blur-sm">
              <CreditCard size={24} />
            </div>
          </div>
          <div className="mt-4">
            <p className="text-sm opacity-90 font-medium">Modes Utilisés</p>
            <p className="text-2xl font-black mt-1">{stats.uniqueMethods}</p>
          </div>
        </div>

        <div className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl p-6 text-white shadow-lg">
          <div className="flex items-center justify-between mb-2">
            <div className="p-3 bg-white/20 rounded-lg backdrop-blur-sm">
              <Calendar size={24} />
            </div>
          </div>
          <div className="mt-4">
            <p className="text-sm opacity-90 font-medium">Aujourd'hui</p>
            <p className="text-2xl font-black mt-1">
              {formatCurrency(stats.todayTotal, companyCurrency)}
            </p>
            <p className="text-xs opacity-80 mt-1">{stats.todayCount} règlement(s)</p>
          </div>
        </div>
      </div>

      {/* Filters and Search */}
      <div className="bg-white rounded-xl border-2 border-gray-200 p-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="Rechercher par facture, client, n°..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-3 border-2 border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
            />
          </div>

          <div className="relative">
            <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
            <select
              value={filterMethod}
              onChange={(e) => setFilterMethod(e.target.value)}
              className="w-full pl-10 pr-4 py-3 border-2 border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all appearance-none bg-white cursor-pointer"
            >
              <option value="all">Tous les modes</option>
              <option value="virement">Virement</option>
              <option value="chèque">Chèque</option>
              <option value="espèces">Espèces</option>
              <option value="carte">Carte bancaire</option>
              <option value="mobile">Paiement mobile</option>
            </select>
          </div>

          <div className="relative">
            <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
            <select
              value={filterPeriod}
              onChange={(e) => setFilterPeriod(e.target.value)}
              className="w-full pl-10 pr-4 py-3 border-2 border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all appearance-none bg-white cursor-pointer"
            >
              <option value="all">Toutes les périodes</option>
              <option value="today">Aujourd'hui</option>
              <option value="week">Cette semaine</option>
              <option value="month">Ce mois</option>
              <option value="year">Cette année</option>
            </select>
          </div>
        </div>
      </div>

      {/* Payments Table */}
      {filteredPayments.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-xl border-2 border-gray-200">
          <FileText size={48} className="mx-auto text-gray-400 mb-4" />
          <h3 className="text-xl font-bold text-dark mb-2">
            {searchTerm || filterMethod !== 'all' || filterPeriod !== 'all'
              ? 'Aucun règlement trouvé'
              : 'Aucun règlement'}
          </h3>
          <p className="text-gray-600">
            {searchTerm || filterMethod !== 'all' || filterPeriod !== 'all'
              ? 'Essayez de modifier vos filtres de recherche.'
              : 'Les règlements enregistrés apparaîtront ici.'}
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border-2 border-gray-200 overflow-hidden shadow-sm">
          <div className="overflow-x-auto overflow-y-auto max-h-[600px] scrollbar-custom">
            <table className="w-full min-w-[1200px]">
              <thead className="sticky top-0 z-10">
                <tr className="bg-gradient-to-r from-gray-50 to-gray-100 border-b-2 border-gray-200 shadow-sm">
                  <th className="px-6 py-4 text-left text-sm font-semibold text-dark uppercase tracking-wide">
                    Date
                  </th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-dark uppercase tracking-wide">
                    N° Facture
                  </th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-dark uppercase tracking-wide">
                    Client
                  </th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-dark uppercase tracking-wide">
                    Mode de règlement
                  </th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-dark uppercase tracking-wide">
                    N° Chèque/Virement
                  </th>
                  <th className="px-6 py-4 text-right text-sm font-semibold text-dark uppercase tracking-wide">
                    Montant
                  </th>
                  <th className="px-6 py-4 text-center text-sm font-semibold text-dark uppercase tracking-wide">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredPayments.map((payment, index) => (
                  <tr
                    key={payment.id}
                    className={`hover:bg-gradient-to-r hover:from-orange-50/50 hover:to-transparent transition-all duration-150 ${
                      index % 2 === 0 ? 'bg-white' : 'bg-gray-50/30'
                    }`}
                  >
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <div className="w-10 h-10 bg-gradient-to-br from-blue-100 to-blue-200 rounded-lg flex items-center justify-center">
                          <Calendar size={18} className="text-blue-600" />
                        </div>
                        <div>
                          <div className="text-[15px] font-semibold text-dark">
                            {formatDate(payment.payment_date)}
                          </div>
                          <div className="text-xs text-gray-500 font-normal">
                            {new Date(payment.payment_date).toLocaleDateString('fr-FR', { weekday: 'short' })}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-[15px] font-semibold text-primary">
                        {payment.invoices?.invoice_number || 'N/A'}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-[15px] font-medium text-dark">
                        {payment.invoices?.customers?.company_name || payment.invoices?.customers?.name || 'N/A'}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-3 py-1.5 text-sm font-semibold rounded-lg border ${getPaymentMethodColor(payment.payment_method)}`}>
                        {payment.payment_method}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-[15px] font-medium text-gray-900">
                        {payment.payment_number || '-'}
                      </div>
                      {payment.issuer && (
                        <div className="text-xs text-gray-500 mt-0.5 font-normal">
                          {payment.issuer}
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right">
                      <div className="inline-flex items-center gap-1 px-3 py-1.5 bg-gradient-to-br from-green-50 to-green-100 border border-green-200 rounded-lg">
                        <DollarSign size={14} className="text-green-600" />
                        <span className="text-[15px] font-semibold text-green-700">
                          {formatCurrency(payment.amount, payment.currency || companyCurrency)}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => setSelectedPaymentForReceipt(payment)}
                          className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition-all hover:scale-110 active:scale-95"
                          title="Reçu de paiement"
                        >
                          <Receipt size={18} />
                        </button>
                        {onView && (
                          <button
                            onClick={() => onView(payment)}
                            className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-all hover:scale-110 active:scale-95"
                            title="Voir les détails"
                          >
                            <FileText size={18} />
                          </button>
                        )}
                        {onEdit && (
                          <button
                            onClick={() => onEdit(payment)}
                            className="p-2 text-primary hover:bg-primary/10 rounded-lg transition-all hover:scale-110 active:scale-95"
                            title="Modifier"
                          >
                            <Edit2 size={18} />
                          </button>
                        )}
                        <button
                          onClick={() => handleDelete(payment.id)}
                          className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-all hover:scale-110 active:scale-95"
                          title="Supprimer"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Footer with count */}
          <div className="bg-gradient-to-r from-gray-50 to-gray-100 border-t-2 border-gray-200 px-6 py-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-600 font-medium">
                {filteredPayments.length} règlement(s) affiché(s)
                {(searchTerm || filterMethod !== 'all' || filterPeriod !== 'all') && payments.length !== filteredPayments.length && (
                  <span className="text-gray-500"> sur {payments.length} au total</span>
                )}
              </span>
              <span className="text-gray-900 font-bold">
                Total: {formatCurrency(stats.total, companyCurrency)}
              </span>
            </div>
          </div>
        </div>
      )}

      {selectedPaymentForReceipt && (
        <PaymentReceiptPDF
          payment={selectedPaymentForReceipt}
          onClose={() => setSelectedPaymentForReceipt(null)}
        />
      )}
    </div>
  );
}
