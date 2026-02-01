import { useState, useEffect } from 'react';
import { Search, Filter, Plus } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { useCompanyCurrency } from '../../hooks/useCompanyCurrency';
import InvoiceList from './InvoiceList';
import InvoiceForm from './InvoiceForm';
import InvoicePDFViewer from './InvoicePDFViewer';
import PaymentForm from './PaymentForm';
import PaymentLinkGenerator from './PaymentLinkGenerator';

interface InvoiceManagerProps{
  statusFilter?: string;
}

export default function InvoiceManager({ statusFilter: initialStatusFilter = 'all' }: InvoiceManagerProps = {}) {
  const { user } = useAuth();
  const { currency } = useCompanyCurrency();
  const [invoices, setInvoices] = useState<any[]>([]);
  const [filteredInvoices, setFilteredInvoices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState(initialStatusFilter);
  const [showForm, setShowForm] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<any>(null);
  const [showPDFViewer, setShowPDFViewer] = useState(false);
  const [viewingInvoice, setViewingInvoice] = useState<any>(null);
  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const [paymentInvoice, setPaymentInvoice] = useState<any>(null);
  const [showPaymentLinkGenerator, setShowPaymentLinkGenerator] = useState(false);
  const [paymentLinkInvoice, setPaymentLinkInvoice] = useState<any>(null);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);

  useEffect(() => {
    fetchInvoices();
  }, []);

  useEffect(() => {
    setStatusFilter(initialStatusFilter);
  }, [initialStatusFilter]);

  useEffect(() => {
    filterInvoices();
  }, [searchTerm, statusFilter, invoices]);

  const fetchInvoices = async () => {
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

      const { data, error } = await supabase
        .from('invoices')
        .select('*, customer:customer_id(id, name, company_name, type, address, city, postal_code, country, nif_code, vat_number, phone, email, website, client_code), quote:quote_id(quote_number)')
        .eq('company_id', profileData.company_id)
        .not('invoice_number', 'like', 'INV-SUB-%')
        .order('created_at', { ascending: false });

      if (error) throw error;

      const invoicesWithPayments = await Promise.all((data || []).map(async (invoice) => {
        const { data: payments } = await supabase
          .from('payments')
          .select('amount')
          .eq('invoice_id', invoice.id);

        const totalPaid = payments?.reduce((sum, p) => sum + parseFloat(p.amount), 0) || 0;
        const totalAmount = parseFloat(invoice.total_amount) || 0;
        const amountDue = Math.max(0, totalAmount - totalPaid);

        return {
          ...invoice,
          amount_paid: totalPaid,
          amount_due: amountDue
        };
      }));

      setInvoices(invoicesWithPayments);
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  const filterInvoices = () => {
    let filtered = [...invoices];

    if (statusFilter !== 'all') {
      if (statusFilter === 'unpaid') {
        filtered = filtered.filter(inv =>
          (inv.status === 'draft' || inv.status === 'validated' || inv.status === 'sent' || inv.status === 'overdue') &&
          (inv.amount_due > 0 || inv.amount_paid === 0)
        );
      } else {
        filtered = filtered.filter(inv => inv.status === statusFilter);
      }
    }

    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(invoice =>
        invoice.invoice_number?.toLowerCase().includes(term) ||
        invoice.title?.toLowerCase().includes(term) ||
        invoice.customer?.name?.toLowerCase().includes(term) ||
        invoice.customer?.company_name?.toLowerCase().includes(term)
      );
    }

    setFilteredInvoices(filtered);
  };

  const handleView = (invoice: any) => {
    setViewingInvoice(invoice);
    setShowPDFViewer(true);
  };

  const handleEdit = (invoice: any) => {
    setSelectedInvoice(invoice);
    setShowForm(true);
  };

  const handleCreate = () => {
    setSelectedInvoice(null);
    setShowForm(true);
  };

  const handleCloseForm = () => {
    setShowForm(false);
    setSelectedInvoice(null);
  };

  const handleSaveForm = () => {
    fetchInvoices();
  };

  const handleValidate = async (invoice: any) => {
    if (!confirm('Voulez-vous valider cette facture ?')) {
      return;
    }

    try {
      const { error } = await supabase
        .from('invoices')
        .update({
          status: 'validated'
        })
        .eq('id', invoice.id);

      if (error) throw error;
      fetchInvoices();
    } catch (error) {
      alert('Erreur lors de la validation de la facture');
    }
  };

  const handlePayment = (invoice: any) => {
    setPaymentInvoice(invoice);
    setShowPaymentForm(true);
  };

  const handlePaymentSuccess = () => {
    fetchInvoices();
  };

  const handleGeneratePaymentLink = (invoice: any) => {
    setPaymentLinkInvoice(invoice);
    setShowPaymentLinkGenerator(true);
  };

  const handlePaymentLinkSuccess = () => {
    setShowPaymentLinkGenerator(false);
    setPaymentLinkInvoice(null);
    fetchInvoices();
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer cette facture ?')) {
      return;
    }

    try {
      const { error } = await supabase
        .from('invoices')
        .delete()
        .eq('id', id);

      if (error) throw error;
      fetchInvoices();
    } catch (error) {
    }
  };

  const handleForceDelete = async (id: string) => {
    if (!confirm('⚠️ ATTENTION: Vous êtes sur le point de supprimer définitivement cette facture et TOUS ses paiements associés.\n\nCette action est IRRÉVERSIBLE.\n\nÊtes-vous absolument sûr de vouloir continuer ?')) {
      return;
    }

    try {
      const { data: paymentLinks } = await supabase
        .from('invoice_payment_links')
        .select('id')
        .eq('invoice_id', id);

      if (paymentLinks && paymentLinks.length > 0) {
        const { error: linksError } = await supabase
          .from('invoice_payment_links')
          .delete()
          .eq('invoice_id', id);

        if (linksError) throw linksError;
      }

      const { data: payments } = await supabase
        .from('payments')
        .select('id')
        .eq('invoice_id', id);

      if (payments && payments.length > 0) {
        const { error: paymentsError } = await supabase
          .from('payments')
          .delete()
          .eq('invoice_id', id);

        if (paymentsError) throw paymentsError;
      }

      const { data: items } = await supabase
        .from('invoice_items')
        .select('id')
        .eq('invoice_id', id);

      if (items && items.length > 0) {
        const { error: itemsError } = await supabase
          .from('invoice_items')
          .delete()
          .eq('invoice_id', id);

        if (itemsError) throw itemsError;
      }

      const { error: invoiceError } = await supabase
        .from('invoices')
        .delete()
        .eq('id', id);

      if (invoiceError) throw invoiceError;

      alert('✓ Facture et toutes ses données associées supprimées avec succès');
      fetchInvoices();
    } catch (error) {
      alert('Erreur lors de la suppression de la facture');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  const getTitle = () => {
    switch (statusFilter) {
      case 'unpaid': return 'Factures impayées';
      case 'partially_paid': return 'Factures commencées';
      case 'paid': return 'Factures payées';
      case 'cancelled': return 'Factures abandonnées';
      default: return 'Factures';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-black text-dark">{getTitle()}</h1>
        <button
          onClick={handleCreate}
          className="flex items-center gap-2 px-6 py-2.5 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors font-semibold"
        >
          <Plus size={20} />
          Nouvelle Facture
        </button>
      </div>

      <div className="flex flex-col sm:flex-row gap-4">
        <div className="flex-1">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="Rechercher une facture..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
            />
          </div>
        </div>

        <div className="flex gap-2 flex-wrap">
          <button
            onClick={() => setStatusFilter('all')}
            className={`px-4 py-2 rounded-lg font-semibold text-sm transition-all ${
              statusFilter === 'all'
                ? 'bg-blue-600 text-white shadow-md'
                : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
            }`}
          >
            Toutes
          </button>
          <button
            onClick={() => setStatusFilter('unpaid')}
            className={`px-4 py-2 rounded-lg font-semibold text-sm transition-all ${
              statusFilter === 'unpaid'
                ? 'bg-red-600 text-white shadow-md'
                : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
            }`}
          >
            Impayées
          </button>
          <button
            onClick={() => setStatusFilter('draft')}
            className={`px-4 py-2 rounded-lg font-semibold text-sm transition-all ${
              statusFilter === 'draft'
                ? 'bg-gray-600 text-white shadow-md'
                : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
            }`}
          >
            Brouillons
          </button>
          <button
            onClick={() => setStatusFilter('paid')}
            className={`px-4 py-2 rounded-lg font-semibold text-sm transition-all ${
              statusFilter === 'paid'
                ? 'bg-green-600 text-white shadow-md'
                : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
            }`}
          >
            Payées
          </button>
          <button
            onClick={() => setStatusFilter('cancelled')}
            className={`px-4 py-2 rounded-lg font-semibold text-sm transition-all ${
              statusFilter === 'cancelled'
                ? 'bg-orange-600 text-white shadow-md'
                : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
            }`}
          >
            Abandonnées
          </button>
        </div>
      </div>

      <div className="bg-white rounded-lg p-4 border border-gray-200">
        <div className="flex items-center justify-between">
          <p className="text-sm text-gray-600">
            <span className="font-semibold text-dark">{filteredInvoices.length}</span> facture(s)
          </p>
          {filteredInvoices.length > 0 && (
            <div className="flex items-center gap-4 text-sm">
              <div>
                <span className="text-gray-600">Total: </span>
                <span className="font-bold text-primary">
                  {filteredInvoices.reduce((sum, inv) => sum + parseFloat(inv.total_amount), 0).toLocaleString()} {currency}
                </span>
              </div>
              <div>
                <span className="text-gray-600">Payé: </span>
                <span className="font-bold text-green-600">
                  {filteredInvoices.reduce((sum, inv) => sum + (parseFloat(inv.amount_paid) || 0), 0).toLocaleString()} {currency}
                </span>
              </div>
              <div>
                <span className="text-gray-600">Dû: </span>
                <span className="font-bold text-red-600">
                  {filteredInvoices.reduce((sum, inv) => sum + (parseFloat(inv.amount_due) || 0), 0).toLocaleString()} {currency}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      <InvoiceList
        invoices={filteredInvoices}
        onView={handleView}
        onEdit={handleEdit}
        onPayment={handlePayment}
        onGeneratePaymentLink={handleGeneratePaymentLink}
        onValidate={handleValidate}
        onDelete={handleDelete}
        isSuperAdmin={isSuperAdmin}
        onForceDelete={handleForceDelete}
      />

      {showForm && (
        <InvoiceForm
          invoice={selectedInvoice}
          onClose={handleCloseForm}
          onSave={handleSaveForm}
        />
      )}

      {showPDFViewer && viewingInvoice && (
        <InvoicePDFViewer
          invoice={viewingInvoice}
          onClose={() => {
            setShowPDFViewer(false);
            setViewingInvoice(null);
          }}
        />
      )}

      {showPaymentForm && paymentInvoice && (
        <PaymentForm
          invoice={paymentInvoice}
          onClose={() => {
            setShowPaymentForm(false);
            setPaymentInvoice(null);
          }}
          onSuccess={handlePaymentSuccess}
        />
      )}

      {showPaymentLinkGenerator && paymentLinkInvoice && (
        <PaymentLinkGenerator
          invoice={paymentLinkInvoice}
          onClose={() => {
            setShowPaymentLinkGenerator(false);
            setPaymentLinkInvoice(null);
          }}
          onSuccess={handlePaymentLinkSuccess}
        />
      )}
    </div>
  );
}
