import { useState, useRef, useEffect, Fragment } from 'react';
import { ShoppingCart, Calendar, User, DollarSign, Edit2, Trash2, Package, Truck, CheckCircle, XCircle, Clock, Eye, FileText, Download, MoreVertical, ChevronUp } from 'lucide-react';

interface OrderListProps {
  orders: any[];
  onEdit: (order: any) => void;
  onDelete: (id: string) => void;
  onStatusChange: (orderId: string, newStatus: string) => void;
}

const statusConfig: Record<string, { label: string; color: string; bgColor: string; icon: any }> = {
  draft: { label: 'Brouillon', color: 'text-gray-700', bgColor: 'bg-gray-100', icon: Package },
  pending: { label: 'En attente', color: 'text-yellow-700', bgColor: 'bg-yellow-100', icon: Clock },
  confirmed: { label: 'Confirmée', color: 'text-blue-700', bgColor: 'bg-blue-100', icon: CheckCircle },
  processing: { label: 'En traitement', color: 'text-purple-700', bgColor: 'bg-purple-100', icon: Package },
  shipped: { label: 'Expédiée', color: 'text-indigo-700', bgColor: 'bg-indigo-100', icon: Truck },
  delivered: { label: 'Livrée', color: 'text-green-700', bgColor: 'bg-green-100', icon: CheckCircle },
  cancelled: { label: 'Annulée', color: 'text-red-700', bgColor: 'bg-red-100', icon: XCircle },
  archived: { label: 'Archivée', color: 'text-gray-600', bgColor: 'bg-gray-100', icon: Package }
};

const paymentStatusConfig: Record<string, { label: string; color: string }> = {
  unpaid: { label: 'Non payé', color: 'bg-red-50 text-red-700 border-red-200' },
  partial: { label: 'Partiellement payé', color: 'bg-orange-50 text-orange-700 border-orange-200' },
  paid: { label: 'Payé', color: 'bg-green-50 text-green-700 border-green-200' }
};

