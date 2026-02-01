import { useState, useEffect } from 'react';
import { DollarSign, TrendingUp, TrendingDown, CreditCard, Receipt, Building2, Calendar, Download, Plus, X, Server, Package, Zap, Eye, Trash2, FileText } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import SubscriptionInvoicePDF from '../invoices/SubscriptionInvoicePDF';

interface FinanceStats {
  total_revenue: number;
  monthly_revenue: number;
  pending_invoices: number;
  paid_invoices: number;
  total_subscriptions: number;
  active_companies: number;
}

interface Invoice {
  id: string;
  company_name: string;
  amount: number;
  currency: string;
  status: string;
  due_date: string;
  paid_at: string | null;
  created_at: string;
  type?: 'subscription' | 'network_pack';
  pack_name?: string;
}

interface PlatformExpense {
  id: string;
  title: string;
  category: string;
  amount: number;
  currency: string;
  expense_date: string;
  vendor: string;
  description?: string;
  is_recurring: boolean;
  recurrence_period?: string;
  status: string;
}

interface DocumentPurchase {
  id: string;
  document_id: string;
  company_id: string;
  purchased_by: string;
  amount: number;
  currency: string;
  payment_method: string;
  payment_reference: string;
  payment_status: string;
  purchased_at: string;
  created_at: string;
  document_title?: string;
  document_category?: string;
  company_name?: string;
  purchaser_first_name?: string;
  purchaser_last_name?: string;
}

interface AITokenPayment {
  id: string;
  company_id: string;
  pack_id: string;
  tokens_amount: number;
  amount: number;
  currency: string;
  payment_method: string;
  transaction_id: string;
  status: string;
  created_at: string;
  company_name?: string;
  pack_name?: string;
}

