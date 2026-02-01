import { useState, useRef, useEffect } from 'react';
import { Receipt, Calendar, User, DollarSign, Edit2, Trash2, Eye, CheckCircle, XCircle, Clock, AlertCircle, ChevronLeft, ChevronRight, Wallet, Send, Mail, MessageSquare, Share2, Check, X, MoreVertical, Link2, Bell } from 'lucide-react';
import { formatCurrency } from '../../utils/formatCurrency';
import { useCompanyCurrency } from '../../hooks/useCompanyCurrency';
import { supabase } from '../../lib/supabase';

interface InvoiceListProps {
  invoices: any[];
  onEdit?: (invoice: any) => void;
  onDelete: (id: string) => void;
  onView?: (invoice: any) => void;
  onPayment?: (invoice: any) => void;
  onGeneratePaymentLink?: (invoice: any) => void;
  onValidate?: (invoice: any) => void;
  isSuperAdmin?: boolean;
  onForceDelete?: (id: string) => void;
}

const statusConfig = {
  draft: {
    label: 'Brouillon',
    color: 'bg-gray-100 text-gray-700',
    icon: Receipt
  },
  validated: {
    label: 'Validée',
    color: 'bg-teal-100 text-teal-700',
    icon: CheckCircle
  },
  sent: {
    label: 'Envoyée',
    color: 'bg-blue-100 text-blue-700',
    icon: Receipt
  },
  paid: {
    label: 'Payée',
    color: 'bg-green-100 text-green-700',
    icon: CheckCircle
  },
  partially_paid: {
    label: 'Partiellement payée',
    color: 'bg-yellow-100 text-yellow-700',
    icon: Clock
  },
  overdue: {
    label: 'En retard',
    color: 'bg-red-100 text-red-700',
    icon: AlertCircle
  },
  cancelled: {
    label: 'Annulée',
    color: 'bg-gray-100 text-gray-600',
    icon: XCircle
  }
};

