import { useState, useEffect } from 'react';
import { FileText, Plus, Search, Send, Eye, Edit, Trash2, AlertCircle, CheckCircle, Clock, XCircle, DollarSign } from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface Invoice {
  id: string;
  invoice_number: string;
  company_id: string;
  company_name: string;
  issue_date: string;
  due_date: string;
  status: string;
  total_amount: number;
  paid_amount: number;
  currency: string;
  notes: string;
  terms: string;
}

interface InvoiceItem {
  id: string;
  description: string;
  item_type: string;
  quantity: number;
  unit_price: number;
  amount: number;
}

interface Company {
  id: string;
  name: string;
}

export default function InvoicesManager() {
  const BASE_CURRENCY = 'GNF';
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [invoiceItems, setInvoiceItems] = useState<InvoiceItem[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [formData, setFormData] = useState({
    company_id: '',
    issue_date: new Date().toISOString().split('T')[0],
    due_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    notes: '',
    terms: 'Paiement attendu dans les 30 jours suivant la date de facturation.',
    items: [
      {
        description: '',
        item_type: 'subscription',
        quantity: 1,
        unit_price: 0
      }
    ]
  });

  const [stats, setStats] = useState({
    total_invoices: 0,
    total_amount: 0,
    paid_amount: 0,
    pending_amount: 0,
    overdue_count: 0
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      await Promise.all([
        loadInvoices(),
        loadCompanies(),
        loadStats()
      ]);
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  const loadInvoices = async () => {
    const { data, error } = await supabase
      .from('platform_invoices')
      .select(`
        *,
        companies!platform_invoices_company_id_fkey (
          name
        )
      `)
      .order('created_at', { ascending: false });

    if (error) {
      return;
    }

    const mappedInvoices = (data || []).map(invoice => ({
      ...invoice,
      company_name: invoice.companies?.name || 'N/A'
    }));

    setInvoices(mappedInvoices);
  };

  const loadCompanies = async () => {
    const { data, error } = await supabase
      .from('companies')
      .select('id, name')
      .order('name');

    if (error) {
      return;
    }

    setCompanies(data || []);
  };

  const loadStats = async () => {
    const { data, error } = await supabase
      .from('platform_invoices')
      .select('status, total_amount, paid_amount');

    if (error) {
      return;
    }

    const invoices = data || [];
    const totalAmount = invoices.reduce((sum, inv) => sum + (parseFloat(inv.total_amount) || 0), 0);
    const paidAmount = invoices.reduce((sum, inv) => sum + (parseFloat(inv.paid_amount) || 0), 0);
    const overdueCount = invoices.filter(inv => inv.status === 'overdue').length;

    setStats({
      total_invoices: invoices.length,
      total_amount: totalAmount,
      paid_amount: paidAmount,
      pending_amount: totalAmount - paidAmount,
      overdue_count: overdueCount
    });
  };

  const generateInvoiceNumber = async () => {
    const { data, error } = await supabase.rpc('generate_platform_invoice_number');
    if (error) {
      return 'INV-' + Date.now();
    }
    return data;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const invoiceNumber = await generateInvoiceNumber();

      const subtotal = formData.items.reduce((sum, item) => sum + (item.quantity * item.unit_price), 0);
      const taxRate = 0;
      const taxAmount = subtotal * (taxRate / 100);
      const totalAmount = subtotal + taxAmount;

      const { data: invoice, error: invoiceError } = await supabase
        .from('platform_invoices')
        .insert([{
          invoice_number: invoiceNumber,
          company_id: formData.company_id,
          issue_date: formData.issue_date,
          due_date: formData.due_date,
          status: 'draft',
          subtotal,
          tax_rate: taxRate,
          tax_amount: taxAmount,
          total_amount: totalAmount,
          notes: formData.notes,
          terms: formData.terms,
          created_by: 'platform_admin'
        }])
        .select()
        .single();

      if (invoiceError) throw invoiceError;

      const items = formData.items.map(item => ({
        invoice_id: invoice.id,
        description: item.description,
        item_type: item.item_type,
        quantity: item.quantity,
        unit_price: item.unit_price,
        amount: item.quantity * item.unit_price
      }));

      const { error: itemsError } = await supabase
        .from('platform_invoice_items')
        .insert(items);

      if (itemsError) throw itemsError;

      alert('Facture créée avec succès!');
      setShowModal(false);
      resetForm();
      loadData();
    } catch (error) {
      alert('Erreur lors de la création de la facture');
    }
  };

  const handleSendInvoice = async (invoiceId: string) => {
    if (!confirm('Confirmer l\'envoi de cette facture au client?')) return;

    try {
      const { error } = await supabase
        .from('platform_invoices')
        .update({ status: 'sent' })
        .eq('id', invoiceId);

      if (error) throw error;

      alert('Facture envoyée avec succès!');
      loadData();
    } catch (error) {
      alert('Erreur lors de l\'envoi de la facture');
    }
  };

  const handleMarkAsPaid = async (invoiceId: string, totalAmount: number) => {
    if (!confirm('Marquer cette facture comme payée?')) return;

    try {
      const { error } = await supabase
        .from('platform_invoices')
        .update({
          status: 'paid',
          paid_amount: totalAmount,
          paid_at: new Date().toISOString()
        })
        .eq('id', invoiceId);

      if (error) throw error;

      alert('Facture marquée comme payée!');
      loadData();
    } catch (error) {
      alert('Erreur lors de la mise à jour');
    }
  };

  const handleDelete = async (invoiceId: string) => {
    if (!confirm('Confirmer la suppression de cette facture?')) return;

    try {
      const { error } = await supabase
        .from('platform_invoices')
        .delete()
        .eq('id', invoiceId);

      if (error) throw error;

      alert('Facture supprimée!');
      loadData();
    } catch (error) {
      alert('Erreur lors de la suppression');
    }
  };

  const handleViewInvoice = async (invoice: Invoice) => {
    setSelectedInvoice(invoice);

    const { data, error } = await supabase
      .from('platform_invoice_items')
      .select('*')
      .eq('invoice_id', invoice.id);

    if (!error && data) {
      setInvoiceItems(data);
    }

    setShowViewModal(true);
  };

  const resetForm = () => {
    setFormData({
      company_id: '',
      issue_date: new Date().toISOString().split('T')[0],
      due_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      notes: '',
      terms: 'Paiement attendu dans les 30 jours suivant la date de facturation.',
      items: [
        {
          description: '',
          item_type: 'subscription',
          quantity: 1,
          unit_price: 0
        }
      ]
    });
  };

  const addItem = () => {
    setFormData({
      ...formData,
      items: [
        ...formData.items,
        {
          description: '',
          item_type: 'subscription',
          quantity: 1,
          unit_price: 0
        }
      ]
    });
  };

  const removeItem = (index: number) => {
    const newItems = formData.items.filter((_, i) => i !== index);
    setFormData({ ...formData, items: newItems });
  };

  const updateItem = (index: number, field: string, value: any) => {
    const newItems = [...formData.items];
    newItems[index] = { ...newItems[index], [field]: value };
    setFormData({ ...formData, items: newItems });
  };

  const getStatusBadge = (status: string) => {
    const badges = {
      'draft': { label: 'Brouillon', class: 'bg-gray-100 text-gray-800', icon: Edit },
      'sent': { label: 'Envoyée', class: 'bg-blue-100 text-blue-800', icon: Send },
      'paid': { label: 'Payée', class: 'bg-green-100 text-green-800', icon: CheckCircle },
      'overdue': { label: 'En retard', class: 'bg-red-100 text-red-800', icon: AlertCircle },
      'cancelled': { label: 'Annulée', class: 'bg-gray-100 text-gray-800', icon: XCircle }
    };
    return badges[status as keyof typeof badges] || badges.draft;
  };

  const filteredInvoices = invoices.filter(invoice => {
    const matchesSearch = invoice.company_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          invoice.invoice_number.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = filterStatus === 'all' || invoice.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white rounded-xl p-6 border-2 border-blue-200 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <FileText className="text-blue-600" size={24} />
            <DollarSign className="text-blue-400" size={20} />
          </div>
          <p className="text-2xl font-bold text-blue-600">{stats.total_invoices}</p>
          <p className="text-sm text-gray-600">Total Factures</p>
        </div>

        <div className="bg-white rounded-xl p-6 border-2 border-green-200 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <DollarSign className="text-green-600" size={24} />
          </div>
          <p className="text-2xl font-bold text-green-600">{stats.total_amount.toLocaleString()}</p>
          <p className="text-sm text-gray-600">Montant Total ({BASE_CURRENCY})</p>
        </div>

        <div className="bg-white rounded-xl p-6 border-2 border-emerald-200 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <CheckCircle className="text-emerald-600" size={24} />
          </div>
          <p className="text-2xl font-bold text-emerald-600">{stats.paid_amount.toLocaleString()}</p>
          <p className="text-sm text-gray-600">Payé ({BASE_CURRENCY})</p>
        </div>

        <div className="bg-white rounded-xl p-6 border-2 border-yellow-200 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <Clock className="text-yellow-600" size={24} />
          </div>
          <p className="text-2xl font-bold text-yellow-600">{stats.pending_amount.toLocaleString()}</p>
          <p className="text-sm text-gray-600">En attente ({BASE_CURRENCY})</p>
        </div>

        <div className="bg-white rounded-xl p-6 border-2 border-red-200 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <AlertCircle className="text-red-600" size={24} />
          </div>
          <p className="text-2xl font-bold text-red-600">{stats.overdue_count}</p>
          <p className="text-sm text-gray-600">En retard</p>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200">
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-gray-900">Gestion des Factures</h2>
            <button
              onClick={() => setShowModal(true)}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Plus size={18} />
              Nouvelle Facture
            </button>
          </div>

          <div className="flex gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
              <input
                type="text"
                placeholder="Rechercher une facture..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">Tous les statuts</option>
              <option value="draft">Brouillon</option>
              <option value="sent">Envoyée</option>
              <option value="paid">Payée</option>
              <option value="overdue">En retard</option>
              <option value="cancelled">Annulée</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase">Numéro</th>
                <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase">Entreprise</th>
                <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase">Date émission</th>
                <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase">Date échéance</th>
                <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase">Montant</th>
                <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase">Statut</th>
                <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {filteredInvoices.map((invoice) => {
                const statusBadge = getStatusBadge(invoice.status);
                const StatusIcon = statusBadge.icon;
                return (
                  <tr key={invoice.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <span className="font-semibold text-gray-900">{invoice.invoice_number}</span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-gray-900">{invoice.company_name}</span>
                    </td>
                    <td className="px-6 py-4 text-gray-600">
                      {new Date(invoice.issue_date).toLocaleDateString('fr-FR')}
                    </td>
                    <td className="px-6 py-4 text-gray-600">
                      {new Date(invoice.due_date).toLocaleDateString('fr-FR')}
                    </td>
                    <td className="px-6 py-4">
                      <span className="font-bold text-gray-900">
                        {invoice.total_amount.toLocaleString()} {invoice.currency}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium ${statusBadge.class}`}>
                        <StatusIcon size={14} />
                        {statusBadge.label}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleViewInvoice(invoice)}
                          className="p-1 text-blue-600 hover:bg-blue-50 rounded"
                          title="Voir"
                        >
                          <Eye size={18} />
                        </button>
                        {invoice.status === 'draft' && (
                          <button
                            onClick={() => handleSendInvoice(invoice.id)}
                            className="p-1 text-green-600 hover:bg-green-50 rounded"
                            title="Envoyer"
                          >
                            <Send size={18} />
                          </button>
                        )}
                        {(invoice.status === 'sent' || invoice.status === 'overdue') && (
                          <button
                            onClick={() => handleMarkAsPaid(invoice.id, invoice.total_amount)}
                            className="p-1 text-emerald-600 hover:bg-emerald-50 rounded"
                            title="Marquer comme payée"
                          >
                            <CheckCircle size={18} />
                          </button>
                        )}
                        {invoice.status === 'draft' && (
                          <button
                            onClick={() => handleDelete(invoice.id)}
                            className="p-1 text-red-600 hover:bg-red-50 rounded"
                            title="Supprimer"
                          >
                            <Trash2 size={18} />
                          </button>
                        )}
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
            <FileText className="mx-auto text-gray-400 mb-3" size={48} />
            <p className="text-gray-600">Aucune facture trouvée</p>
          </div>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200">
              <h3 className="text-xl font-bold text-gray-900">Nouvelle Facture</h3>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Entreprise *
                  </label>
                  <select
                    required
                    value={formData.company_id}
                    onChange={(e) => setFormData({ ...formData, company_id: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Sélectionner une entreprise</option>
                    {companies.map(company => (
                      <option key={company.id} value={company.id}>{company.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Date d'émission *
                  </label>
                  <input
                    type="date"
                    required
                    value={formData.issue_date}
                    onChange={(e) => setFormData({ ...formData, issue_date: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Date d'échéance *
                  </label>
                  <input
                    type="date"
                    required
                    value={formData.due_date}
                    onChange={(e) => setFormData({ ...formData, due_date: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-4">
                  <h4 className="text-lg font-semibold text-gray-900">Lignes de facturation</h4>
                  <button
                    type="button"
                    onClick={addItem}
                    className="flex items-center gap-2 px-3 py-1 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                  >
                    <Plus size={16} />
                    Ajouter une ligne
                  </button>
                </div>

                <div className="space-y-4">
                  {formData.items.map((item, index) => (
                    <div key={index} className="grid grid-cols-12 gap-3 p-4 bg-gray-50 rounded-lg">
                      <div className="col-span-4">
                        <input
                          type="text"
                          placeholder="Description"
                          required
                          value={item.description}
                          onChange={(e) => updateItem(index, 'description', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                        />
                      </div>
                      <div className="col-span-2">
                        <select
                          value={item.item_type}
                          onChange={(e) => updateItem(index, 'item_type', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                        >
                          <option value="subscription">Abonnement</option>
                          <option value="setup_fee">Frais d'installation</option>
                          <option value="additional_service">Service additionnel</option>
                          <option value="storage">Stockage</option>
                          <option value="users">Utilisateurs</option>
                          <option value="other">Autre</option>
                        </select>
                      </div>
                      <div className="col-span-2">
                        <input
                          type="number"
                          placeholder="Qté"
                          required
                          min="0"
                          step="0.01"
                          value={item.quantity}
                          onChange={(e) => updateItem(index, 'quantity', parseFloat(e.target.value))}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                        />
                      </div>
                      <div className="col-span-3">
                        <input
                          type="number"
                          placeholder="Prix unitaire"
                          required
                          min="0"
                          step="0.01"
                          value={item.unit_price}
                          onChange={(e) => updateItem(index, 'unit_price', parseFloat(e.target.value))}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                        />
                      </div>
                      <div className="col-span-1 flex items-center justify-center">
                        {formData.items.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeItem(index)}
                            className="p-2 text-red-600 hover:bg-red-50 rounded"
                          >
                            <Trash2 size={16} />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-4 p-4 bg-blue-50 rounded-lg">
                  <div className="flex justify-between text-lg font-bold text-blue-900">
                    <span>Total:</span>
                    <span>
                      {formData.items.reduce((sum, item) => sum + (item.quantity * item.unit_price), 0).toLocaleString()} {BASE_CURRENCY}
                    </span>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Notes
                </label>
                <textarea
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  rows={3}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="Notes additionnelles..."
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Conditions de paiement
                </label>
                <textarea
                  value={formData.terms}
                  onChange={(e) => setFormData({ ...formData, terms: e.target.value })}
                  rows={2}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false);
                    resetForm();
                  }}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium"
                >
                  Créer la facture
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showViewModal && selectedInvoice && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200 flex items-center justify-between">
              <h3 className="text-xl font-bold text-gray-900">Détails de la facture</h3>
              <button
                onClick={() => setShowViewModal(false)}
                className="p-2 hover:bg-gray-100 rounded-lg"
              >
                <XCircle size={24} />
              </button>
            </div>

            <div className="p-6 space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-600">Numéro de facture</p>
                  <p className="font-semibold text-gray-900">{selectedInvoice.invoice_number}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Entreprise</p>
                  <p className="font-semibold text-gray-900">{selectedInvoice.company_name}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Date d'émission</p>
                  <p className="font-semibold text-gray-900">
                    {new Date(selectedInvoice.issue_date).toLocaleDateString('fr-FR')}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Date d'échéance</p>
                  <p className="font-semibold text-gray-900">
                    {new Date(selectedInvoice.due_date).toLocaleDateString('fr-FR')}
                  </p>
                </div>
              </div>

              <div>
                <h4 className="font-semibold text-gray-900 mb-3">Lignes de facturation</h4>
                <div className="border border-gray-200 rounded-lg overflow-hidden">
                  <table className="w-full">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-4 py-2 text-left text-xs font-bold text-gray-700">Description</th>
                        <th className="px-4 py-2 text-right text-xs font-bold text-gray-700">Qté</th>
                        <th className="px-4 py-2 text-right text-xs font-bold text-gray-700">Prix unit.</th>
                        <th className="px-4 py-2 text-right text-xs font-bold text-gray-700">Montant</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {invoiceItems.map((item) => (
                        <tr key={item.id}>
                          <td className="px-4 py-2 text-sm text-gray-900">{item.description}</td>
                          <td className="px-4 py-2 text-sm text-right text-gray-900">{item.quantity}</td>
                          <td className="px-4 py-2 text-sm text-right text-gray-900">
                            {item.unit_price.toLocaleString()} {BASE_CURRENCY}
                          </td>
                          <td className="px-4 py-2 text-sm text-right font-semibold text-gray-900">
                            {item.amount.toLocaleString()} {BASE_CURRENCY}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="border-t border-gray-200 pt-4">
                <div className="flex justify-end">
                  <div className="w-64 space-y-2">
                    <div className="flex justify-between text-lg font-bold text-gray-900">
                      <span>Total:</span>
                      <span>{selectedInvoice.total_amount.toLocaleString()} {BASE_CURRENCY}</span>
                    </div>
                    {selectedInvoice.paid_amount > 0 && (
                      <div className="flex justify-between text-sm text-green-600">
                        <span>Payé:</span>
                        <span>{selectedInvoice.paid_amount.toLocaleString()} {BASE_CURRENCY}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {selectedInvoice.notes && (
                <div>
                  <p className="text-sm font-semibold text-gray-700 mb-1">Notes</p>
                  <p className="text-sm text-gray-600">{selectedInvoice.notes}</p>
                </div>
              )}

              {selectedInvoice.terms && (
                <div>
                  <p className="text-sm font-semibold text-gray-700 mb-1">Conditions de paiement</p>
                  <p className="text-sm text-gray-600">{selectedInvoice.terms}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