export default function FinanceManager() {
  const BASE_CURRENCY = 'GNF';

  // Fonction pour décoder les références Base64 de Lengo Pay
  const decodePaymentReference = (ref: string | null | undefined): string => {
    if (!ref) return '-';

    // Vérifier si c'est du Base64 (contient = à la fin ou très long)
    if (ref.includes('=') || ref.length > 40) {
      try {
        const decoded = atob(ref);
        // Vérifier si le décodage a donné quelque chose de valide
        if (decoded && decoded.length > 0 && decoded.length < ref.length) {
          return decoded;
        }
      } catch (e) {
        // Si le décodage échoue, retourner la valeur originale
        return ref;
      }
    }

    return ref;
  };

  const [stats, setStats] = useState<FinanceStats>({
    total_revenue: 0,
    monthly_revenue: 0,
    pending_invoices: 0,
    paid_invoices: 0,
    total_subscriptions: 0,
    active_companies: 0
  });
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [expenses, setExpenses] = useState<PlatformExpense[]>([]);
  const [documentPurchases, setDocumentPurchases] = useState<DocumentPurchase[]>([]);
  const [aiTokenPayments, setAiTokenPayments] = useState<AITokenPayment[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [activeTab, setActiveTab] = useState<'invoices' | 'network_packs' | 'expenses' | 'document_purchases' | 'ai_tokens'>('invoices');
  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);
  const [showPDFModal, setShowPDFModal] = useState(false);
  const [pdfInvoiceId, setPdfInvoiceId] = useState<string | null>(null);
  const [newExpense, setNewExpense] = useState({
    title: '',
    category: 'hebergement',
    amount: '',
    currency: 'GNF',
    expense_date: new Date().toISOString().split('T')[0],
    vendor: '',
    description: '',
    is_recurring: false,
    recurrence_period: 'monthly',
    status: 'paid'
  });

  useEffect(() => {
    loadFinanceData();
    loadExpenses();
    loadDocumentPurchases();
    loadAITokenPayments();
  }, []);

  const loadFinanceData = async () => {
    try {
      const adminData = sessionStorage.getItem('portal_admin');
      if (!adminData) return;

      const admin = JSON.parse(adminData);
      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/portal-admin-stats`;

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
        },
        body: JSON.stringify({
          admin_id: admin.id,
          type: 'finance'
        }),
      });

      const data = await response.json();

      if (!response.ok || data.error) {
                return;
      }

            
      setStats(data.stats || stats);
      setInvoices(data.invoices || []);
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  const loadExpenses = async () => {
    try {
      const { data, error } = await supabase
        .from('platform_expenses')
        .select('*')
        .order('expense_date', { ascending: false });

      if (error) throw error;
      setExpenses(data || []);
    } catch (error) {
    }
  };

  const loadDocumentPurchases = async () => {
    try {
      const { data, error } = await supabase
        .from('document_purchases')
        .select(`
          *,
          document_templates!document_purchases_document_id_fkey(title, category),
          companies!document_purchases_company_id_fkey(name),
          profiles!document_purchases_purchased_by_fkey(first_name, last_name)
        `)
        .order('purchased_at', { ascending: false });

      if (error) {
                throw error;
      }

      const formattedData = (data || []).map((purchase: any) => ({
        ...purchase,
        amount: parseFloat(purchase.amount) || 0,
        document_title: purchase.document_templates?.title,
        document_category: purchase.document_templates?.category,
        company_name: purchase.companies?.name,
        purchaser_first_name: purchase.profiles?.first_name,
        purchaser_last_name: purchase.profiles?.last_name
      }));

      setDocumentPurchases(formattedData);
    } catch (error) {
    }
  };

  const loadAITokenPayments = async () => {
    try {
      const { data, error } = await supabase
        .from('ai_token_payments')
        .select(`
          id,
          company_id,
          pack_id,
          tokens_amount,
          amount,
          currency,
          payment_method,
          transaction_id,
          status,
          created_at,
          companies!inner(name),
          ai_token_packs!inner(name)
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;

      const formattedData = (data || []).map((payment: any) => ({
        id: payment.id,
        company_id: payment.company_id,
        pack_id: payment.pack_id,
        tokens_amount: payment.tokens_amount,
        amount: parseFloat(payment.amount) || 0,
        currency: payment.currency,
        payment_method: payment.payment_method,
        transaction_id: payment.transaction_id,
        status: payment.status,
        created_at: payment.created_at,
        company_name: payment.companies?.name,
        pack_name: payment.ai_token_packs?.name
      }));

            
      setAiTokenPayments(formattedData);
    } catch (error) {
          }
  };

  const handleAddExpense = async () => {
    try {
      const adminData = sessionStorage.getItem('portal_admin');
      if (!adminData) return;

      const admin = JSON.parse(adminData);

      const { error } = await supabase
        .from('platform_expenses')
        .insert([{
          ...newExpense,
          amount: parseFloat(newExpense.amount),
          created_by: admin.id
        }]);

      if (error) throw error;

      setShowExpenseModal(false);
      setNewExpense({
        title: '',
        category: 'hebergement',
        amount: '',
        currency: 'GNF',
        expense_date: new Date().toISOString().split('T')[0],
        vendor: '',
        description: '',
        is_recurring: false,
        recurrence_period: 'monthly',
        status: 'paid'
      });
      loadExpenses();
    } catch (error) {
    }
  };

  const handleViewInvoice = (invoice: Invoice) => {
    setSelectedInvoice(invoice);
    setShowInvoiceModal(true);
  };

  const handleDownloadInvoice = (invoice: Invoice) => {
    setPdfInvoiceId(invoice.id);
    setShowPDFModal(true);
  };

  const handleDeleteInvoice = async (invoiceId: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer cette facture ? Cette action est irréversible.')) {
      return;
    }

    try {
      const adminData = sessionStorage.getItem('portal_admin');
      if (!adminData) {
        alert('Session expirée. Veuillez vous reconnecter.');
        return;
      }

      const admin = JSON.parse(adminData);
      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/portal-admin-subscriptions`;

      const response = await fetch(apiUrl, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
        },
        body: JSON.stringify({
          admin_id: admin.id,
          payment_id: invoiceId
        }),
      });

      const data = await response.json();

      if (!response.ok || data.error) {
        throw new Error(data.error || 'Erreur lors de la suppression');
      }

      setInvoices(invoices.filter(inv => inv.id !== invoiceId));
      alert('Facture supprimée avec succès');
    } catch (error) {
      alert('Erreur lors de la suppression de la facture');
    }
  };

  const getStatusBadge = (status: string) => {
    const badges = {
      'completed': { label: 'Payé', class: 'bg-green-100 text-green-800' },
      'paid': { label: 'Payé', class: 'bg-green-100 text-green-800' },
      'pending': { label: 'En attente', class: 'bg-yellow-100 text-yellow-800' },
      'failed': { label: 'Échoué', class: 'bg-red-100 text-red-800' },
      'overdue': { label: 'En retard', class: 'bg-red-100 text-red-800' },
      'refunded': { label: 'Remboursé', class: 'bg-gray-100 text-gray-800' },
      'cancelled': { label: 'Annulé', class: 'bg-gray-100 text-gray-800' }
    };
    return badges[status as keyof typeof badges] || badges.pending;
  };

  const subscriptionInvoices = invoices.filter(inv => inv.type !== 'network_pack');
  const networkPackInvoices = invoices.filter(inv => inv.type === 'network_pack');

  const networkPackRevenue = networkPackInvoices
    .filter(inv => inv.status === 'completed')
    .reduce((sum, inv) => sum + inv.amount, 0);

  const documentPurchasesRevenue = documentPurchases
    .filter(purchase => purchase.payment_status === 'completed')
    .reduce((sum, purchase) => sum + purchase.amount, 0);

  const aiTokenPaymentsRevenue = aiTokenPayments
    .filter(payment => payment.status === 'completed')
    .reduce((sum, payment) => sum + payment.amount, 0);

  
  const filteredInvoices = filterStatus === 'all'
    ? subscriptionInvoices
    : subscriptionInvoices.filter(inv => inv.status === filterStatus);

  const filteredNetworkPacks = filterStatus === 'all'
    ? networkPackInvoices
    : networkPackInvoices.filter(inv => inv.status === filterStatus);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6">
        <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-xl p-6 text-white shadow-lg">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-white bg-opacity-20 rounded-lg">
              <DollarSign size={24} />
            </div>
            <TrendingUp size={20} className="opacity-80" />
          </div>
          <h3 className="text-sm font-medium opacity-90">Revenu Total</h3>
          <p className="text-3xl font-bold mt-2">{(stats.total_revenue || 0).toLocaleString()} {BASE_CURRENCY}</p>
          <p className="text-xs opacity-80 mt-2">Depuis le début</p>
        </div>

        <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl p-6 text-white shadow-lg">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-white bg-opacity-20 rounded-lg">
              <Calendar size={24} />
            </div>
            <TrendingUp size={20} className="opacity-80" />
          </div>
          <h3 className="text-sm font-medium opacity-90">Revenu Mensuel</h3>
          <p className="text-3xl font-bold mt-2">{(stats.monthly_revenue || 0).toLocaleString()} {BASE_CURRENCY}</p>
          <p className="text-xs opacity-80 mt-2">Ce mois</p>
        </div>

        <div className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl p-6 text-white shadow-lg">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-white bg-opacity-20 rounded-lg">
              <Package size={24} />
            </div>
            <TrendingUp size={20} className="opacity-80" />
          </div>
          <h3 className="text-sm font-medium opacity-90">Packs Network</h3>
          <p className="text-3xl font-bold mt-2">{networkPackRevenue.toLocaleString()} {BASE_CURRENCY}</p>
          <p className="text-xs opacity-80 mt-2">{networkPackInvoices.filter(inv => inv.status === 'completed').length} paiements</p>
        </div>

        <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-xl p-6 text-white shadow-lg">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-white bg-opacity-20 rounded-lg">
              <FileText size={24} />
            </div>
            <TrendingUp size={20} className="opacity-80" />
          </div>
          <h3 className="text-sm font-medium opacity-90">Achats de Documents</h3>
          <p className="text-3xl font-bold mt-2">{documentPurchasesRevenue.toLocaleString()} {BASE_CURRENCY}</p>
          <p className="text-xs opacity-80 mt-2">{documentPurchases.filter(p => p.payment_status === 'completed').length} achats</p>
        </div>

        <div className="bg-gradient-to-br from-purple-500 to-blue-600 rounded-xl p-6 text-white shadow-lg">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-white bg-opacity-20 rounded-lg">
              <Zap size={24} />
            </div>
            <TrendingUp size={20} className="opacity-80" />
          </div>
          <h3 className="text-sm font-medium opacity-90">Tokens AI</h3>
          <p className="text-3xl font-bold mt-2">{aiTokenPaymentsRevenue.toLocaleString()} {BASE_CURRENCY}</p>
          <p className="text-xs opacity-80 mt-2">{aiTokenPayments.filter(p => p.status === 'completed').length} achats</p>
        </div>

        <div className="bg-gradient-to-br from-red-500 to-pink-600 rounded-xl p-6 text-white shadow-lg">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-white bg-opacity-20 rounded-lg">
              <CreditCard size={24} />
            </div>
          </div>
          <h3 className="text-sm font-medium opacity-90">Abonnements Actifs</h3>
          <p className="text-3xl font-bold mt-2">{stats.total_subscriptions || 0}</p>
          <p className="text-xs opacity-80 mt-2">{stats.active_companies || 0} entreprises</p>
        </div>

        <div className="bg-white rounded-xl p-6 border-2 border-yellow-200 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-yellow-100 rounded-lg">
              <Receipt size={24} className="text-yellow-600" />
            </div>
            <TrendingDown size={20} className="text-yellow-600" />
          </div>
          <h3 className="text-sm font-medium text-gray-700">Factures en attente</h3>
          <p className="text-3xl font-bold text-yellow-600 mt-2">{stats.pending_invoices || 0}</p>
          <p className="text-xs text-gray-500 mt-2">À encaisser</p>
        </div>

        <div className="bg-white rounded-xl p-6 border-2 border-green-200 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-green-100 rounded-lg">
              <Receipt size={24} className="text-green-600" />
            </div>
            <TrendingUp size={20} className="text-green-600" />
          </div>
          <h3 className="text-sm font-medium text-gray-700">Factures payées</h3>
          <p className="text-3xl font-bold text-green-600 mt-2">{stats.paid_invoices || 0}</p>
          <p className="text-xs text-gray-500 mt-2">Ce mois</p>
        </div>

        <div className="bg-white rounded-xl p-6 border-2 border-blue-200 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-blue-100 rounded-lg">
              <Building2 size={24} className="text-blue-600" />
            </div>
          </div>
          <h3 className="text-sm font-medium text-gray-700">Entreprises Actives</h3>
          <p className="text-3xl font-bold text-blue-600 mt-2">{stats.active_companies || 0}</p>
          <p className="text-xs text-gray-500 mt-2">Avec abonnement</p>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200">
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-gray-900">Gestion Financière</h2>
            {activeTab === 'expenses' ? (
              <button
                onClick={() => setShowExpenseModal(true)}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                <Plus size={18} />
                Ajouter une dépense
              </button>
            ) : (
              <button className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
                <Download size={18} />
                Exporter
              </button>
            )}
          </div>

          <div className="flex gap-2 mb-6 flex-wrap">
            <button
              onClick={() => setActiveTab('invoices')}
              className={`flex items-center gap-2 px-6 py-3 rounded-lg font-semibold transition-colors ${
                activeTab === 'invoices'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              <Receipt size={20} />
              Factures Abonnements
            </button>
            <button
              onClick={() => setActiveTab('network_packs')}
              className={`flex items-center gap-2 px-6 py-3 rounded-lg font-semibold transition-colors ${
                activeTab === 'network_packs'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              <Package size={20} />
              Packs Network
            </button>
            <button
              onClick={() => setActiveTab('ai_tokens')}
              className={`flex items-center gap-2 px-6 py-3 rounded-lg font-semibold transition-colors ${
                activeTab === 'ai_tokens'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              <Zap size={20} />
              Tokens AI
            </button>
            <button
              onClick={() => setActiveTab('expenses')}
              className={`flex items-center gap-2 px-6 py-3 rounded-lg font-semibold transition-colors ${
                activeTab === 'expenses'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              <DollarSign size={20} />
              Dépenses de la plateforme
            </button>
            <button
              onClick={() => setActiveTab('document_purchases')}
              className={`flex items-center gap-2 px-6 py-3 rounded-lg font-semibold transition-colors ${
                activeTab === 'document_purchases'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              <FileText size={20} />
              Achats des documents
            </button>
          </div>

          {(activeTab === 'invoices' || activeTab === 'network_packs' || activeTab === 'document_purchases' || activeTab === 'ai_tokens') && (
            <div className="flex gap-2">
              <button
                onClick={() => setFilterStatus('all')}
                className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                  filterStatus === 'all'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                Toutes
              </button>
              <button
                onClick={() => setFilterStatus('completed')}
                className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                  filterStatus === 'completed'
                    ? 'bg-green-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                Payées
              </button>
              <button
                onClick={() => setFilterStatus('pending')}
                className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                  filterStatus === 'pending'
                    ? 'bg-yellow-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                En attente
              </button>
              <button
                onClick={() => setFilterStatus('failed')}
                className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                  filterStatus === 'failed'
                    ? 'bg-red-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                Échouées
              </button>
            </div>
          )}
        </div>

        {activeTab === 'invoices' ? (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                      Entreprise
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                      Montant
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                      Statut
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                      Date d'échéance
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                      Date de paiement
                    </th>
                    <th className="px-6 py-3 text-center text-xs font-bold text-gray-700 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {filteredInvoices.map((invoice) => {
                    const statusBadge = getStatusBadge(invoice.status);
                    return (
                      <tr key={invoice.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg flex items-center justify-center">
                              <Building2 size={20} className="text-white" />
                            </div>
                            <div>
                              <p className="font-semibold text-gray-900">{invoice.company_name}</p>
                              <p className="text-xs text-gray-500">
                                {new Date(invoice.created_at).toLocaleDateString('fr-FR')}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className="font-bold text-gray-900">
                            {(invoice.amount || 0).toLocaleString()} {invoice.currency}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${statusBadge.class}`}>
                            {statusBadge.label}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-gray-600">
                          {new Date(invoice.due_date).toLocaleDateString('fr-FR')}
                        </td>
                        <td className="px-6 py-4 text-gray-600">
                          {invoice.paid_at
                            ? new Date(invoice.paid_at).toLocaleDateString('fr-FR')
                            : '-'}
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center justify-center gap-2">
                            <button
                              onClick={() => handleViewInvoice(invoice)}
                              className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                              title="Voir les détails"
                            >
                              <Eye size={18} />
                            </button>
                            <button
                              onClick={() => handleDownloadInvoice(invoice)}
                              className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                              title="Télécharger"
                            >
                              <Download size={18} />
                            </button>
                            <button
                              onClick={() => handleDeleteInvoice(invoice.id)}
                              className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                              title="Supprimer"
                            >
                              <Trash2 size={18} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {filteredInvoices.length === 0 && (
              <div className="text-center py-12">
                <Receipt className="mx-auto text-gray-400 mb-3" size={48} />
                <p className="text-gray-600">Aucune facture trouvée</p>
              </div>
            )}
          </>
        ) : activeTab === 'network_packs' ? (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                      Entreprise
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                      Pack
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                      Montant
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                      Statut
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                      Date d'échéance
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                      Date de paiement
                    </th>
                    <th className="px-6 py-3 text-center text-xs font-bold text-gray-700 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {filteredNetworkPacks.map((invoice) => {
                    const statusBadge = getStatusBadge(invoice.status);
                    return (
                      <tr key={invoice.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-gradient-to-br from-orange-500 to-orange-600 rounded-lg flex items-center justify-center">
                              <Building2 size={20} className="text-white" />
                            </div>
                            <div>
                              <p className="font-semibold text-gray-900">{invoice.company_name}</p>
                              <p className="text-xs text-gray-500">
                                {new Date(invoice.created_at).toLocaleDateString('fr-FR')}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gradient-to-r from-orange-100 to-orange-200 text-orange-800">
                            {invoice.pack_name || 'Pack Network'}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <span className="font-bold text-gray-900">
                            {(invoice.amount || 0).toLocaleString()} {invoice.currency}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${statusBadge.class}`}>
                            {statusBadge.label}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-gray-600">
                          {new Date(invoice.due_date).toLocaleDateString('fr-FR')}
                        </td>
                        <td className="px-6 py-4 text-gray-600">
                          {invoice.paid_at
                            ? new Date(invoice.paid_at).toLocaleDateString('fr-FR')
                            : '-'}
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center justify-center gap-2">
                            <button
                              onClick={() => handleViewInvoice(invoice)}
                              className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                              title="Voir les détails"
                            >
                              <Eye size={18} />
                            </button>
                            <button
                              onClick={() => handleDeleteInvoice(invoice.id)}
                              className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                              title="Supprimer"
                            >
                              <Trash2 size={18} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {filteredNetworkPacks.length === 0 && (
              <div className="text-center py-12">
                <Package className="mx-auto text-gray-400 mb-3" size={48} />
                <p className="text-gray-600">Aucun paiement de pack network trouvé</p>
              </div>
            )}
          </>
        ) : activeTab === 'document_purchases' ? (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                      Document
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                      Entreprise
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                      Acheteur
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                      Montant
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                      Statut
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                      Date d'achat
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                      Référence
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {documentPurchases
                    .filter(purchase => filterStatus === 'all' || purchase.payment_status === filterStatus)
                    .map((purchase) => {
                    const statusBadge = getStatusBadge(purchase.payment_status);
                    return (
                      <tr key={purchase.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-green-600 rounded-lg flex items-center justify-center">
                              <FileText size={20} className="text-white" />
                            </div>
                            <div>
                              <p className="font-semibold text-gray-900">{purchase.document_title}</p>
                              {purchase.document_category && (
                                <p className="text-xs text-gray-500 capitalize">{purchase.document_category}</p>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            <Building2 size={16} className="text-gray-400" />
                            <span className="text-gray-900">{purchase.company_name}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-gray-600">
                          {purchase.purchaser_first_name && purchase.purchaser_last_name
                            ? `${purchase.purchaser_first_name} ${purchase.purchaser_last_name}`
                            : '-'}
                        </td>
                        <td className="px-6 py-4">
                          <span className="font-bold text-green-600">
                            +{(purchase.amount || 0).toLocaleString()} {purchase.currency}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${statusBadge.class}`}>
                            {statusBadge.label}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-gray-600">
                          {new Date(purchase.purchased_at || purchase.created_at).toLocaleDateString('fr-FR', {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center justify-center group relative">
                            <Eye
                              size={18}
                              className="text-gray-400 hover:text-blue-600 cursor-pointer transition-colors"
                            />
                            <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-3 py-2 bg-gray-900 text-white text-xs font-mono rounded shadow-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-10">
                              {decodePaymentReference(purchase.payment_reference)}
                            </div>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {documentPurchases.length === 0 && (
              <div className="text-center py-12">
                <FileText className="mx-auto text-gray-400 mb-3" size={48} />
                <p className="text-gray-600">Aucun achat de document trouvé</p>
              </div>
            )}

            {documentPurchases.length > 0 && documentPurchases.filter(purchase => filterStatus === 'all' || purchase.payment_status === filterStatus).length === 0 && (
              <div className="text-center py-12">
                <FileText className="mx-auto text-gray-400 mb-3" size={48} />
                <p className="text-gray-600">Aucun achat de document avec ce statut</p>
              </div>
            )}
          </>
        ) : activeTab === 'ai_tokens' ? (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                      Entreprise
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                      Pack
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                      Tokens
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                      Montant
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                      Méthode de paiement
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                      Statut
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                      Date
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                      Référence
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {aiTokenPayments
                    .filter(payment => filterStatus === 'all' || payment.status === filterStatus)
                    .map((payment) => {
                    const statusBadge = getStatusBadge(payment.status);
                    return (
                      <tr key={payment.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-blue-600 rounded-lg flex items-center justify-center">
                              <Building2 size={20} className="text-white" />
                            </div>
                            <div>
                              <p className="font-semibold text-gray-900">{payment.company_name}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            <Zap size={16} className="text-blue-600" />
                            <span className="text-gray-900">{payment.pack_name}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className="font-semibold text-blue-600">
                            {payment.tokens_amount.toLocaleString()}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <span className="font-semibold text-gray-900">
                            {payment.amount.toLocaleString()} {payment.currency}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            <CreditCard size={16} className="text-gray-500" />
                            <span className="text-sm text-gray-600 capitalize">{payment.payment_method}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${statusBadge.class}`}>
                            {statusBadge.label}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-600">
                          {new Date(payment.created_at).toLocaleString('fr-FR', {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center justify-center group relative">
                            <Eye
                              size={18}
                              className="text-gray-400 hover:text-blue-600 cursor-pointer transition-colors"
                            />
                            <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-3 py-2 bg-gray-900 text-white text-xs font-mono rounded shadow-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-10">
                              {decodePaymentReference(payment.transaction_id)}
                            </div>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {aiTokenPayments.length === 0 && (
              <div className="text-center py-12">
                <Zap className="mx-auto text-gray-400 mb-3" size={48} />
                <p className="text-gray-600">Aucun achat de tokens AI trouvé</p>
              </div>
            )}

            {aiTokenPayments.length > 0 && aiTokenPayments.filter(payment => filterStatus === 'all' || payment.status === filterStatus).length === 0 && (
              <div className="text-center py-12">
                <Zap className="mx-auto text-gray-400 mb-3" size={48} />
                <p className="text-gray-600">Aucun achat de tokens AI avec ce statut</p>
              </div>
            )}
          </>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                      Description
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                      Catégorie
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                      Fournisseur
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                      Montant
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                      Date
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                      Récurrence
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {expenses.map((expense) => {
                    const categoryIcons = {
                      hebergement: Server,
                      plugin: Package,
                      service: Zap,
                      marketing: TrendingUp,
                      infrastructure: Building2,
                      autre: Receipt
                    };
                    const CategoryIcon = categoryIcons[expense.category as keyof typeof categoryIcons] || Receipt;

                    return (
                      <tr key={expense.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-gradient-to-br from-orange-500 to-red-600 rounded-lg flex items-center justify-center">
                              <CategoryIcon size={20} className="text-white" />
                            </div>
                            <div>
                              <p className="font-semibold text-gray-900">{expense.title}</p>
                              {expense.description && (
                                <p className="text-xs text-gray-500">{expense.description}</p>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 capitalize">
                            {expense.category}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-gray-600">
                          {expense.vendor}
                        </td>
                        <td className="px-6 py-4">
                          <span className="font-bold text-red-600">
                            -{expense.amount.toLocaleString()} {expense.currency}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-gray-600">
                          {new Date(expense.expense_date).toLocaleDateString('fr-FR')}
                        </td>
                        <td className="px-6 py-4">
                          {expense.is_recurring ? (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-800">
                              {expense.recurrence_period === 'monthly' ? 'Mensuel' :
                               expense.recurrence_period === 'yearly' ? 'Annuel' : 'Trimestriel'}
                            </span>
                          ) : (
                            <span className="text-gray-400 text-xs">Unique</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {expenses.length === 0 && (
              <div className="text-center py-12">
                <Receipt className="mx-auto text-gray-400 mb-3" size={48} />
                <p className="text-gray-600">Aucune dépense enregistrée</p>
              </div>
            )}
          </>
        )}
      </div>

      {showExpenseModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200 flex items-center justify-between">
              <h3 className="text-xl font-bold text-gray-900">Ajouter une dépense</h3>
              <button
                onClick={() => setShowExpenseModal(false)}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Titre *</label>
                <input
                  type="text"
                  value={newExpense.title}
                  onChange={(e) => setNewExpense({ ...newExpense, title: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Ex: Hébergement Supabase Pro"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Catégorie *</label>
                  <select
                    value={newExpense.category}
                    onChange={(e) => setNewExpense({ ...newExpense, category: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="hebergement">Hébergement</option>
                    <option value="plugin">Plugin tiers</option>
                    <option value="service">Service</option>
                    <option value="marketing">Marketing</option>
                    <option value="infrastructure">Infrastructure</option>
                    <option value="autre">Autre</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Fournisseur *</label>
                  <input
                    type="text"
                    value={newExpense.vendor}
                    onChange={(e) => setNewExpense({ ...newExpense, vendor: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Ex: Supabase, Vercel..."
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Montant *</label>
                  <input
                    type="number"
                    value={newExpense.amount}
                    onChange={(e) => setNewExpense({ ...newExpense, amount: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="0"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Devise</label>
                  <select
                    value={newExpense.currency}
                    onChange={(e) => setNewExpense({ ...newExpense, currency: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="GNF">GNF</option>
                    <option value="USD">USD</option>
                    <option value="EUR">EUR</option>
                    <option value="MAD">MAD</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Date de la dépense *</label>
                <input
                  type="date"
                  value={newExpense.expense_date}
                  onChange={(e) => setNewExpense({ ...newExpense, expense_date: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
                <textarea
                  value={newExpense.description}
                  onChange={(e) => setNewExpense({ ...newExpense, description: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  rows={3}
                  placeholder="Détails supplémentaires..."
                />
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="is_recurring"
                  checked={newExpense.is_recurring}
                  onChange={(e) => setNewExpense({ ...newExpense, is_recurring: e.target.checked })}
                  className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                />
                <label htmlFor="is_recurring" className="text-sm font-medium text-gray-700">
                  Dépense récurrente
                </label>
              </div>

              {newExpense.is_recurring && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Période de récurrence</label>
                  <select
                    value={newExpense.recurrence_period}
                    onChange={(e) => setNewExpense({ ...newExpense, recurrence_period: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="monthly">Mensuel</option>
                    <option value="quarterly">Trimestriel</option>
                    <option value="yearly">Annuel</option>
                  </select>
                </div>
              )}
            </div>

            <div className="p-6 border-t border-gray-200 flex gap-3 justify-end">
              <button
                onClick={() => setShowExpenseModal(false)}
                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Annuler
              </button>
              <button
                onClick={handleAddExpense}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                Enregistrer la dépense
              </button>
            </div>
          </div>
        </div>
      )}

      {showInvoiceModal && selectedInvoice && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200 flex items-center justify-between">
              <h3 className="text-xl font-bold text-gray-900">Détails de la facture</h3>
              <button
                onClick={() => setShowInvoiceModal(false)}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-1">Entreprise</label>
                  <p className="text-base font-semibold text-gray-900">{selectedInvoice.company_name}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-1">Type</label>
                  {selectedInvoice.type === 'network_pack' ? (
                    <div>
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gradient-to-r from-orange-100 to-orange-200 text-orange-800">
                        Pack Network
                      </span>
                      {selectedInvoice.pack_name && (
                        <p className="text-xs text-gray-600 mt-1">{selectedInvoice.pack_name}</p>
                      )}
                    </div>
                  ) : (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gradient-to-r from-blue-100 to-blue-200 text-blue-800">
                      Abonnement
                    </span>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-1">Statut</label>
                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusBadge(selectedInvoice.status).class}`}>
                    {getStatusBadge(selectedInvoice.status).label}
                  </span>
                </div>
                <div></div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-1">Montant</label>
                  <p className="text-lg font-bold text-gray-900">
                    {selectedInvoice.amount.toLocaleString()} {selectedInvoice.currency}
                  </p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-1">Date de création</label>
                  <p className="text-base text-gray-900">
                    {new Date(selectedInvoice.created_at).toLocaleDateString('fr-FR')}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-1">Date d'échéance</label>
                  <p className="text-base text-gray-900">
                    {new Date(selectedInvoice.due_date).toLocaleDateString('fr-FR')}
                  </p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-1">Date de paiement</label>
                  <p className="text-base text-gray-900">
                    {selectedInvoice.paid_at
                      ? new Date(selectedInvoice.paid_at).toLocaleDateString('fr-FR')
                      : '-'}
                  </p>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">ID de la facture</label>
                <p className="text-xs text-gray-500 font-mono">{selectedInvoice.id}</p>
              </div>
            </div>

            <div className="p-6 border-t border-gray-200 flex gap-3 justify-end">
              <button
                onClick={() => setShowInvoiceModal(false)}
                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Fermer
              </button>
              <button
                onClick={() => handleDownloadInvoice(selectedInvoice)}
                className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
              >
                <Download size={18} />
                Télécharger
              </button>
            </div>
          </div>
        </div>
      )}

      {showPDFModal && pdfInvoiceId && (
        <SubscriptionInvoicePDF
          paymentId={pdfInvoiceId}
          onClose={() => {
            setShowPDFModal(false);
            setPdfInvoiceId(null);
          }}
        />
      )}
    </div>
  );
}
