import { useState } from 'react';
import { Edit, Trash2, Eye, Calendar, DollarSign, AlertCircle, CheckCircle, Clock, FileText } from 'lucide-react';
import { useCompanyCurrency } from '../../hooks/useCompanyCurrency';

interface SupplierInvoiceListProps {
  invoices: any[];
  onEdit: (invoice: any) => void;
  onDelete: (invoiceId: string) => void;
}

export default function SupplierInvoiceList({ invoices, onEdit, onDelete }: SupplierInvoiceListProps) {
  const { currency } = useCompanyCurrency();
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const getStatusBadge = (status: string) => {
    const badges = {
      draft: { color: 'bg-gray-100 text-gray-700', icon: FileText, label: 'Brouillon' },
      received: { color: 'bg-orange-100 text-orange-700', icon: AlertCircle, label: 'Reçue' },
      validated: { color: 'bg-blue-100 text-blue-700', icon: CheckCircle, label: 'Validée' },
      paid: { color: 'bg-green-100 text-green-700', icon: CheckCircle, label: 'Payée' },
      partially_paid: { color: 'bg-yellow-100 text-yellow-700', icon: Clock, label: 'Partiellement payée' },
      cancelled: { color: 'bg-red-100 text-red-700', icon: AlertCircle, label: 'Annulée' }
    };

    const badge = badges[status as keyof typeof badges] || badges.draft;
    const Icon = badge.icon;

    return (
      <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${badge.color}`}>
        <Icon size={14} />
        {badge.label}
      </span>
    );
  };

  const getInvoiceStats = () => {
    const draft = invoices.filter(inv => inv.status === 'draft').length;
    const received = invoices.filter(inv => inv.status === 'received').length;
    const validated = invoices.filter(inv => inv.status === 'validated').length;
    const paid = invoices.filter(inv => inv.status === 'paid').length;
    const partiallyPaid = invoices.filter(inv => inv.status === 'partially_paid').length;
    const cancelled = invoices.filter(inv => inv.status === 'cancelled').length;

    const totalAmount = invoices
      .filter(inv => inv.status !== 'cancelled')
      .reduce((sum, inv) => sum + parseFloat(inv.total_amount || 0), 0);

    const paidAmount = invoices
      .filter(inv => inv.status === 'paid')
      .reduce((sum, inv) => sum + parseFloat(inv.amount_paid || 0), 0);

    const pendingAmount = invoices
      .filter(inv => inv.status === 'received' || inv.status === 'validated' || inv.status === 'partially_paid')
      .reduce((sum, inv) => sum + parseFloat(inv.amount_due || 0), 0);

    return { draft, received, validated, paid, partiallyPaid, cancelled, totalAmount, paidAmount, pendingAmount };
  };

  const stats = getInvoiceStats();

  const totalPages = Math.ceil(invoices.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentInvoices = invoices.slice(startIndex, endIndex);

  if (invoices.length === 0) {
    return (
      <div className="bg-white rounded-xl p-12 text-center border border-gray-200">
        <FileText size={48} className="mx-auto text-gray-400 mb-4" />
        <p className="text-gray-500 text-lg">Aucune facture fournisseur</p>
        <p className="text-gray-400 text-sm mt-2">Créez votre première facture fournisseur</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-xl p-6 border border-gray-200">
          <div className="flex items-start justify-between mb-3">
            <div>
              <p className="text-gray-600 text-sm font-semibold uppercase tracking-wide mb-1">Brouillons</p>
              <p className="text-3xl font-bold text-gray-700">{stats.draft}</p>
            </div>
            <div className="p-3 bg-gray-200 rounded-lg">
              <FileText size={24} className="text-gray-600" />
            </div>
          </div>
          <p className="text-gray-500 text-sm">En cours de rédaction</p>
        </div>

        <div className="bg-gradient-to-br from-orange-50 to-orange-100 rounded-xl p-6 border border-orange-200">
          <div className="flex items-start justify-between mb-3">
            <div>
              <p className="text-orange-600 text-sm font-semibold uppercase tracking-wide mb-1">Reçues</p>
              <p className="text-3xl font-bold text-orange-700">{stats.received}</p>
            </div>
            <div className="p-3 bg-orange-200 rounded-lg">
              <AlertCircle size={24} className="text-orange-600" />
            </div>
          </div>
          <p className="text-orange-500 text-sm">Factures reçues</p>
        </div>

        <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-6 border border-blue-200">
          <div className="flex items-start justify-between mb-3">
            <div>
              <p className="text-blue-600 text-sm font-semibold uppercase tracking-wide mb-1">Validées</p>
              <p className="text-3xl font-bold text-blue-700">{stats.validated}</p>
            </div>
            <div className="p-3 bg-blue-200 rounded-lg">
              <CheckCircle size={24} className="text-blue-600" />
            </div>
          </div>
          <p className="text-blue-700 text-sm font-semibold">
            {stats.pendingAmount.toLocaleString()} {currency}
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
            {stats.paidAmount.toLocaleString()} {currency}
          </p>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                  Facture
                </th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                  Fournisseur
                </th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                  Date
                </th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                  Montant
                </th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                  Statut
                </th>
                <th className="px-6 py-4 text-right text-xs font-bold text-gray-700 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {currentInvoices.map((invoice) => (
                <tr key={invoice.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4">
                    <div>
                      <p className="font-semibold text-dark">{invoice.invoice_number}</p>
                      <p className="text-sm text-gray-500">{invoice.title}</p>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div>
                      <p className="font-medium text-dark">
                        {invoice.supplier?.company_name || invoice.supplier?.name || 'Non spécifié'}
                      </p>
                      {invoice.supplier?.email && (
                        <p className="text-sm text-gray-500">{invoice.supplier.email}</p>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2 text-sm">
                      <Calendar size={16} className="text-gray-400" />
                      <span className="text-gray-700">
                        {new Date(invoice.invoice_date).toLocaleDateString('fr-FR')}
                      </span>
                    </div>
                    {invoice.due_date && (
                      <p className="text-xs text-gray-500 mt-1">
                        Échéance: {new Date(invoice.due_date).toLocaleDateString('fr-FR')}
                      </p>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <DollarSign size={16} className="text-gray-400" />
                        <span className="font-bold text-dark">
                          {parseFloat(invoice.total_amount).toLocaleString()} {invoice.currency}
                        </span>
                      </div>
                      {invoice.status === 'partially_paid' && (
                        <p className="text-xs text-yellow-600 mt-1">
                          Dû: {parseFloat(invoice.amount_due).toLocaleString()} {invoice.currency}
                        </p>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    {getStatusBadge(invoice.status)}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => onEdit(invoice)}
                        className="p-2 hover:bg-blue-50 text-blue-600 rounded-lg transition-colors"
                        title="Modifier"
                      >
                        <Edit size={18} />
                      </button>
                      <button
                        onClick={() => onDelete(invoice.id)}
                        className="p-2 hover:bg-red-50 text-red-600 rounded-lg transition-colors"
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

        {totalPages > 1 && (
          <div className="px-6 py-4 border-t border-gray-200 flex items-center justify-between">
            <p className="text-sm text-gray-600">
              Affichage de {startIndex + 1} à {Math.min(endIndex, invoices.length)} sur {invoices.length} factures
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-sm font-semibold"
              >
                Précédent
              </button>
              <button
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-sm font-semibold"
              >
                Suivant
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
