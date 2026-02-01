import { useState, useEffect } from 'react';
import { Plus, Search, Filter } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import QuoteForm from './QuoteForm';
import QuoteList from './QuoteList';
import QuotePDFViewer from './QuotePDFViewer';
import { useCompanyCurrency } from '../../hooks/useCompanyCurrency';

interface QuoteManagerProps {
  statusFilter?: string;
}

export default function QuoteManager({ statusFilter }: QuoteManagerProps) {
  const { currency } = useCompanyCurrency();
  const { user } = useAuth();
  const [quotes, setQuotes] = useState<any[]>([]);
  const [filteredQuotes, setFilteredQuotes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [selectedQuote, setSelectedQuote] = useState<any>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentStatusFilter, setCurrentStatusFilter] = useState(statusFilter || 'all');
  const [viewingQuote, setViewingQuote] = useState<any>(null);

  useEffect(() => {
    fetchQuotes();
  }, []);

  useEffect(() => {
    setCurrentStatusFilter(statusFilter || 'all');
  }, [statusFilter]);

  useEffect(() => {
    filterQuotes();
  }, [searchTerm, currentStatusFilter, quotes]);

  const fetchQuotes = async () => {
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
        .from('quotes')
        .select(`
          *,
          customer:customers(id, name, company_name, type, email)
        `)
        .eq('company_id', profileData.company_id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setQuotes(data || []);
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  const filterQuotes = () => {
    let filtered = [...quotes];

    if (currentStatusFilter !== 'all') {
      if (currentStatusFilter === 'unsigned_closed') {
        filtered = filtered.filter(q => q.status === 'draft' || q.status === 'closed' || q.status === 'rejected');
      } else if (currentStatusFilter === 'signed_to_invoice') {
        filtered = filtered.filter(q => q.status === 'signed');
      } else if (currentStatusFilter === 'in_progress') {
        filtered = filtered.filter(q => q.status === 'signed' || q.status === 'sent');
      } else {
        filtered = filtered.filter(q => q.status === currentStatusFilter);
      }
    }

    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(quote =>
        quote.quote_number?.toLowerCase().includes(term) ||
        quote.title?.toLowerCase().includes(term) ||
        quote.customer?.name?.toLowerCase().includes(term) ||
        quote.customer?.company_name?.toLowerCase().includes(term)
      );
    }

    setFilteredQuotes(filtered);
  };

  const handleEdit = (quote: any) => {
    setSelectedQuote(quote);
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    try {
      const { error } = await supabase
        .from('quotes')
        .delete()
        .eq('id', id);

      if (error) throw error;
      fetchQuotes();
    } catch (error) {
    }
  };

  const handleToggleStatus = async (quote: any) => {
    try {
      const newStatus = quote.status === 'draft' ? 'signed' : 'draft';
      const updateData: any = { status: newStatus };

      if (newStatus === 'signed') {
        updateData.signed_date = new Date().toISOString().split('T')[0];
      } else {
        updateData.signed_date = null;
      }

      const { data, error } = await supabase
        .from('quotes')
        .update(updateData)
        .eq('id', quote.id)
        .select();

      if (error) {
        throw error;
      }

      fetchQuotes();
    } catch (error: any) {
      alert(`Erreur lors du changement de statut: ${error.message || 'Erreur inconnue'}`);
    }
  };

  const handleCloseForm = () => {
    setShowForm(false);
    setSelectedQuote(null);
  };

  const handleSave = () => {
    fetchQuotes();
    handleCloseForm();
  };

  const handleConvertToInvoice = async (quote: any) => {
    if (!confirm('Voulez-vous transformer ce devis en facture ?')) {
      return;
    }

    try {
      const { data: profileData } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user?.id)
        .maybeSingle();

      if (!profileData?.company_id) {
        alert('Erreur: Entreprise non trouvée');
        return;
      }

      const { count } = await supabase
        .from('invoices')
        .select('*', { count: 'exact', head: true })
        .eq('company_id', profileData.company_id);

      const year = new Date().getFullYear();
      const invoiceNumber = `FAC${year}-${String((count || 0) + 1).padStart(5, '0')}`;

      const { data: quoteItems } = await supabase
        .from('quote_items')
        .select('*')
        .eq('quote_id', quote.id)
        .order('order_index');

      const dueDate = new Date();
      dueDate.setDate(dueDate.getDate() + 30);

      const invoiceData = {
        company_id: profileData.company_id,
        customer_id: quote.customer_id,
        quote_id: quote.id,
        invoice_number: invoiceNumber,
        title: `FACTURE | ${invoiceNumber}`,
        description: quote.description,
        status: 'draft',
        issue_date: new Date().toISOString().split('T')[0],
        due_date: dueDate.toISOString().split('T')[0],
        payment_date: null,
        subtotal: quote.subtotal,
        tax_amount: quote.tax_amount,
        discount_amount: quote.discount_amount,
        total_amount: quote.total_amount,
        amount_paid: 0,
        amount_due: quote.total_amount,
        currency: quote.currency,
        payment_method: null,
        notes: quote.notes,
        terms_conditions: quote.terms_conditions,
        created_by: user?.id
      };

      const { data: newInvoice, error: invoiceError } = await supabase
        .from('invoices')
        .insert([invoiceData])
        .select()
        .single();

      if (invoiceError) throw invoiceError;

      if (quoteItems && quoteItems.length > 0) {
        const invoiceItems = quoteItems.map((item: any) => ({
          invoice_id: newInvoice.id,
          item_type: item.item_type,
          name: item.name,
          description: item.description,
          quantity: item.quantity,
          unit_price: item.unit_price,
          tax_rate: item.tax_rate,
          discount_rate: item.discount_rate,
          total: item.total,
          order_index: item.order_index
        }));

        const { error: itemsError } = await supabase
          .from('invoice_items')
          .insert(invoiceItems);

        if (itemsError) throw itemsError;
      }

      const { error: updateError } = await supabase
        .from('quotes')
        .update({ status: 'invoiced' })
        .eq('id', quote.id);

      if (updateError) throw updateError;

      alert(`Facture ${invoiceNumber} créée avec succès!`);
      fetchQuotes();
    } catch (error: any) {
      alert('Erreur lors de la conversion en facture: ' + error.message);
    }
  };

  const getPageTitle = () => {
    switch (currentStatusFilter) {
      case 'all':
        return 'Tous les Devis';
      case 'unsigned_closed':
        return 'Non signés (Fermé)';
      case 'in_progress':
        return 'En cours';
      case 'signed_to_invoice':
        return 'Signé (à facturer)';
      default:
        return 'Mes Devis';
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
      {!showForm ? (
        <>
          <div className="flex items-center justify-between">
            <h1 className="text-3xl font-black text-dark">{getPageTitle()}</h1>
            <button
              onClick={() => setShowForm(true)}
              className="flex items-center gap-2 px-6 py-2.5 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors font-semibold"
            >
              <Plus size={20} />
              Nouveau Devis
            </button>
          </div>

          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                <input
                  type="text"
                  placeholder="Rechercher un devis..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>
            </div>

            <div className="sm:w-64">
              <div className="relative">
                <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                <select
                  value={currentStatusFilter}
                  onChange={(e) => setCurrentStatusFilter(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary appearance-none bg-white"
                >
                  <option value="all">Tous les devis</option>
                  <option value="unsigned_closed">Non signés (Fermé)</option>
                  <option value="in_progress">En cours</option>
                  <option value="signed_to_invoice">Signé (à facturer)</option>
                  <option value="invoiced">Facturés</option>
                </select>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg p-4 border border-gray-200">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-600">
                <span className="font-semibold text-dark">{filteredQuotes.length}</span> devis
                {searchTerm && ` trouvé(s) pour "${searchTerm}"`}
              </p>
              {filteredQuotes.length > 0 && (
                <div className="flex items-center gap-4 text-sm">
                  <div>
                    <span className="text-gray-600">Total: </span>
                    <span className="font-bold text-primary">
                      {filteredQuotes.reduce((sum, q) => sum + parseFloat(q.total_amount), 0).toLocaleString()} {currency}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>

          <QuoteList
            quotes={filteredQuotes}
            onEdit={handleEdit}
            onDelete={handleDelete}
            onView={(quote) => setViewingQuote(quote)}
            onConvertToInvoice={handleConvertToInvoice}
            onToggleStatus={handleToggleStatus}
          />

          {viewingQuote && (
            <QuotePDFViewer
              quote={viewingQuote}
              onClose={() => setViewingQuote(null)}
              onAccept={() => handleConvertToInvoice(viewingQuote)}
            />
          )}
        </>
      ) : (
        <QuoteForm
          quote={selectedQuote}
          onClose={handleCloseForm}
          onSave={handleSave}
        />
      )}
    </div>
  );
}