export default function OrderList({ orders, onEdit, onDelete, onStatusChange }: OrderListProps) {
  const [expandedRow, setExpandedRow] = useState<string | null>(null);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [menuPosition, setMenuPosition] = useState<{ top: number; left: number } | null>(null);
  const [openStatusMenuId, setOpenStatusMenuId] = useState<string | null>(null);
  const [statusMenuPosition, setStatusMenuPosition] = useState<{ top: number; left: number } | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const statusMenuRef = useRef<HTMLDivElement>(null);
  const buttonRefs = useRef<{ [key: string]: HTMLButtonElement | null }>({});
  const statusButtonRefs = useRef<{ [key: string]: HTMLSpanElement | null }>({});

  // Calculer la position du menu
  const handleMenuOpen = (orderId: string) => {
    const button = buttonRefs.current[orderId];
    if (button) {
      const rect = button.getBoundingClientRect();
      setMenuPosition({
        top: rect.bottom + window.scrollY + 4,
        left: rect.left + window.scrollX - 140
      });
      setOpenMenuId(orderId);
    }
  };

  // Calculer la position du menu statut
  const handleStatusMenuOpen = (orderId: string) => {
    const button = statusButtonRefs.current[orderId];
    if (button) {
      const rect = button.getBoundingClientRect();
      const menuHeight = 280; // Hauteur approximative du menu (8 statuts + titre)

      // Afficher en haut au-dessus du bouton
      const top = rect.top + window.scrollY - menuHeight - 4;

      setStatusMenuPosition({
        top,
        left: rect.left + window.scrollX
      });
      setOpenStatusMenuId(orderId);
    }
  };

  // Fermer les menus quand on clique à l'extérieur
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      // Gérer le menu principal
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        const clickedButton = Object.values(buttonRefs.current).some(
          (button) => button && button.contains(event.target as Node)
        );
        if (!clickedButton) {
          setOpenMenuId(null);
          setMenuPosition(null);
        }
      }

      // Gérer le menu de statut
      if (statusMenuRef.current && !statusMenuRef.current.contains(event.target as Node)) {
        const clickedStatusButton = Object.values(statusButtonRefs.current).some(
          (button) => button && button.contains(event.target as Node)
        );
        if (!clickedStatusButton) {
          setOpenStatusMenuId(null);
          setStatusMenuPosition(null);
        }
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  if (orders.length === 0) {
    return (
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-16 text-center">
        <div className="max-w-md mx-auto">
          <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-6">
            <ShoppingCart size={40} className="text-gray-300" />
          </div>
          <h3 className="text-2xl font-semibold text-gray-800 mb-2" style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}>
            Aucune commande
          </h3>
          <p className="text-gray-500" style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}>
            Commencez par créer votre première commande client
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100">
      <div className="overflow-x-auto">
        <table className="w-full" style={{ fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif' }}>
          <thead>
            <tr className="bg-gradient-to-r from-gray-50 to-gray-100 border-b border-gray-200">
              <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                N° Commande
              </th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                Client / Fournisseur
              </th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                Date
              </th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                Statut
              </th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                Paiement
              </th>
              <th className="px-6 py-4 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider">
                Montant TTC
              </th>
              <th className="px-6 py-4 text-center text-xs font-semibold text-gray-700 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {orders.map((order) => {
              const status = statusConfig[order.status] || statusConfig.draft;
              const paymentStatus = paymentStatusConfig[order.payment_status] || paymentStatusConfig.unpaid;
              const StatusIcon = status.icon;
              const isExpanded = expandedRow === order.id;

              return (
                <Fragment key={order.id}>
                  <tr className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center flex-shrink-0">
                          <ShoppingCart className="text-blue-600" size={20} />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold text-gray-900">
                              {order.order_number}
                            </span>
                            {order.purchase_order_file && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-blue-100 text-blue-700 rounded-full text-xs font-medium" title="Bon de commande attaché">
                                <FileText size={12} />
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-gray-500">
                            {order.order_type === 'internal' ? 'Commande Client' : 'Bon de Commande'}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <User size={16} className="text-gray-400 flex-shrink-0" />
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-gray-900 truncate">
                            {order.customer?.company_name || order.customer?.name || order.supplier?.company_name || order.supplier?.name || 'N/A'}
                          </div>
                          {order.title && (
                            <div className="text-xs text-gray-500 truncate">
                              {order.title}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2 text-sm text-gray-700">
                        <Calendar size={16} className="text-gray-400" />
                        {new Date(order.order_date).toLocaleDateString('fr-FR')}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span
                        ref={(el) => (statusButtonRefs.current[order.id] = el)}
                        onClick={() => handleStatusMenuOpen(order.id)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border ${status.bgColor} ${status.color} border-transparent cursor-pointer hover:shadow-md hover:scale-105 transition-all`}
                        title="Cliquez pour changer le statut"
                      >
                        <StatusIcon size={14} />
                        <span>{status.label}</span>
                        <ChevronUp size={12} className="opacity-60" />
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border ${paymentStatus.color}`}>
                        <DollarSign size={12} />
                        {paymentStatus.label}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="text-base font-bold text-gray-900">
                        {parseFloat(order.total_amount).toLocaleString()} {order.currency}
                      </div>
                      <div className="text-xs text-gray-500">
                        HT: {parseFloat(order.subtotal).toLocaleString()} {order.currency}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-center">
                        <button
                          ref={(el) => (buttonRefs.current[order.id] = el)}
                          onClick={() => handleMenuOpen(order.id)}
                          className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                          title="Actions"
                        >
                          <MoreVertical size={20} className="text-gray-600" />
                        </button>
                      </div>
                    </td>
                  </tr>
                  {isExpanded && (
                    <tr className="bg-gray-50">
                      <td colSpan={7} className="px-6 py-4">
                        <div className="space-y-4">
                          {order.description && (
                            <div>
                              <h4 className="text-xs font-semibold text-gray-700 mb-1 uppercase tracking-wider">Description</h4>
                              <p className="text-sm text-gray-600">{order.description}</p>
                            </div>
                          )}

                          {order.purchase_order_file && (
                            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                  <FileText size={18} className="text-blue-600" />
                                  <div>
                                    <h4 className="text-xs font-semibold text-blue-700 uppercase tracking-wider">Bon de commande client</h4>
                                    <p className="text-sm text-blue-600 mt-0.5">{order.purchase_order_filename}</p>
                                  </div>
                                </div>
                                <a
                                  href={order.purchase_order_file}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="flex items-center gap-1 px-3 py-1.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm"
                                >
                                  <Download size={16} />
                                  <span>Télécharger</span>
                                </a>
                              </div>
                            </div>
                          )}

                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            {order.expected_delivery_date && (
                              <div className="bg-white rounded-lg p-3 border border-gray-200">
                                <div className="flex items-center gap-2 mb-1">
                                  <Truck size={16} className="text-gray-400" />
                                  <span className="text-xs font-semibold text-gray-700 uppercase tracking-wider">Livraison prévue</span>
                                </div>
                                <div className="text-sm font-medium text-gray-900">
                                  {new Date(order.expected_delivery_date).toLocaleDateString('fr-FR')}
                                </div>
                              </div>
                            )}

                            {order.tracking_number && (
                              <div className="bg-white rounded-lg p-3 border border-gray-200">
                                <div className="flex items-center gap-2 mb-1">
                                  <Package size={16} className="text-gray-400" />
                                  <span className="text-xs font-semibold text-gray-700 uppercase tracking-wider">Numéro de suivi</span>
                                </div>
                                <div className="text-sm font-medium text-blue-600">
                                  {order.tracking_number}
                                </div>
                              </div>
                            )}

                            {parseFloat(order.shipping_cost) > 0 && (
                              <div className="bg-white rounded-lg p-3 border border-gray-200">
                                <div className="flex items-center gap-2 mb-1">
                                  <Truck size={16} className="text-gray-400" />
                                  <span className="text-xs font-semibold text-gray-700 uppercase tracking-wider">Frais de livraison</span>
                                </div>
                                <div className="text-sm font-medium text-gray-900">
                                  {parseFloat(order.shipping_cost).toLocaleString()} {order.currency}
                                </div>
                              </div>
                            )}

                            <div className="bg-white rounded-lg p-3 border border-gray-200">
                              <div className="flex items-center gap-2 mb-1">
                                <DollarSign size={16} className="text-gray-400" />
                                <span className="text-xs font-semibold text-gray-700 uppercase tracking-wider">TVA</span>
                              </div>
                              <div className="text-sm font-medium text-gray-900">
                                {parseFloat(order.tax_amount).toLocaleString()} {order.currency}
                              </div>
                            </div>
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Menu dropdown en position fixed */}
      {openMenuId && menuPosition && (
        <div
          ref={menuRef}
          className="fixed bg-white rounded-lg shadow-xl border border-gray-200 py-1"
          style={{
            top: `${menuPosition.top}px`,
            left: `${menuPosition.left}px`,
            minWidth: '180px',
            zIndex: 9999
          }}
        >
          {(() => {
            const order = orders.find(o => o.id === openMenuId);
            const isExpanded = expandedRow === openMenuId;
            return order ? (
              <>
                <button
                  onClick={() => {
                    setExpandedRow(isExpanded ? null : order.id);
                    setOpenMenuId(null);
                    setMenuPosition(null);
                  }}
                  className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2 transition-colors"
                >
                  <Eye size={16} className="text-gray-500" />
                  <span>{isExpanded ? 'Masquer détails' : 'Voir détails'}</span>
                </button>
                <button
                  onClick={() => {
                    onEdit(order);
                    setOpenMenuId(null);
                    setMenuPosition(null);
                  }}
                  className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-blue-50 flex items-center gap-2 transition-colors"
                >
                  <Edit2 size={16} className="text-blue-600" />
                  <span>Modifier</span>
                </button>
                <div className="border-t border-gray-100 my-1"></div>
                <button
                  onClick={() => {
                    if (confirm('Êtes-vous sûr de vouloir supprimer cette commande ?')) {
                      onDelete(order.id);
                      setOpenMenuId(null);
                      setMenuPosition(null);
                    }
                  }}
                  className="w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50 flex items-center gap-2 transition-colors"
                >
                  <Trash2 size={16} />
                  <span>Supprimer</span>
                </button>
              </>
            ) : null;
          })()}
        </div>
      )}

      {/* Menu dropdown de statut en position fixed */}
      {openStatusMenuId && statusMenuPosition && (
        <div
          ref={statusMenuRef}
          className="fixed bg-white rounded-lg shadow-xl border border-gray-200 py-1 max-h-[400px] overflow-y-auto"
          style={{
            top: `${statusMenuPosition.top}px`,
            left: `${statusMenuPosition.left}px`,
            minWidth: '200px',
            maxWidth: '250px',
            zIndex: 9999
          }}
        >
          {(() => {
            const order = orders.find(o => o.id === openStatusMenuId);
            return order ? (
              <>
                <div className="px-4 py-2 text-xs font-semibold text-gray-500 uppercase tracking-wider border-b border-gray-100">
                  Changer le statut
                </div>
                {Object.entries(statusConfig).map(([statusKey, config]) => {
                  const StatusIcon = config.icon;
                  const isCurrent = order.status === statusKey;

                  return (
                    <button
                      key={statusKey}
                      onClick={() => {
                        if (!isCurrent) {
                          onStatusChange(order.id, statusKey);
                          setOpenStatusMenuId(null);
                          setStatusMenuPosition(null);
                        }
                      }}
                      disabled={isCurrent}
                      className={`w-full px-4 py-2 text-left text-sm flex items-center gap-2 transition-colors ${
                        isCurrent
                          ? 'bg-gray-50 text-gray-400 cursor-not-allowed'
                          : 'text-gray-700 hover:bg-gray-50 cursor-pointer'
                      }`}
                    >
                      <StatusIcon size={16} className={isCurrent ? 'text-gray-400' : config.color.replace('text-', 'text-')} />
                      <span className={isCurrent ? 'font-medium' : ''}>{config.label}</span>
                      {isCurrent && (
                        <CheckCircle size={14} className="ml-auto text-green-600" />
                      )}
                    </button>
                  );
                })}
              </>
            ) : null;
          })()}
        </div>
      )}
    </div>
  );
}