export default function InvoiceList({ invoices, onEdit, onDelete, onView, onPayment, onGeneratePaymentLink, onValidate, isSuperAdmin, onForceDelete }: InvoiceListProps) {
  const { currency } = useCompanyCurrency();
  const [currentPage, setCurrentPage] = useState(1);
  const [showValidatePopup, setShowValidatePopup] = useState(false);
  const [showReminderPopup, setShowReminderPopup] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<any>(null);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [sendingReminder, setSendingReminder] = useState(false);
  const [reminderMessage, setReminderMessage] = useState({ type: '', text: '' });
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setOpenMenuId(null);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);
  const itemsPerPage = 10;

  const getInvoiceStats = () => {
    const unpaid = invoices.filter(inv =>
      (inv.status === 'draft' || inv.status === 'validated' || inv.status === 'sent' || inv.status === 'overdue') &&
      ((inv.amount_due !== undefined ? inv.amount_due : inv.balance_due) > 0 || inv.amount_paid === 0)
    ).length;
    const partiallyPaid = invoices.filter(inv => inv.status === 'partially_paid').length;
    const paid = invoices.filter(inv => inv.status === 'paid').length;
    const cancelled = invoices.filter(inv => inv.status === 'cancelled').length;

    const totalUnpaidAmount = invoices
      .filter(inv =>
        (inv.status === 'draft' || inv.status === 'validated' || inv.status === 'sent' || inv.status === 'overdue') &&
        ((inv.amount_due !== undefined ? inv.amount_due : inv.balance_due) > 0 || inv.amount_paid === 0)
      )
      .reduce((sum, inv) => sum + (parseFloat(inv.amount_due !== undefined ? inv.amount_due : inv.balance_due) || 0), 0);

    const totalPartiallyPaidAmount = invoices
      .filter(inv => inv.status === 'partially_paid')
      .reduce((sum, inv) => sum + (parseFloat(inv.amount_due !== undefined ? inv.amount_due : inv.balance_due) || 0), 0);

    const totalPaidAmount = invoices
      .filter(inv => inv.status === 'paid')
      .reduce((sum, inv) => sum + (parseFloat(inv.total_amount) || 0), 0);

    return { unpaid, partiallyPaid, paid, cancelled, totalUnpaidAmount, totalPartiallyPaidAmount, totalPaidAmount };
  };

  const stats = getInvoiceStats();

  const generateInvoiceURL = (invoice: any) => {
    return `${window.location.origin}/pay-invoice/${invoice.id}`;
  };

  const handleWhatsAppShare = (invoice: any) => {
    const invoiceUrl = generateInvoiceURL(invoice);
    const customerName = invoice.customer?.company_name || invoice.customer?.name || 'Client';
    const message = `Bonjour ${customerName},\n\nVoici la facture N° ${invoice.invoice_number} d'un montant de ${formatCurrency(invoice.total_amount, '{currency}')}.\n\nVous pouvez consulter la facture via ce lien: ${invoiceUrl}\n\nCordialement`;
    const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(message)}`;
    window.open(whatsappUrl, '_blank');
  };

  const handleSendReminder = async (reminderType: 'email' | 'sms' | 'both') => {
    if (!selectedInvoice) return;

    setSendingReminder(true);
    setReminderMessage({ type: '', text: '' });

    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', (await supabase.auth.getUser()).data.user?.id)
        .single();

      if (!profile?.company_id) {
        throw new Error('Entreprise non trouvée');
      }

      // Calculer le niveau de relance en fonction du nombre de relances déjà envoyées
      const { data: reminders } = await supabase
        .from('invoice_reminders')
        .select('reminder_level')
        .eq('invoice_id', selectedInvoice.id)
        .eq('status', 'sent')
        .order('reminder_level', { ascending: false })
        .limit(1);

      const reminderLevel = (reminders && reminders.length > 0) ? reminders[0].reminder_level + 1 : 1;

      if (reminderLevel > 3) {
        setReminderMessage({ type: 'error', text: 'Nombre maximum de relances atteint (3)' });
        setSendingReminder(false);
        return;
      }

      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/send-invoice-reminder`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${(await supabase.auth.getSession()).data.session?.access_token}`,
          },
          body: JSON.stringify({
            company_id: profile.company_id,
            invoice_id: selectedInvoice.id,
            reminder_level: reminderLevel,
            reminder_type: reminderType,
            is_manual: true,
          }),
        }
      );

      const result = await response.json();

      if (result.success) {
        setReminderMessage({
          type: 'success',
          text: `Relance ${reminderLevel} envoyée avec succès !`
        });
        setTimeout(() => {
          setShowReminderPopup(false);
          setReminderMessage({ type: '', text: '' });
        }, 2000);
      } else {
        throw new Error(result.error || 'Erreur lors de l\'envoi de la relance');
      }
    } catch (error) {
      setReminderMessage({
        type: 'error',
        text: error instanceof Error ? error.message : 'Erreur lors de l\'envoi',
      });
    } finally {
      setSendingReminder(false);
    }
  };


  if (invoices.length === 0) {
    return (
      <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-12 text-center">
        <Receipt size={64} className="mx-auto text-gray-300 mb-4" />
        <h3 className="text-xl font-bold text-gray-700 mb-2">Aucune facture</h3>
        <p className="text-gray-500">Les factures créées à partir des devis apparaîtront ici</p>
      </div>
    );
  }

  // Filter invoices by status
  const filteredInvoices = statusFilter === 'all'
    ? invoices
    : invoices.filter(inv => inv.status === statusFilter);

  const totalPages = Math.ceil(filteredInvoices.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentInvoices = filteredInvoices.slice(startIndex, endIndex);

  return (
    <div className="space-y-6">
      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-red-50 to-red-100 rounded-xl p-6 border border-red-200">
          <div className="flex items-start justify-between mb-3">
            <div>
              <p className="text-red-600 text-sm font-semibold uppercase tracking-wide mb-1">Impayées</p>
              <p className="text-3xl font-bold text-red-700">{stats.unpaid}</p>
            </div>
            <div className="p-3 bg-red-200 rounded-lg">
              <AlertCircle size={24} className="text-red-600" />
            </div>
          </div>
          <p className="text-red-700 text-sm font-semibold">
            {stats.totalUnpaidAmount.toLocaleString()} {currency}
          </p>
        </div>

        <div className="bg-gradient-to-br from-yellow-50 to-yellow-100 rounded-xl p-6 border border-yellow-200">
          <div className="flex items-start justify-between mb-3">
            <div>
              <p className="text-yellow-600 text-sm font-semibold uppercase tracking-wide mb-1">Commencées</p>
              <p className="text-3xl font-bold text-yellow-700">{stats.partiallyPaid}</p>
            </div>
            <div className="p-3 bg-yellow-200 rounded-lg">
              <Clock size={24} className="text-yellow-600" />
            </div>
          </div>
          <p className="text-yellow-700 text-sm font-semibold">
            {stats.totalPartiallyPaidAmount.toLocaleString()} {currency}
          </p>
        </div>

        <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-xl p-6 border border-green-200">
          <div className="flex items-start justify-between mb-3">
            <div>
              <p className="text-green-600 text-sm font-semibold uppercase tracking-wide mb-1">Payées</p>
              <p className="text-3xl font-bold text-green-700">{stats.paid}</p>
            </div>
            <div className="p-3 bg-green-200 rounded-lg">
              <CheckCircle size={24} className="text-green-600" />
            </div>
          </div>
          <p className="text-green-700 text-sm font-semibold">
            {stats.totalPaidAmount.toLocaleString()} {currency}
          </p>
        </div>

        <div className="bg-gradient-to-br from-orange-50 to-orange-100 rounded-xl p-6 border border-orange-200">
          <div className="flex items-start justify-between mb-3">
            <div>
              <p className="text-orange-600 text-sm font-semibold uppercase tracking-wide mb-1">Abandonnées</p>
              <p className="text-3xl font-bold text-orange-700">{stats.cancelled}</p>
            </div>
            <div className="p-3 bg-orange-200 rounded-lg">
              <XCircle size={24} className="text-orange-600" />
            </div>
          </div>
          <p className="text-orange-500 text-sm">Factures annulées</p>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-lg border border-gray-200 overflow-visible">
        {/* Status Filter and Currency Note */}
        <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
          <p className="text-sm text-gray-500 italic">
            Montants exprimés en <span className="font-semibold text-gray-700">{currency}</span>
          </p>
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-gray-700">Filtrer par statut :</label>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setCurrentPage(1); // Reset to first page when filtering
              }}
              className="pl-3 pr-8 py-2 border-2 border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all appearance-none bg-white cursor-pointer text-sm font-medium"
            >
              <option value="all">Tous les statuts</option>
              <option value="draft">Brouillon</option>
              <option value="validated">Validée</option>
              <option value="sent">Envoyée</option>
              <option value="paid">Payée</option>
              <option value="partially_paid">Partiellement payée</option>
              <option value="overdue">En retard</option>
              <option value="cancelled">Annulée</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto overflow-y-visible">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-2 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">N° Facture</th>
                <th className="px-6 py-2 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Client</th>
                <th className="px-6 py-2 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Date d'émission</th>
                <th className="px-6 py-2 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Échéance</th>
                <th className="px-6 py-2 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">Montant TTC</th>
                <th className="px-6 py-2 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">Montant dû</th>
                <th className="px-6 py-2 text-center text-xs font-semibold text-gray-600 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {currentInvoices.map((invoice) => {
                const status = statusConfig[invoice.status as keyof typeof statusConfig] || statusConfig.draft;
                const StatusIcon = status.icon;
                const isOverdue = invoice.due_date && new Date(invoice.due_date) < new Date() && invoice.status !== 'paid' && invoice.status !== 'cancelled';

                return (
                  <tr key={invoice.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-2.5">
                      <div>
                        <p className="text-sm font-semibold text-gray-900">{invoice.invoice_number}</p>
                        <p className="text-xs text-gray-500 truncate max-w-xs">{invoice.title}</p>
                        {invoice.quote && (
                          <p className="text-xs text-gray-400">Devis: {invoice.quote.quote_number}</p>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-2.5">
                      <div className="flex items-center gap-2">
                        <User size={16} className="text-gray-400" />
                        <span className="text-sm text-gray-900">
                          {invoice.customer?.company_name || invoice.customer?.name || 'N/A'}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-2.5">
                      <div className="flex items-center gap-2">
                        <Calendar size={16} className="text-gray-400" />
                        <span className="text-sm text-gray-900">
                          {new Date(invoice.issue_date).toLocaleDateString('fr-FR')}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-2.5">
                      <div className="flex items-center gap-2">
                        <Clock size={16} className="text-gray-400" />
                        <span className="text-sm text-gray-900">
                          {invoice.due_date ? new Date(invoice.due_date).toLocaleDateString('fr-FR') : 'N/A'}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-2.5 text-right">
                      <p className="text-sm font-medium text-primary">
                        {parseFloat(invoice.total_amount).toLocaleString('fr-FR', { minimumFractionDigits: 0 })}
                      </p>
                    </td>
                    <td className="px-6 py-2.5 text-right">
                      <p className="text-sm font-medium text-red-600">
                        {parseFloat(invoice.amount_due).toLocaleString('fr-FR', { minimumFractionDigits: 0 })}
                      </p>
                    </td>
                    <td className="px-6 py-2.5">
                      <div className="flex justify-center relative" ref={openMenuId === invoice.id ? menuRef : null}>
                        <button
                          onClick={() => setOpenMenuId(openMenuId === invoice.id ? null : invoice.id)}
                          className="p-2 hover:bg-gray-100 rounded-lg transition-colors group"
                          title="Actions"
                        >
                          <MoreVertical size={18} className="text-gray-600 group-hover:text-gray-900" />
                        </button>

                        {openMenuId === invoice.id && (
                          <div className="absolute right-0 bottom-full mb-2 bg-white rounded-lg shadow-xl border border-gray-200 z-50">
                            <div className="flex items-center gap-1 p-2">
                              {onView && (
                                <button
                                  onClick={() => {
                                    onView(invoice);
                                    setOpenMenuId(null);
                                  }}
                                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors group"
                                  title="Voir"
                                >
                                  <Eye size={18} className="text-gray-600 group-hover:text-gray-900" />
                                </button>
                              )}
                              {onEdit && (
                                <button
                                  onClick={() => {
                                    onEdit(invoice);
                                    setOpenMenuId(null);
                                  }}
                                  className="p-2 hover:bg-blue-50 rounded-lg transition-colors group"
                                  title="Modifier"
                                >
                                  <Edit2 size={18} className="text-gray-600 group-hover:text-blue-600" />
                                </button>
                              )}
                              {onValidate && invoice.status === 'draft' && (
                                <button
                                  onClick={() => {
                                    onValidate(invoice);
                                    setOpenMenuId(null);
                                  }}
                                  className="p-2 hover:bg-green-50 rounded-lg transition-colors group"
                                  title="Valider"
                                >
                                  <CheckCircle size={18} className="text-gray-600 group-hover:text-green-600" />
                                </button>
                              )}
                              {onValidate && (invoice.status === 'draft' || invoice.status === 'validated') && (
                                <button
                                  onClick={() => {
                                    setSelectedInvoice(invoice);
                                    setShowValidatePopup(true);
                                    setOpenMenuId(null);
                                  }}
                                  className="p-2 hover:bg-green-50 rounded-lg transition-colors group"
                                  title={invoice.status === 'validated' ? 'Envoyer' : 'Valider et envoyer'}
                                >
                                  <Send size={18} className="text-gray-600 group-hover:text-green-600" />
                                </button>
                              )}
                              {onPayment && invoice.status !== 'paid' && invoice.status !== 'cancelled' && (
                                <button
                                  onClick={() => {
                                    onPayment(invoice);
                                    setOpenMenuId(null);
                                  }}
                                  className="p-2 hover:bg-purple-50 rounded-lg transition-colors group"
                                  title="Saisir un règlement"
                                >
                                  <Wallet size={18} className="text-gray-600 group-hover:text-purple-600" />
                                </button>
                              )}
                              {onGeneratePaymentLink && invoice.status !== 'paid' && invoice.status !== 'cancelled' && (
                                <button
                                  onClick={() => {
                                    onGeneratePaymentLink(invoice);
                                    setOpenMenuId(null);
                                  }}
                                  className="p-2 hover:bg-blue-50 rounded-lg transition-colors group"
                                  title="Générer un lien de paiement"
                                >
                                  <Link2 size={18} className="text-gray-600 group-hover:text-blue-600" />
                                </button>
                              )}
                              {invoice.status !== 'paid' && invoice.status !== 'cancelled' && invoice.status !== 'draft' && invoice.status !== 'validated' && (
                                <button
                                  onClick={() => {
                                    setSelectedInvoice(invoice);
                                    setShowReminderPopup(true);
                                    setOpenMenuId(null);
                                  }}
                                  className="p-2 hover:bg-orange-50 rounded-lg transition-colors group"
                                  title="Envoyer une relance"
                                >
                                  <Bell size={18} className="text-gray-600 group-hover:text-orange-600" />
                                </button>
                              )}
                              <div className="w-px h-6 bg-gray-200"></div>
                              <button
                                onClick={() => {
                                  if (confirm('Êtes-vous sûr de vouloir supprimer cette facture ?')) {
                                    onDelete(invoice.id);
                                    setOpenMenuId(null);
                                  }
                                }}
                                className="p-2 hover:bg-red-50 rounded-lg transition-colors group"
                                title="Supprimer"
                              >
                                <Trash2 size={18} className="text-gray-600 group-hover:text-red-600" />
                              </button>
                              {isSuperAdmin && onForceDelete && (
                                <>
                                  <div className="w-px h-6 bg-gray-200"></div>
                                  <button
                                    onClick={() => {
                                      onForceDelete(invoice.id);
                                      setOpenMenuId(null);
                                    }}
                                    className="p-2 hover:bg-orange-50 rounded-lg transition-colors group relative"
                                    title="Suppression forcée (Super Admin) - Supprime la facture et tous ses paiements"
                                  >
                                    <Trash2 size={18} className="text-orange-600 group-hover:text-orange-700 font-bold" />
                                    <span className="absolute -top-1 -right-1 w-3 h-3 bg-orange-600 rounded-full"></span>
                                  </button>
                                </>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between bg-white rounded-xl shadow-lg border border-gray-200 px-6 py-3">
          <div className="text-sm text-gray-600">
            Affichage de <span className="font-semibold">{startIndex + 1}</span> à <span className="font-semibold">{Math.min(endIndex, invoices.length)}</span> sur <span className="font-semibold">{invoices.length}</span> facture(s)
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
              disabled={currentPage === 1}
              className="p-2 rounded-lg border border-gray-300 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronLeft size={20} className="text-gray-600" />
            </button>
            <div className="flex gap-1">
              {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                <button
                  key={page}
                  onClick={() => setCurrentPage(page)}
                  className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
                    page === currentPage
                      ? 'bg-primary text-white'
                      : 'border border-gray-300 text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  {page}
                </button>
              ))}
            </div>
            <button
              onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
              disabled={currentPage === totalPages}
              className="p-2 rounded-lg border border-gray-300 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronRight size={20} className="text-gray-600" />
            </button>
          </div>
        </div>
      )}

      {showValidatePopup && selectedInvoice && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full">
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <h3 className="text-xl font-bold text-gray-900">
                {selectedInvoice.status === 'validated' ? 'Envoyer la facture' : 'Valider la facture'}
              </h3>
              <button
                onClick={() => {
                  setShowValidatePopup(false);
                  setSelectedInvoice(null);
                }}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X size={24} />
              </button>
            </div>

            <div className="p-6 space-y-3">
              <p className="text-sm text-gray-600 mb-4">
                Facture N° {selectedInvoice.invoice_number}
              </p>

              <button
                onClick={async () => {
                  try {
                    const { error } = await supabase
                      .from('invoices')
                      .update({ status: 'sent' })
                      .eq('id', selectedInvoice.id);
                    if (error) throw error;
                    alert('Fonctionnalité d\'envoi par email à implémenter');
                    window.location.reload();
                  } catch (error) {
                    alert('Erreur lors de la mise à jour du statut');
                  }
                  setShowValidatePopup(false);
                  setSelectedInvoice(null);
                }}
                className="w-full flex items-center gap-3 p-4 rounded-xl border-2 border-gray-200 hover:border-blue-500 hover:bg-blue-50 transition-all group"
              >
                <Mail size={20} className="text-gray-400 group-hover:text-blue-600" />
                <span className="font-medium text-gray-700 group-hover:text-blue-600">
                  {selectedInvoice.status === 'validated' ? 'Envoyer par Email' : 'Valider et Envoyer par Email'}
                </span>
              </button>

              <button
                onClick={async () => {
                  try {
                    const { error } = await supabase
                      .from('invoices')
                      .update({ status: 'sent' })
                      .eq('id', selectedInvoice.id);
                    if (error) throw error;
                    alert('Fonctionnalité d\'envoi par SMS à implémenter');
                    window.location.reload();
                  } catch (error) {
                    alert('Erreur lors de la mise à jour du statut');
                  }
                  setShowValidatePopup(false);
                  setSelectedInvoice(null);
                }}
                className="w-full flex items-center gap-3 p-4 rounded-xl border-2 border-gray-200 hover:border-green-500 hover:bg-green-50 transition-all group"
              >
                <MessageSquare size={20} className="text-gray-400 group-hover:text-green-600" />
                <span className="font-medium text-gray-700 group-hover:text-green-600">
                  {selectedInvoice.status === 'validated' ? 'Envoyer par SMS' : 'Valider et Envoyer par SMS'}
                </span>
              </button>

              <button
                onClick={async () => {
                  try {
                    const { error } = await supabase
                      .from('invoices')
                      .update({ status: 'sent' })
                      .eq('id', selectedInvoice.id);
                    if (error) throw error;
                    handleWhatsAppShare(selectedInvoice);
                    window.location.reload();
                  } catch (error) {
                    alert('Erreur lors de la mise à jour du statut');
                  }
                  setShowValidatePopup(false);
                  setSelectedInvoice(null);
                }}
                className="w-full flex items-center gap-3 p-4 rounded-xl border-2 border-gray-200 hover:border-emerald-500 hover:bg-emerald-50 transition-all group"
              >
                <Share2 size={20} className="text-gray-400 group-hover:text-emerald-600" />
                <span className="font-medium text-gray-700 group-hover:text-emerald-600">
                  {selectedInvoice.status === 'validated' ? 'Partager via WhatsApp' : 'Valider et Partager via WhatsApp'}
                </span>
              </button>

              {selectedInvoice.status === 'draft' && (
                <div>
                  <button
                    onClick={() => {
                      onValidate && onValidate(selectedInvoice);
                      setShowValidatePopup(false);
                      setSelectedInvoice(null);
                    }}
                    className="w-full flex items-center justify-center gap-3 p-4 rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-semibold shadow-lg hover:shadow-xl transition-all"
                  >
                    <Check size={20} />
                    <span>Valider simplement</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal de relance */}
      {showReminderPopup && selectedInvoice && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full">
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-orange-100 rounded-lg">
                  <Bell size={24} className="text-orange-600" />
                </div>
                <h3 className="text-xl font-bold text-gray-900">Envoyer une relance</h3>
              </div>
              <button
                onClick={() => {
                  setShowReminderPopup(false);
                  setSelectedInvoice(null);
                  setReminderMessage({ type: '', text: '' });
                }}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X size={24} />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <p className="text-sm text-gray-600">
                Facture N° {selectedInvoice.invoice_number}
              </p>

              {reminderMessage.text && (
                <div
                  className={`p-3 rounded-lg ${
                    reminderMessage.type === 'success'
                      ? 'bg-green-50 text-green-800 border border-green-200'
                      : 'bg-red-50 text-red-800 border border-red-200'
                  }`}
                >
                  {reminderMessage.text}
                </div>
              )}

              <div className="space-y-3">
                <button
                  onClick={() => handleSendReminder('email')}
                  disabled={sendingReminder}
                  className="w-full flex items-center gap-3 p-4 rounded-xl border-2 border-gray-200 hover:border-blue-500 hover:bg-blue-50 transition-all group disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Mail size={20} className="text-gray-400 group-hover:text-blue-600" />
                  <span className="font-medium text-gray-700 group-hover:text-blue-600">
                    Envoyer par Email
                  </span>
                </button>

                <button
                  onClick={() => handleSendReminder('sms')}
                  disabled={sendingReminder}
                  className="w-full flex items-center gap-3 p-4 rounded-xl border-2 border-gray-200 hover:border-green-500 hover:bg-green-50 transition-all group disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <MessageSquare size={20} className="text-gray-400 group-hover:text-green-600" />
                  <span className="font-medium text-gray-700 group-hover:text-green-600">
                    Envoyer par SMS
                  </span>
                </button>

                <button
                  onClick={() => handleSendReminder('both')}
                  disabled={sendingReminder}
                  className="w-full flex items-center justify-center gap-3 p-4 rounded-xl bg-gradient-to-r from-orange-600 to-orange-700 hover:from-orange-700 hover:to-orange-800 text-white font-semibold shadow-lg hover:shadow-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {sendingReminder ? (
                    <>
                      <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></div>
                      <span>Envoi en cours...</span>
                    </>
                  ) : (
                    <>
                      <Bell size={20} />
                      <span>Envoyer par Email et SMS</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
