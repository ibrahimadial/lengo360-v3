import { useState, useEffect } from 'react';
import { Plus, Search, Edit2, Trash2, Building2, User, Phone, Mail, MapPin, Eye, X } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { getFieldLabel, shouldShowField } from '../../utils/countryLabels';

interface Client {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  company_name: string | null;
  address: string | null;
  city: string | null;
  postal_code: string | null;
  country: string | null;
  website: string | null;
  notes: string | null;
  contact_person: string | null;
  type: 'individual' | 'company';
  status: 'prospect' | 'client' | 'inactive';
  created_at: string;
  rccm: string | null;
  nif_code: string | null;
  vat_number: string | null;
  legal_entity_type: string | null;
  currency: string | null;
  effectifs: number | null;
  logo_url: string | null;
  client_code: string | null;
  supplier_code: string | null;
  sales_rep: string | null;
  third_party_nature: string;
  account_status: string;
  sales_representative?: { name: string } | null;
}

interface ClientListProps {
  onAddClient: () => void;
  onEditClient: (client: Client) => void;
}

export default function ClientList({ onAddClient, onEditClient }: ClientListProps) {
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'prospect' | 'client' | 'inactive'>('all');
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const { user } = useAuth();

  useEffect(() => {
    fetchClients();
  }, []);

  const fetchClients = async () => {
    try {
      setLoading(true);
      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user?.id)
        .maybeSingle();

      if (!profile?.company_id) return;

      const { data: customersData, error: customersError } = await supabase
        .from('customers')
        .select('*')
        .eq('company_id', profile.company_id)
        .order('created_at', { ascending: false });

      if (customersError) throw customersError;

      const { data: salesReps, error: salesRepsError } = await supabase
        .from('sales_representatives')
        .select('id, name')
        .eq('company_id', profile.company_id);

      if (salesRepsError) throw salesRepsError;

      const salesRepsMap = new Map(salesReps?.map(rep => [rep.id, rep]) || []);

      const enrichedClients = customersData?.map(customer => ({
        ...customer,
        sales_representative: customer.sales_rep ? salesRepsMap.get(customer.sales_rep) : null
      })) || [];

      setClients(enrichedClients);
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer ce client ?')) return;

    try {
      const { error } = await supabase
        .from('customers')
        .delete()
        .eq('id', id);

      if (error) throw error;
      setClients(clients.filter(c => c.id !== id));
    } catch (error) {
      alert('Erreur lors de la suppression du client');
    }
  };

  const filteredClients = clients.filter(client => {
    const matchesSearch =
      client.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      client.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      client.company_name?.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesFilter = filterStatus === 'all' || client.status === filterStatus;

    return matchesSearch && matchesFilter;
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-black text-dark">Gestion des Clients</h2>
          <p className="text-gray-600 text-sm mt-1">Gérez vos clients et leurs informations</p>
        </div>
        <button
          onClick={onAddClient}
          className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors"
        >
          <Plus size={20} />
          Nouveau Client
        </button>
      </div>

      <div className="flex gap-4 items-center">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
          <input
            type="text"
            placeholder="Rechercher un client..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
        </div>
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value as any)}
          className="px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20"
        >
          <option value="all">Tous les statuts</option>
          <option value="client">Client</option>
          <option value="prospect">Prospect</option>
          <option value="inactive">Inactif</option>
        </select>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">ID Client</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Nom/Raison Sociale</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Code client</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Type</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Téléphone</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Email</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Statut</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredClients.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-12 text-center">
                    <User size={48} className="mx-auto text-gray-300 mb-4" />
                    <h3 className="text-lg font-semibold text-gray-600 mb-2">Aucun client trouvé</h3>
                    <p className="text-gray-500 mb-4">Commencez par ajouter votre premier client</p>
                    <button
                      onClick={onAddClient}
                      className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors"
                    >
                      <Plus size={20} />
                      Ajouter un client
                    </button>
                  </td>
                </tr>
              ) : (
                filteredClients.map((client) => (
                  <tr key={client.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4">
                      <span className="text-sm font-mono text-gray-500">{client.id.slice(0, 8)}</span>
                    </td>
                    <td className="px-6 py-4">
                      <div>
                        <p className="text-sm font-semibold text-gray-900">
                          {client.company_name || client.name}
                        </p>
                        {client.type === 'company' && client.contact_person && (
                          <p className="text-xs text-gray-500">Contact: {client.contact_person}</p>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm font-semibold text-primary">{client.client_code || '-'}</td>
                    <td className="px-6 py-4 text-sm text-gray-700">
                      {client.type === 'individual' ? 'Particulier' : 'Entreprise'}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-700">{client.phone || '-'}</td>
                    <td className="px-6 py-4 text-sm text-gray-700">{client.email}</td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                        client.status === 'client' ? 'bg-green-100 text-green-800' :
                        client.status === 'prospect' ? 'bg-blue-100 text-blue-800' :
                        'bg-gray-100 text-gray-800'
                      }`}>
                        {client.status === 'client' ? 'Actif' :
                         client.status === 'prospect' ? 'Prospect' : 'Inactif'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex gap-2">
                        <button
                          onClick={() => setSelectedClient(client)}
                          className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                          title="Voir les détails"
                        >
                          <Eye size={18} />
                        </button>
                        <button
                          onClick={() => onEditClient(client)}
                          className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                          title="Modifier"
                        >
                          <Edit2 size={18} />
                        </button>
                        <button
                          onClick={() => handleDelete(client.id)}
                          className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          title="Supprimer"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selectedClient && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 px-6 py-4 flex items-center justify-between rounded-t-xl" style={{ backgroundColor: '#2362B0' }}>
              <h3 className="text-xl font-bold text-white">Détails du Client</h3>
              <button
                onClick={() => setSelectedClient(null)}
                className="p-2 hover:bg-white/20 rounded-lg transition-colors text-white"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-6 space-y-6">
              <div className="flex items-start gap-4">
                {selectedClient.logo_url ? (
                  <img src={selectedClient.logo_url} alt="" className="w-24 h-24 rounded-xl object-contain border border-gray-200 p-2 bg-white" />
                ) : (
                  <div className="w-24 h-24 rounded-xl bg-primary/10 flex items-center justify-center border border-gray-200">
                    {selectedClient.type === 'company' ? <Building2 size={40} className="text-primary" /> : <User size={40} className="text-primary" />}
                  </div>
                )}
                <div className="flex-1">
                  <h4 className="text-2xl font-bold text-gray-900">
                    {selectedClient.type === 'company' && selectedClient.company_name ? selectedClient.company_name : selectedClient.name}
                  </h4>
                  <div className="flex gap-2 mt-2">
                    <span className={`inline-flex px-3 py-1 text-xs font-semibold rounded-full ${
                      selectedClient.status === 'client' ? 'bg-green-100 text-green-800' :
                      selectedClient.status === 'prospect' ? 'bg-blue-100 text-blue-800' :
                      'bg-gray-100 text-gray-800'
                    }`}>
                      {selectedClient.status === 'client' ? 'Client Actif' :
                       selectedClient.status === 'prospect' ? 'Prospect' : 'Inactif'}
                    </span>
                    <span className={`inline-flex px-3 py-1 text-xs font-semibold rounded-full ${
                      selectedClient.account_status === 'active' ? 'bg-green-100 text-green-800' :
                      selectedClient.account_status === 'inactive' ? 'bg-gray-100 text-gray-800' :
                      'bg-orange-100 text-orange-800'
                    }`}>
                      Compte {selectedClient.account_status === 'active' ? 'Actif' :
                              selectedClient.account_status === 'inactive' ? 'Inactif' : 'Suspendu'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <h5 className="font-semibold text-gray-900 border-b pb-2">Informations générales</h5>

                  <div className="space-y-3">
                    <div>
                      <p className="text-xs text-gray-500 mb-1">Code Client</p>
                      <p className="text-sm font-semibold text-primary">{selectedClient.client_code || '-'}</p>
                    </div>

                    {selectedClient.supplier_code && (
                      <div>
                        <p className="text-xs text-gray-500 mb-1">Code Fournisseur</p>
                        <p className="text-sm font-semibold text-gray-900">{selectedClient.supplier_code}</p>
                      </div>
                    )}

                    <div>
                      <p className="text-xs text-gray-500 mb-1">Type de tiers</p>
                      <p className="text-sm text-gray-900">{selectedClient.type === 'individual' ? 'Particulier' : 'Entreprise'}</p>
                    </div>

                    <div>
                      <p className="text-xs text-gray-500 mb-1">Nature du tiers</p>
                      <p className="text-sm text-gray-900">
                        {selectedClient.third_party_nature === 'client' ? 'Client' :
                         selectedClient.third_party_nature === 'supplier' ? 'Fournisseur' :
                         selectedClient.third_party_nature === 'both' ? 'Client & Fournisseur' : '-'}
                      </p>
                    </div>

                    {selectedClient.contact_person && (
                      <div>
                        <p className="text-xs text-gray-500 mb-1">Personne de contact</p>
                        <p className="text-sm text-gray-900">{selectedClient.contact_person}</p>
                      </div>
                    )}

                    {selectedClient.sales_representative && (
                      <div>
                        <p className="text-xs text-gray-500 mb-1">Commercial assigné</p>
                        <p className="text-sm text-gray-900">{selectedClient.sales_representative.name}</p>
                      </div>
                    )}
                  </div>
                </div>

                <div className="space-y-4">
                  <h5 className="font-semibold text-gray-900 border-b pb-2">Coordonnées</h5>

                  <div className="space-y-3">
                    <div className="flex items-start gap-2">
                      <Mail size={16} className="text-gray-400 mt-0.5" />
                      <div>
                        <p className="text-xs text-gray-500 mb-1">Email</p>
                        <p className="text-sm text-gray-900">{selectedClient.email}</p>
                      </div>
                    </div>

                    {selectedClient.phone && (
                      <div className="flex items-start gap-2">
                        <Phone size={16} className="text-gray-400 mt-0.5" />
                        <div>
                          <p className="text-xs text-gray-500 mb-1">Téléphone</p>
                          <p className="text-sm text-gray-900">{selectedClient.phone}</p>
                        </div>
                      </div>
                    )}

                    {selectedClient.address && (
                      <div className="flex items-start gap-2">
                        <MapPin size={16} className="text-gray-400 mt-0.5" />
                        <div>
                          <p className="text-xs text-gray-500 mb-1">Adresse</p>
                          <p className="text-sm text-gray-900">{selectedClient.address}</p>
                          {(selectedClient.city || selectedClient.postal_code) && (
                            <p className="text-sm text-gray-900">
                              {selectedClient.postal_code} {selectedClient.city}
                            </p>
                          )}
                          {selectedClient.country && (
                            <p className="text-sm text-gray-900">{selectedClient.country}</p>
                          )}
                        </div>
                      </div>
                    )}

                    {selectedClient.website && (
                      <div>
                        <p className="text-xs text-gray-500 mb-1">Site web</p>
                        <a href={selectedClient.website} target="_blank" rel="noopener noreferrer" className="text-sm text-primary hover:underline">
                          {selectedClient.website}
                        </a>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {selectedClient.type === 'company' && (
                <div className="space-y-4">
                  <h5 className="font-semibold text-gray-900 border-b pb-2">Informations légales</h5>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {selectedClient.rccm && (
                      <div>
                        <p className="text-xs text-gray-500 mb-1">{getFieldLabel(selectedClient.country || 'Guinea', 'registration', true)}</p>
                        <p className="text-sm text-gray-900">{selectedClient.rccm}</p>
                      </div>
                    )}

                    {selectedClient.nif_code && (
                      <div>
                        <p className="text-xs text-gray-500 mb-1">
                          {getFieldLabel(selectedClient.country || 'Guinea', shouldShowField(selectedClient.country || 'Guinea', 'ice') ? 'ice' : 'tax', true)}
                        </p>
                        <p className="text-sm text-gray-900">{selectedClient.nif_code}</p>
                      </div>
                    )}

                    {shouldShowField(selectedClient.country || 'Guinea', 'vat') && selectedClient.vat_number && (
                      <div>
                        <p className="text-xs text-gray-500 mb-1">{getFieldLabel(selectedClient.country || 'Guinea', 'vat', true)}</p>
                        <p className="text-sm text-gray-900">{selectedClient.vat_number}</p>
                      </div>
                    )}

                    {selectedClient.legal_entity_type && (
                      <div>
                        <p className="text-xs text-gray-500 mb-1">Type d'entité légale</p>
                        <p className="text-sm text-gray-900">{selectedClient.legal_entity_type}</p>
                      </div>
                    )}

                    {selectedClient.effectifs !== null && (
                      <div>
                        <p className="text-xs text-gray-500 mb-1">Effectifs</p>
                        <p className="text-sm text-gray-900">{selectedClient.effectifs} employés</p>
                      </div>
                    )}

                    {selectedClient.currency && (
                      <div>
                        <p className="text-xs text-gray-500 mb-1">Devise</p>
                        <p className="text-sm text-gray-900">{selectedClient.currency}</p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {selectedClient.notes && (
                <div className="space-y-2">
                  <h5 className="font-semibold text-gray-900 border-b pb-2">Notes</h5>
                  <p className="text-sm text-gray-700 whitespace-pre-wrap">{selectedClient.notes}</p>
                </div>
              )}

              <div className="flex gap-3 pt-4 border-t">
                <button
                  onClick={() => {
                    setSelectedClient(null);
                    onEditClient(selectedClient);
                  }}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors"
                >
                  <Edit2 size={18} />
                  Modifier
                </button>
                <button
                  onClick={() => setSelectedClient(null)}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Fermer
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
