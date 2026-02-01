import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { isMainSite, getAppUrl, isDevelopment } from '../utils/navigation';
import SubscriptionInvoicePDF from '../components/invoices/SubscriptionInvoicePDF';
import { useCompanyCurrency } from '../hooks/useCompanyCurrency';
import {
  FileText,
  Download,
  Eye,
  CreditCard,
  Search,
  Filter,
  Calendar,
  CheckCircle,
  Clock,
  XCircle,
  RefreshCw,
  TrendingUp,
  AlertTriangle,
  ChevronDown,
  Printer,
  Building2,
  Receipt,
} from 'lucide-react';

interface SubscriptionPayment {
  id: string;
  subscription_id: string;
  amount: number;
  currency: string;
  payment_method: string;
  status: string;
  transaction_id: string;
  payment_date: string;
  notes: string;
  created_at: string;
  company_subscriptions?: {
    billing_cycle: string;
    subscription_plans?: {
      name: string;
    };
  };
}

export default function MyInvoices() {
  const { currency } = useCompanyCurrency();
  useEffect(() => {
    if (isMainSite() && !isDevelopment()) {
      window.location.href = getAppUrl('/my-invoices');
      return;
    }
  }, []);
  const { user } = useAuth();
  const [payments, setPayments] = useState<SubscriptionPayment[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('all');
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState<SubscriptionPayment | null>(null);
  const [paymentMethod, setPaymentMethod] = useState('lp-om-gn');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [processing, setProcessing] = useState(false);
  const [showInvoicePreview, setShowInvoicePreview] = useState(false);
  const [selectedInvoiceId, setSelectedInvoiceId] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;
  const [showMethodModal, setShowMethodModal] = useState(false);
  const [selectedMethodPayment, setSelectedMethodPayment] = useState<SubscriptionPayment | null>(null);

  useEffect(() => {
    loadPayments();
  }, [user]);

  const loadPayments = async () => {
    if (!user) return;

    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .single();

      if (!profile?.company_id) return;

      const { data } = await supabase
        .from('subscription_payments')
        .select(`
          *,
          company_subscriptions(
            billing_cycle,
            subscription_plans(name)
          )
        `)
        .eq('company_id', profile.company_id)
        .order('created_at', { ascending: false });

      setPayments(data || []);
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  const handlePayInvoice = async () => {
    if (!selectedPayment || !phoneNumber) return;

    setProcessing(true);
    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .single();

      if (!profile?.company_id) {
        alert('Erreur: Entreprise non trouvée');
        return;
      }

      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/subscription-payment`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
          },
          body: JSON.stringify({
            payment_id: selectedPayment.id,
            account: paymentMethod,
            phone_number: phoneNumber,
            company_id: profile.company_id,
          }),
        }
      );

      const data = await response.json();

      if (response.ok && data.pay_id) {
        alert('Paiement initié avec succès ! Veuillez confirmer sur votre téléphone.');
        setShowPaymentModal(false);
        setSelectedPayment(null);
        loadPayments();
      } else {
        alert(`Erreur: ${data.message || 'Impossible d\'initier le paiement'}`);
      }
    } catch (error) {
      alert('Une erreur est survenue lors du paiement');
    } finally {
      setProcessing(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      completed: { color: 'bg-green-100 text-green-800 border-green-200', icon: CheckCircle, label: 'Payée' },
      pending: { color: 'bg-yellow-100 text-yellow-800 border-yellow-200', icon: Clock, label: 'En attente' },
      failed: { color: 'bg-red-100 text-red-800 border-red-200', icon: XCircle, label: 'Échouée' },
      refunded: { color: 'bg-blue-100 text-blue-800 border-blue-200', icon: AlertTriangle, label: 'Remboursée' },
    };

    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.pending;
    const Icon = config.icon;

    return (
      <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border ${config.color}`}>
        <Icon size={14} />
        {config.label}
      </span>
    );
  };

  const getInvoiceNumber = (payment: SubscriptionPayment) => {
    const date = new Date(payment.created_at);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    return `LENGO-${year}${month}-${payment.id.substring(0, 8).toUpperCase()}`;
  };

  const filteredPayments = payments.filter((payment) => {
    const invoiceNumber = getInvoiceNumber(payment);
    const matchesSearch =
      invoiceNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      payment.company_subscriptions?.subscription_plans?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      payment.transaction_id?.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = statusFilter === 'all' || payment.status === statusFilter;

    let matchesDate = true;
    if (dateFilter === 'month') {
      const oneMonthAgo = new Date();
      oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);
      matchesDate = new Date(payment.created_at) >= oneMonthAgo;
    } else if (dateFilter === 'quarter') {
      const threeMonthsAgo = new Date();
      threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);
      matchesDate = new Date(payment.created_at) >= threeMonthsAgo;
    } else if (dateFilter === 'year') {
      const oneYearAgo = new Date();
      oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1);
      matchesDate = new Date(payment.created_at) >= oneYearAgo;
    }

    return matchesSearch && matchesStatus && matchesDate;
  });

  const totalPages = Math.ceil(filteredPayments.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedPayments = filteredPayments.slice(startIndex, endIndex);

  const stats = {
    total: payments.length,
    completed: payments.filter((p) => p.status === 'completed').length,
    pending: payments.filter((p) => p.status === 'pending').length,
    failed: payments.filter((p) => p.status === 'failed').length,
    totalAmount: payments.reduce((sum, p) => sum + Number(p.amount), 0),
    completedAmount: payments
      .filter((p) => p.status === 'completed')
      .reduce((sum, p) => sum + Number(p.amount), 0),
    pendingAmount: payments
      .filter((p) => p.status === 'pending')
      .reduce((sum, p) => sum + Number(p.amount), 0),
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-gray-50 to-blue-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600 font-medium">Chargement de vos factures...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-gray-50 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <div className="bg-blue-600 p-3 rounded-xl">
                <Building2 className="text-white" size={28} />
              </div>
              <div>
                <h1 className="text-4xl font-bold text-gray-900">Mes Factures LENGO360</h1>
                <p className="text-gray-600">Factures d'abonnement à la plateforme</p>
              </div>
            </div>
          </div>
          <button
            onClick={loadPayments}
            className="flex items-center gap-2 px-5 py-2.5 bg-white text-gray-700 rounded-xl hover:bg-gray-50 transition-all shadow-sm border border-gray-200 hover:shadow-md"
          >
            <RefreshCw size={20} />
            <span className="font-medium">Actualiser</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl shadow-lg p-6 text-white transform hover:scale-105 transition-transform">
            <div className="flex items-center justify-between mb-4">
              <div className="bg-white/20 p-3 rounded-xl backdrop-blur-sm">
                <Receipt size={28} />
              </div>
              <TrendingUp className="text-blue-200" size={24} />
            </div>
            <div className="text-4xl font-bold mb-1">{stats.total}</div>
            <div className="text-blue-100 font-medium">Total Factures</div>
          </div>

          <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-2xl shadow-lg p-6 text-white transform hover:scale-105 transition-transform">
            <div className="flex items-center justify-between mb-4">
              <div className="bg-white/20 p-3 rounded-xl backdrop-blur-sm">
                <CheckCircle size={28} />
              </div>
              <div className="text-right">
                <div className="text-xs font-medium text-green-100">Montant</div>
                <div className="text-sm font-bold">{(stats.completedAmount / 1000).toFixed(0)}K</div>
              </div>
            </div>
            <div className="text-4xl font-bold mb-1">{stats.completed}</div>
            <div className="text-green-100 font-medium">Factures Payées</div>
          </div>

          <div className="bg-gradient-to-br from-yellow-500 to-yellow-600 rounded-2xl shadow-lg p-6 text-white transform hover:scale-105 transition-transform">
            <div className="flex items-center justify-between mb-4">
              <div className="bg-white/20 p-3 rounded-xl backdrop-blur-sm">
                <Clock size={28} />
              </div>
              <div className="text-right">
                <div className="text-xs font-medium text-yellow-100">Montant</div>
                <div className="text-sm font-bold">{(stats.pendingAmount / 1000).toFixed(0)}K</div>
              </div>
            </div>
            <div className="text-4xl font-bold mb-1">{stats.pending}</div>
            <div className="text-yellow-100 font-medium">En Attente</div>
          </div>

          <div className="bg-gradient-to-br from-red-500 to-red-600 rounded-2xl shadow-lg p-6 text-white transform hover:scale-105 transition-transform">
            <div className="flex items-center justify-between mb-4">
              <div className="bg-white/20 p-3 rounded-xl backdrop-blur-sm">
                <XCircle size={28} />
              </div>
              <AlertTriangle className="text-red-200" size={24} />
            </div>
            <div className="text-4xl font-bold mb-1">{stats.failed}</div>
            <div className="text-red-100 font-medium">Paiements Échoués</div>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="p-6 border-b border-gray-200 bg-gradient-to-r from-gray-50 to-white">
            <div className="flex flex-col lg:flex-row gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                <input
                  type="text"
                  placeholder="Rechercher par numéro de facture ou plan..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white shadow-sm"
                />
              </div>

              <div className="flex gap-3">
                <div className="relative">
                  <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="pl-10 pr-10 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white appearance-none shadow-sm font-medium"
                  >
                    <option value="all">Tous</option>
                    <option value="completed">Payées</option>
                    <option value="pending">En attente</option>
                    <option value="failed">Échouées</option>
                    <option value="refunded">Remboursées</option>
                  </select>
                  <ChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 pointer-events-none" size={18} />
                </div>

                <div className="relative">
                  <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
                  <select
                    value={dateFilter}
                    onChange={(e) => setDateFilter(e.target.value)}
                    className="pl-10 pr-10 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white appearance-none shadow-sm font-medium"
                  >
                    <option value="all">Toutes périodes</option>
                    <option value="month">Ce mois</option>
                    <option value="quarter">Ce trimestre</option>
                    <option value="year">Cette année</option>
                  </select>
                  <ChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 pointer-events-none" size={18} />
                </div>
              </div>
            </div>
          </div>

          {filteredPayments.length === 0 ? (
            <div className="text-center py-16">
              <div className="bg-gray-100 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4">
                <FileText className="text-gray-400" size={40} />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">Aucune facture trouvée</h3>
              <p className="text-gray-500">Essayez de modifier vos filtres de recherche</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200">
                    <th className="text-left py-4 px-6 text-sm font-semibold text-gray-700 uppercase tracking-wider">
                      N° Facture
                    </th>
                    <th className="text-left py-4 px-6 text-sm font-semibold text-gray-700 uppercase tracking-wider">
                      Plan
                    </th>
                    <th className="text-left py-4 px-6 text-sm font-semibold text-gray-700 uppercase tracking-wider">
                      Date
                    </th>
                    <th className="text-center py-4 px-4 text-sm font-semibold text-gray-700 uppercase tracking-wider w-24">
                      Méthode
                    </th>
                    <th className="text-right py-4 px-6 text-sm font-semibold text-gray-700 uppercase tracking-wider">
                      Montant
                    </th>
                    <th className="text-center py-4 px-6 text-sm font-semibold text-gray-700 uppercase tracking-wider">
                      Statut
                    </th>
                    <th className="text-center py-4 px-6 text-sm font-semibold text-gray-700 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {paginatedPayments.map((payment) => (
                    <tr key={payment.id} className="hover:bg-blue-50/50 transition-colors group">
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          <div className="bg-blue-100 p-2 rounded-lg group-hover:bg-blue-200 transition-colors">
                            <FileText className="text-blue-600" size={20} />
                          </div>
                          <span className="font-semibold text-gray-900">
                            {getInvoiceNumber(payment)}
                          </span>
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <div className="text-sm">
                          <div className="font-medium text-gray-900">
                            {payment.company_subscriptions?.subscription_plans?.name || 'N/A'}
                          </div>
                          {payment.company_subscriptions?.billing_cycle && (
                            <div className="text-gray-500 text-xs mt-0.5">
                              {payment.company_subscriptions.billing_cycle === 'monthly' ? 'Mensuel' :
                               payment.company_subscriptions.billing_cycle === 'quarterly' ? 'Trimestriel' :
                               payment.company_subscriptions.billing_cycle === 'yearly' ? 'Annuel' :
                               payment.company_subscriptions.billing_cycle}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-2 text-sm text-gray-700">
                          <Calendar size={16} className="text-gray-400" />
                          {new Date(payment.payment_date || payment.created_at).toLocaleDateString('fr-FR')}
                        </div>
                      </td>
                      <td className="py-4 px-4 text-center">
                        <button
                          onClick={() => {
                            setSelectedMethodPayment(payment);
                            setShowMethodModal(true);
                          }}
                          className="p-2 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all inline-flex"
                          title="Voir méthode de paiement"
                        >
                          <Eye size={18} />
                        </button>
                      </td>
                      <td className="py-4 px-6 text-right">
                        <div className="font-bold text-lg text-gray-900">
                          {Number(payment.amount).toLocaleString('fr-FR')}
                        </div>
                        <div className="text-xs text-gray-500">{payment.currency}</div>
                      </td>
                      <td className="py-4 px-6 text-center">
                        {getStatusBadge(payment.status)}
                      </td>
                      <td className="py-4 px-6">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              setSelectedInvoiceId(payment.id);
                              setShowInvoicePreview(true);
                            }}
                            className="p-2.5 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all"
                            title="Voir la facture"
                          >
                            <Eye size={18} />
                          </button>
                          <button
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              setSelectedInvoiceId(payment.id);
                              setShowInvoicePreview(true);
                            }}
                            className="p-2.5 text-gray-600 hover:text-green-600 hover:bg-green-50 rounded-lg transition-all"
                            title="Télécharger PDF"
                          >
                            <Download size={18} />
                          </button>
                          {payment.status === 'pending' && (
                            <button
                              onClick={() => {
                                setSelectedPayment(payment);
                                setShowPaymentModal(true);
                              }}
                              className="p-2.5 bg-orange-500 text-white hover:bg-orange-600 rounded-lg transition-all shadow-sm hover:shadow-md"
                              title="Payer maintenant"
                            >
                              <CreditCard size={18} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {filteredPayments.length > 0 && totalPages > 1 && (
            <div className="border-t border-gray-200 bg-gray-50 px-6 py-4">
              <div className="flex items-center justify-between">
                <div className="text-sm text-gray-600">
                  Affichage de {startIndex + 1} à {Math.min(endIndex, filteredPayments.length)} sur {filteredPayments.length} factures
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                    disabled={currentPage === 1}
                    className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                  >
                    Précédent
                  </button>
                  <div className="flex items-center gap-1">
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                      <button
                        key={page}
                        onClick={() => setCurrentPage(page)}
                        className={`px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                          currentPage === page
                            ? 'bg-blue-600 text-white'
                            : 'text-gray-700 hover:bg-gray-100'
                        }`}
                      >
                        {page}
                      </button>
                    ))}
                  </div>
                  <button
                    onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                    disabled={currentPage === totalPages}
                    className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                  >
                    Suivant
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {filteredPayments.length > 0 && (
          <div className="bg-gradient-to-r from-blue-50 to-white rounded-2xl shadow-sm border border-blue-100 p-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-1">
                  {filteredPayments.length} facture(s) affichée(s)
                </h3>
                <p className="text-sm text-gray-600">
                  Montant total: <span className="font-bold text-gray-900">
                    {filteredPayments.reduce((sum, p) => sum + Number(p.amount), 0).toLocaleString('fr-FR')} {currency}
                  </span>
                </p>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => window.print()}
                  className="flex items-center gap-2 px-5 py-2.5 bg-white border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-all shadow-sm hover:shadow-md font-medium"
                >
                  <Printer size={18} />
                  Imprimer
                </button>
                <button
                  className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-all shadow-md hover:shadow-lg font-medium"
                >
                  <Download size={18} />
                  Exporter
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {showPaymentModal && selectedPayment && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fadeIn">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-8 transform animate-slideUp">
            <div className="flex items-center gap-3 mb-6">
              <div className="bg-blue-100 p-3 rounded-xl">
                <CreditCard className="text-blue-600" size={28} />
              </div>
              <h3 className="text-2xl font-bold text-gray-900">
                Payer la Facture
              </h3>
            </div>

            <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-5 mb-6 border border-blue-200">
              <div className="flex items-center justify-between mb-3">
                <div className="text-sm text-gray-600 font-medium">Facture N°</div>
                <div className="font-bold text-gray-900">
                  {getInvoiceNumber(selectedPayment)}
                </div>
              </div>
              <div className="flex items-center justify-between mb-2">
                <div className="text-sm text-gray-600 font-medium">Plan</div>
                <div className="font-medium text-gray-900 text-sm">
                  {selectedPayment.company_subscriptions?.subscription_plans?.name || 'N/A'}
                </div>
              </div>
              <div className="border-t border-blue-200 my-3"></div>
              <div className="flex justify-between items-center">
                <span className="text-gray-700 font-semibold">Montant à Payer</span>
                <span className="text-3xl font-bold text-blue-600">
                  {Number(selectedPayment.amount).toLocaleString('fr-FR')} <span className="text-lg">{selectedPayment.currency}</span>
                </span>
              </div>
            </div>

            <div className="space-y-5">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Méthode de Paiement
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent shadow-sm font-medium"
                >
                  <option value="lp-om-gn">Orange Money</option>
                  <option value="lp-momo-gn">MTN Mobile Money</option>
                  <option value="lp-card-gn">Carte Bancaire</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Numéro de Téléphone
                </label>
                <input
                  type="tel"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  placeholder="224XXXXXXXXX"
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent shadow-sm"
                />
                <p className="text-xs text-gray-500 mt-2">
                  Vous recevrez une notification pour confirmer le paiement
                </p>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => {
                    setShowPaymentModal(false);
                    setSelectedPayment(null);
                  }}
                  disabled={processing}
                  className="flex-1 px-5 py-3 border-2 border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-all font-semibold"
                >
                  Annuler
                </button>
                <button
                  onClick={handlePayInvoice}
                  disabled={processing || !phoneNumber}
                  className="flex-1 bg-gradient-to-r from-blue-600 to-blue-700 text-white px-5 py-3 rounded-xl hover:from-blue-700 hover:to-blue-800 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg hover:shadow-xl font-semibold"
                >
                  {processing ? (
                    <span className="flex items-center justify-center gap-2">
                      <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                      Traitement...
                    </span>
                  ) : (
                    'Payer Maintenant'
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showMethodModal && selectedMethodPayment && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fadeIn">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-8 transform animate-slideUp">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="bg-blue-100 p-3 rounded-xl">
                  <CreditCard className="text-blue-600" size={28} />
                </div>
                <h3 className="text-2xl font-bold text-gray-900">
                  Méthode de Paiement
                </h3>
              </div>
              <button
                onClick={() => {
                  setShowMethodModal(false);
                  setSelectedMethodPayment(null);
                }}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <XCircle size={24} />
              </button>
            </div>

            <div className="space-y-4">
              <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-5 border border-blue-200">
                <div className="flex items-center justify-between mb-3">
                  <div className="text-sm text-gray-600 font-medium">Facture N°</div>
                  <div className="font-bold text-gray-900">
                    {getInvoiceNumber(selectedMethodPayment)}
                  </div>
                </div>
                <div className="border-t border-blue-200 my-3"></div>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600 font-medium">Méthode</span>
                    <span className="text-sm font-semibold text-gray-900">
                      {selectedMethodPayment.payment_method || 'Non spécifiée'}
                    </span>
                  </div>
                  {selectedMethodPayment.transaction_id && (
                    <div className="flex items-start justify-between">
                      <span className="text-sm text-gray-600 font-medium">Transaction</span>
                      <span className="text-xs font-mono text-gray-700 bg-gray-100 px-2 py-1 rounded break-all text-right max-w-[60%]">
                        {selectedMethodPayment.transaction_id}
                      </span>
                    </div>
                  )}
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600 font-medium">Date de paiement</span>
                    <span className="text-sm font-semibold text-gray-900">
                      {new Date(selectedMethodPayment.payment_date || selectedMethodPayment.created_at).toLocaleDateString('fr-FR')}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600 font-medium">Montant</span>
                    <span className="text-lg font-bold text-blue-600">
                      {Number(selectedMethodPayment.amount).toLocaleString('fr-FR')} {selectedMethodPayment.currency}
                    </span>
                  </div>
                  {selectedMethodPayment.notes && (
                    <div className="pt-2 border-t border-blue-200">
                      <div className="text-sm text-gray-600 font-medium mb-1">Notes</div>
                      <div className="text-sm text-gray-700 bg-white rounded-lg p-3">
                        {selectedMethodPayment.notes}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <button
                onClick={() => {
                  setShowMethodModal(false);
                  setSelectedMethodPayment(null);
                }}
                className="w-full px-5 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-all font-semibold shadow-lg hover:shadow-xl"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}

      {showInvoicePreview && selectedInvoiceId && (
        <>
          <SubscriptionInvoicePDF
            paymentId={selectedInvoiceId}
            onClose={() => {
              setShowInvoicePreview(false);
              setSelectedInvoiceId(null);
            }}
          />
        </>
      )}
    </div>
  );
}
