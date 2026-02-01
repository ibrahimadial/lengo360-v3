import { Building2, User, Phone, Mail, MapPin, Edit2, Trash2, Eye, X } from 'lucide-react';
import { useState } from 'react';

interface SupplierListProps {
  suppliers: any[];
  onEdit: (supplier: any) => void;
  onDelete: (id: string) => void;
}

export default function SupplierList({ suppliers, onEdit, onDelete }: SupplierListProps) {
  const [selectedSupplier, setSelectedSupplier] = useState<any>(null);

  const handleDelete = (id: string) => {
    if (confirm('Êtes-vous sûr de vouloir supprimer ce fournisseur ?')) {
      onDelete(id);
    }
  };

  if (suppliers.length === 0) {
    return (
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
        <Building2 size={64} className="mx-auto text-gray-300 mb-4" />
        <h3 className="text-xl font-bold text-gray-700 mb-2">Aucun fournisseur</h3>
        <p className="text-gray-500">Commencez par ajouter votre premier fournisseur</p>
      </div>
    );
  }

  return (
    <>
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">ID Fournisseur</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Nom/Raison Sociale</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Code fournisseur</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Type</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Téléphone</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Email</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Statut</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {suppliers.map((supplier) => (
                <tr key={supplier.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4">
                    <span className="text-sm font-mono text-gray-500">{supplier.id.slice(0, 8)}</span>
                  </td>
                  <td className="px-6 py-4">
                    <div>
                      <p className="text-sm font-semibold text-gray-900">
                        {supplier.company_name || supplier.name}
                      </p>
                      {supplier.company_name && supplier.name && supplier.company_name !== supplier.name && (
                        <p className="text-xs text-gray-500">Contact: {supplier.name}</p>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm font-semibold text-primary">{supplier.supplier_code || '-'}</td>
                  <td className="px-6 py-4 text-sm text-gray-700">
                    {supplier.type === 'individual' ? 'Particulier' : 'Entreprise'}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-700">{supplier.phone || '-'}</td>
                  <td className="px-6 py-4 text-sm text-gray-700">{supplier.email || '-'}</td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                      supplier.account_status === 'active' ? 'bg-green-100 text-green-800' :
                      supplier.account_status === 'inactive' ? 'bg-gray-100 text-gray-800' :
                      'bg-orange-100 text-orange-800'
                    }`}>
                      {supplier.account_status === 'active' ? 'Actif' :
                       supplier.account_status === 'inactive' ? 'Inactif' : 'Suspendu'}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex gap-2">
                      <button
                        onClick={() => setSelectedSupplier(supplier)}
                        className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                        title="Voir les détails"
                      >
                        <Eye size={18} />
                      </button>
                      <button
                        onClick={() => onEdit(supplier)}
                        className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                        title="Modifier"
                      >
                        <Edit2 size={18} />
                      </button>
                      <button
                        onClick={() => handleDelete(supplier.id)}
                        className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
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
      </div>

      {selectedSupplier && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 px-6 py-4 flex items-center justify-between rounded-t-xl" style={{ backgroundColor: '#2362B0' }}>
              <h3 className="text-xl font-bold text-white">Détails du Fournisseur</h3>
              <button
                onClick={() => setSelectedSupplier(null)}
                className="p-2 hover:bg-white/20 rounded-lg transition-colors text-white"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-6 space-y-6">
              <div className="flex items-start gap-4">
                {selectedSupplier.logo_url ? (
                  <img src={selectedSupplier.logo_url} alt="" className="w-24 h-24 rounded-xl object-contain border border-gray-200 p-2 bg-white" />
                ) : (
                  <div className="w-24 h-24 rounded-xl bg-primary/10 flex items-center justify-center border border-gray-200">
                    {selectedSupplier.type === 'company' ? <Building2 size={40} className="text-primary" /> : <User size={40} className="text-primary" />}
                  </div>
                )}
                <div className="flex-1">
                  <h4 className="text-2xl font-bold text-gray-900">
                    {selectedSupplier.type === 'company' && selectedSupplier.company_name ? selectedSupplier.company_name : selectedSupplier.name}
                  </h4>
                  <div className="flex gap-2 mt-2">
                    <span className={`inline-flex px-3 py-1 text-xs font-semibold rounded-full ${
                      selectedSupplier.account_status === 'active' ? 'bg-green-100 text-green-800' :
                      selectedSupplier.account_status === 'inactive' ? 'bg-gray-100 text-gray-800' :
                      'bg-orange-100 text-orange-800'
                    }`}>
                      Compte {selectedSupplier.account_status === 'active' ? 'Actif' :
                              selectedSupplier.account_status === 'inactive' ? 'Inactif' : 'Suspendu'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <h5 className="font-semibold text-gray-900 border-b pb-2">Informations générales</h5>

                  <div className="space-y-3">
                    <div>
                      <p className="text-xs text-gray-500 mb-1">Code Fournisseur</p>
                      <p className="text-sm font-semibold text-primary">{selectedSupplier.supplier_code || '-'}</p>
                    </div>

                    <div>
                      <p className="text-xs text-gray-500 mb-1">Type de tiers</p>
                      <p className="text-sm text-gray-900">{selectedSupplier.type === 'individual' ? 'Particulier' : 'Entreprise'}</p>
                    </div>

                    {selectedSupplier.name && selectedSupplier.type === 'company' && (
                      <div>
                        <p className="text-xs text-gray-500 mb-1">Personne de contact</p>
                        <p className="text-sm text-gray-900">{selectedSupplier.name}</p>
                      </div>
                    )}

                    {selectedSupplier.payment_terms && (
                      <div>
                        <p className="text-xs text-gray-500 mb-1">Délai de paiement</p>
                        <p className="text-sm text-gray-900">{selectedSupplier.payment_terms} jours</p>
                      </div>
                    )}

                    {selectedSupplier.payment_method && (
                      <div>
                        <p className="text-xs text-gray-500 mb-1">Mode de paiement</p>
                        <p className="text-sm text-gray-900 capitalize">{selectedSupplier.payment_method}</p>
                      </div>
                    )}

                    {selectedSupplier.currency && (
                      <div>
                        <p className="text-xs text-gray-500 mb-1">Devise</p>
                        <p className="text-sm text-gray-900">{selectedSupplier.currency}</p>
                      </div>
                    )}
                  </div>
                </div>

                <div className="space-y-4">
                  <h5 className="font-semibold text-gray-900 border-b pb-2">Coordonnées</h5>

                  <div className="space-y-3">
                    {selectedSupplier.email && (
                      <div className="flex items-start gap-2">
                        <Mail size={16} className="text-gray-400 mt-0.5" />
                        <div>
                          <p className="text-xs text-gray-500 mb-1">Email</p>
                          <p className="text-sm text-gray-900">{selectedSupplier.email}</p>
                        </div>
                      </div>
                    )}

                    {selectedSupplier.phone && (
                      <div className="flex items-start gap-2">
                        <Phone size={16} className="text-gray-400 mt-0.5" />
                        <div>
                          <p className="text-xs text-gray-500 mb-1">Téléphone</p>
                          <p className="text-sm text-gray-900">{selectedSupplier.phone}</p>
                        </div>
                      </div>
                    )}

                    {selectedSupplier.mobile && (
                      <div className="flex items-start gap-2">
                        <Phone size={16} className="text-gray-400 mt-0.5" />
                        <div>
                          <p className="text-xs text-gray-500 mb-1">Mobile</p>
                          <p className="text-sm text-gray-900">{selectedSupplier.mobile}</p>
                        </div>
                      </div>
                    )}

                    {selectedSupplier.address && (
                      <div className="flex items-start gap-2">
                        <MapPin size={16} className="text-gray-400 mt-0.5" />
                        <div>
                          <p className="text-xs text-gray-500 mb-1">Adresse</p>
                          <p className="text-sm text-gray-900">{selectedSupplier.address}</p>
                          {(selectedSupplier.city || selectedSupplier.postal_code) && (
                            <p className="text-sm text-gray-900">
                              {selectedSupplier.postal_code} {selectedSupplier.city}
                            </p>
                          )}
                          {selectedSupplier.country && (
                            <p className="text-sm text-gray-900">{selectedSupplier.country}</p>
                          )}
                        </div>
                      </div>
                    )}

                    {selectedSupplier.website && (
                      <div>
                        <p className="text-xs text-gray-500 mb-1">Site web</p>
                        <a href={selectedSupplier.website} target="_blank" rel="noopener noreferrer" className="text-sm text-primary hover:underline">
                          {selectedSupplier.website}
                        </a>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {selectedSupplier.type === 'company' && (
                <div className="space-y-4">
                  <h5 className="font-semibold text-gray-900 border-b pb-2">Informations légales</h5>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {selectedSupplier.rccm && (
                      <div>
                        <p className="text-xs text-gray-500 mb-1">RCCM</p>
                        <p className="text-sm text-gray-900">{selectedSupplier.rccm}</p>
                      </div>
                    )}

                    {selectedSupplier.nif_code && (
                      <div>
                        <p className="text-xs text-gray-500 mb-1">NIF</p>
                        <p className="text-sm text-gray-900">{selectedSupplier.nif_code}</p>
                      </div>
                    )}

                    {selectedSupplier.vat_number && (
                      <div>
                        <p className="text-xs text-gray-500 mb-1">N° TVA</p>
                        <p className="text-sm text-gray-900">{selectedSupplier.vat_number}</p>
                      </div>
                    )}

                    {selectedSupplier.legal_entity_type && (
                      <div>
                        <p className="text-xs text-gray-500 mb-1">Type d'entité légale</p>
                        <p className="text-sm text-gray-900">{selectedSupplier.legal_entity_type}</p>
                      </div>
                    )}

                    {selectedSupplier.effectifs && (
                      <div>
                        <p className="text-xs text-gray-500 mb-1">Effectifs</p>
                        <p className="text-sm text-gray-900">{selectedSupplier.effectifs} employés</p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {selectedSupplier.notes && (
                <div className="space-y-2">
                  <h5 className="font-semibold text-gray-900 border-b pb-2">Notes</h5>
                  <p className="text-sm text-gray-700 whitespace-pre-wrap">{selectedSupplier.notes}</p>
                </div>
              )}

              {selectedSupplier.tags && (
                <div className="space-y-2">
                  <h5 className="font-semibold text-gray-900 border-b pb-2">Tags</h5>
                  <div className="flex flex-wrap gap-2">
                    {selectedSupplier.tags.split(',').map((tag: string, index: number) => (
                      <span
                        key={index}
                        className="px-3 py-1 bg-gray-100 text-gray-600 rounded-full text-xs font-medium"
                      >
                        {tag.trim()}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex gap-3 pt-4 border-t">
                <button
                  onClick={() => {
                    setSelectedSupplier(null);
                    onEdit(selectedSupplier);
                  }}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors"
                >
                  <Edit2 size={18} />
                  Modifier
                </button>
                <button
                  onClick={() => setSelectedSupplier(null)}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Fermer
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
