import { useState } from 'react';
import { FileText, Calendar, User, DollarSign, Edit2, Trash2, Eye, CheckCircle, XCircle, Clock, Send, Receipt, ChevronLeft, ChevronRight, CheckCheck } from 'lucide-react';
import { formatCurrency } from '../../utils/formatCurrency';

interface QuoteListProps {
  quotes: any[];
  onEdit: (quote: any) => void;
  onDelete: (id: string) => void;
  onView?: (quote: any) => void;
  onConvertToInvoice?: (quote: any) => void;
  onToggleStatus?: (quote: any) => void;
}

const statusConfig = {
  draft: {
    label: 'Brouillon',
    color: 'bg-gray-100 text-gray-700',
    icon: FileText
  },
  sent: {
    label: 'Envoyé',
    color: 'bg-blue-100 text-blue-700',
    icon: Send
  },
  signed: {
    label: 'Signé',
    color: 'bg-green-100 text-green-700',
    icon: CheckCircle
  },
  rejected: {
    label: 'Refusé',
    color: 'bg-red-100 text-red-700',
    icon: XCircle
  },
  invoiced: {
    label: 'Facturé',
    color: 'bg-purple-100 text-purple-700',
    icon: DollarSign
  },
  closed: {
    label: 'Fermé',
    color: 'bg-gray-100 text-gray-600',
    icon: XCircle
  }
};

export default function QuoteList({ quotes, onEdit, onDelete, onView, onConvertToInvoice, onToggleStatus }: QuoteListProps) {
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  if (quotes.length === 0) {
    return (
      <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-12 text-center">
        <FileText size={64} className="mx-auto text-gray-300 mb-4" />
        <h3 className="text-xl font-bold text-gray-700 mb-2">Aucun devis</h3>
        <p className="text-gray-500">Commencez par créer votre premier devis</p>
      </div>
    );
  }

  const totalPages = Math.ceil(quotes.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentQuotes = quotes.slice(startIndex, endIndex);

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl shadow-lg border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">N° Devis</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Client</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Date</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Validité</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Statut</th>
                <th className="px-6 py-4 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">Montant TTC</th>
                <th className="px-6 py-4 text-center text-xs font-semibold text-gray-600 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {currentQuotes.map((quote) => {
                const status = statusConfig[quote.status as keyof typeof statusConfig] || statusConfig.draft;
                const StatusIcon = status.icon;
                const isExpired = quote.valid_until && new Date(quote.valid_until) < new Date() && quote.status !== 'signed' && quote.status !== 'invoiced';

                return (
                  <tr key={quote.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4">
                      <div>
                        <p className="text-sm font-semibold text-gray-900">{quote.quote_number}</p>
                        <p className="text-xs text-gray-500 truncate max-w-xs">{quote.title}</p>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <User size={16} className="text-gray-400" />
                        <span className="text-sm text-gray-900">
                          {quote.customer?.company_name || quote.customer?.name || 'N/A'}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <Calendar size={16} className="text-gray-400" />
                        <span className="text-sm text-gray-900">
                          {new Date(quote.issue_date).toLocaleDateString('fr-FR')}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <Clock size={16} className="text-gray-400" />
                        <span className="text-sm text-gray-900">
                          {quote.valid_until ? new Date(quote.valid_until).toLocaleDateString('fr-FR') : 'N/A'}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col gap-1">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold w-fit ${status.color}`}>
                          <StatusIcon size={12} />
                          {status.label}
                        </span>
                        {isExpired && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-orange-100 text-orange-700 rounded-full text-xs font-semibold w-fit">
                            <Clock size={12} />
                            Expiré
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <p className="text-sm font-bold text-primary">
                        {formatCurrency(quote.total_amount, quote.currency)}
                      </p>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex justify-center gap-1">
                        {onView && (
                          <button
                            onClick={() => onView(quote)}
                            className="p-2 hover:bg-gray-100 rounded-lg transition-colors group"
                            title="Voir"
                          >
                            <Eye size={18} className="text-gray-400 group-hover:text-gray-600" />
                          </button>
                        )}
                        {onToggleStatus && (quote.status === 'draft' || quote.status === 'signed') && (
                          <button
                            onClick={() => onToggleStatus(quote)}
                            className={`p-2 rounded-lg transition-colors group ${
                              quote.status === 'draft'
                                ? 'hover:bg-green-50'
                                : 'hover:bg-gray-50'
                            }`}
                            title={quote.status === 'draft' ? 'Marquer comme signé' : 'Marquer comme brouillon'}
                          >
                            <CheckCheck
                              size={18}
                              className={`${
                                quote.status === 'draft'
                                  ? 'text-gray-400 group-hover:text-green-600'
                                  : 'text-green-600 group-hover:text-gray-400'
                              }`}
                            />
                          </button>
                        )}
                        {onConvertToInvoice && quote.status !== 'invoiced' && quote.status !== 'rejected' && quote.status !== 'closed' && (
                          <button
                            onClick={() => onConvertToInvoice(quote)}
                            className="p-2 hover:bg-green-50 rounded-lg transition-colors group"
                            title="Transformer en facture"
                          >
                            <Receipt size={18} className="text-gray-400 group-hover:text-green-600" />
                          </button>
                        )}
                        <button
                          onClick={() => onEdit(quote)}
                          className="p-2 hover:bg-blue-50 rounded-lg transition-colors group"
                          title="Modifier"
                        >
                          <Edit2 size={18} className="text-gray-400 group-hover:text-blue-600" />
                        </button>
                        <button
                          onClick={() => {
                            if (confirm('Êtes-vous sûr de vouloir supprimer ce devis ?')) {
                              onDelete(quote.id);
                            }
                          }}
                          className="p-2 hover:bg-red-50 rounded-lg transition-colors group"
                          title="Supprimer"
                        >
                          <Trash2 size={18} className="text-gray-400 group-hover:text-red-600" />
                        </button>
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
        <div className="flex items-center justify-between bg-white rounded-xl shadow-lg border border-gray-200 px-6 py-4">
          <div className="text-sm text-gray-600">
            Affichage de <span className="font-semibold">{startIndex + 1}</span> à <span className="font-semibold">{Math.min(endIndex, quotes.length)}</span> sur <span className="font-semibold">{quotes.length}</span> devis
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
    </div>
  );
}
