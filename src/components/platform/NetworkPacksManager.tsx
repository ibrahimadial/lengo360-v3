import { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, Save, X, Network, Users, DollarSign, Calendar, Check, Power } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useCompanyCurrency } from '../../hooks/useCompanyCurrency';

interface NetworkPack {
  id: string;
  name: string;
  slug: string;
  description: string;
  price_monthly: number | string;
  price_yearly: number | string;
  features: string[];
  active: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
}

interface CompanyPack {
  id: string;
  company_id: string;
  pack_id: string;
  status: string;
  billing_cycle: string;
  started_at: string;
  expires_at: string;
  created_at: string;
  updated_at: string;
  company: {
    name: string;
    email: string;
  };
}

const AVAILABLE_FEATURES = [
  'Publication d\'opportunités d\'affaires',
  'Consultation d\'opportunités d\'affaires',
  'Connexions avec d\'autres entreprises',
  'Messagerie directe sécurisée',
  'Visibilité dans l\'annuaire des entreprises',
  'Profil entreprise détaillé',
  'Notifications en temps réel',
  'Recherche avancée d\'entreprises',
  'Filtres par secteur d\'activité',
  'Statistiques de visibilité',
  'Badge de membre premium',
  'Support prioritaire',
  'Accès aux événements exclusifs',
  'Partage de documents',
  'Création de groupes de discussion',
];

export default function NetworkPacksManager() {
  const baseCurrency = 'GNF';
  const [packs, setPacks] = useState<NetworkPack[]>([]);
  const [companyPacks, setCompanyPacks] = useState<CompanyPack[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingPack, setEditingPack] = useState<NetworkPack | null>(null);
  const [selectedPackId, setSelectedPackId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    slug: '',
    description: '',
    price_monthly: '',
    yearly_discount_percent: '20',
    features: [] as string[],
    display_order: '0',
    active: true,
  });

  useEffect(() => {
    fetchPacks();
  }, []);

  useEffect(() => {
    if (selectedPackId) {
      fetchCompanyPacks(selectedPackId);
    }
  }, [selectedPackId]);

  const calculateYearlyPrice = () => {
    const monthly = parseFloat(formData.price_monthly) || 0;
    const discount = parseFloat(formData.yearly_discount_percent) || 0;
    const yearlyBase = monthly * 12;
    const yearlyPrice = yearlyBase - (yearlyBase * discount / 100);
    return Math.round(yearlyPrice);
  };

  const fetchPacks = async () => {
    try {
      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/portal-admin-network-packs`;
      const { data: { session } } = await supabase.auth.getSession();

      const response = await fetch(apiUrl, {
        headers: {
          'Authorization': `Bearer ${session?.access_token}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error('Erreur lors du chargement des packs');
      }

      const result = await response.json();
      const mappedPacks = (result.packs || []).map((pack: any) => ({
        ...pack,
        active: pack.is_active ?? pack.active ?? true
      }));
      setPacks(mappedPacks);
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  const fetchCompanyPacks = async (packId: string) => {
    try {
      const { data, error } = await supabase
        .from('company_network_packs')
        .select(`
          *,
          company:companies(name, email)
        `)
        .eq('pack_id', packId)
        .order('started_at', { ascending: false });

      if (error) throw error;
      setCompanyPacks(data || []);
    } catch (error) {
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const packData = {
        name: formData.name,
        slug: formData.slug,
        description: formData.description,
        price_monthly: parseFloat(formData.price_monthly),
        price_yearly: calculateYearlyPrice(),
        features: formData.features.filter(f => f.trim() !== ''),
        display_order: parseInt(formData.display_order),
        is_active: formData.active,
      };

      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/portal-admin-network-packs`;
      const { data: { session } } = await supabase.auth.getSession();

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${session?.access_token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: editingPack ? 'update' : 'create',
          packData,
          packId: editingPack?.id,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Erreur lors de l\'enregistrement');
      }

      alert(editingPack ? 'Pack mis à jour avec succès !' : 'Pack créé avec succès !');
      setShowForm(false);
      setEditingPack(null);
      resetForm();
      await fetchPacks();
    } catch (error: any) {
      alert(error.message || 'Erreur lors de l\'enregistrement');
    }
  };

  const handleEdit = (pack: NetworkPack) => {
    setEditingPack(pack);

    const monthly = parseFloat(pack.price_monthly as any) || 0;
    const yearly = parseFloat(pack.price_yearly as any) || 0;
    const yearlyBase = monthly * 12;
    const discount = yearlyBase > 0 ? Math.round(((yearlyBase - yearly) / yearlyBase) * 100) : 20;

    setFormData({
      name: pack.name || '',
      slug: pack.slug || '',
      description: pack.description || '',
      price_monthly: monthly.toString(),
      yearly_discount_percent: discount.toString(),
      features: pack.features && pack.features.length > 0 ? pack.features : [],
      display_order: (pack.display_order || 0).toString(),
      active: pack.active ?? true,
    });
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer ce pack réseau ?')) return;

    try {
      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/portal-admin-network-packs`;
      const { data: { session } } = await supabase.auth.getSession();

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${session?.access_token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'delete',
          packId: id,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Erreur lors de la suppression');
      }

      fetchPacks();
    } catch (error: any) {
      alert(error.message || 'Erreur lors de la suppression');
    }
  };

  const togglePackStatus = async (pack: NetworkPack) => {
    const newStatus = !pack.active;

    setPacks(prevPacks =>
      prevPacks.map(p =>
        p.id === pack.id ? { ...p, active: newStatus } : p
      )
    );

    try {
      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/portal-admin-network-packs`;
      const { data: { session } } = await supabase.auth.getSession();

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${session?.access_token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'toggle_status',
          packId: pack.id,
          currentStatus: pack.active,
        }),
      });

      if (!response.ok) {
        setPacks(prevPacks =>
          prevPacks.map(p =>
            p.id === pack.id ? { ...p, active: pack.active } : p
          )
        );
        const error = await response.json();
        throw new Error(error.error || 'Erreur lors de la mise à jour');
      }

      alert(`Pack ${newStatus ? 'activé' : 'désactivé'} avec succès`);
    } catch (error: any) {
      alert(`Erreur: ${error.message || 'Erreur lors de la mise à jour'}`);
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      slug: '',
      description: '',
      price_monthly: '',
      yearly_discount_percent: '20',
      features: [],
      display_order: '0',
      active: true,
    });
  };

  const toggleFeature = (feature: string) => {
    if (formData.features.includes(feature)) {
      setFormData({
        ...formData,
        features: formData.features.filter(f => f !== feature)
      });
    } else {
      setFormData({
        ...formData,
        features: [...formData.features, feature]
      });
    }
  };

  const getStatusBadge = (status: string) => {
    const styles = {
      active: 'bg-green-100 text-green-800',
      expired: 'bg-red-100 text-red-800',
      cancelled: 'bg-gray-100 text-gray-800',
    };
    return styles[status as keyof typeof styles] || 'bg-gray-100 text-gray-800';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">Chargement...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-blue-600 to-cyan-600 rounded-xl p-8 text-white">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold mb-2">Packs Réseau</h1>
            <p className="text-blue-100">Gestion des packs réseau Lengo 360</p>
          </div>
          <button
            onClick={() => {
              setShowForm(true);
              setEditingPack(null);
              resetForm();
            }}
            className="px-6 py-3 bg-white text-blue-600 rounded-lg font-semibold hover:bg-blue-50 flex items-center gap-2 shadow-lg"
          >
            <Plus size={20} />
            Nouveau Pack
          </button>
        </div>
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
              <h2 className="text-2xl font-bold text-gray-900">
                {editingPack ? 'Modifier le Pack' : 'Nouveau Pack Réseau'}
              </h2>
              <button
                onClick={() => {
                  setShowForm(false);
                  setEditingPack(null);
                  resetForm();
                }}
                className="p-2 hover:bg-gray-100 rounded-lg"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Nom du Pack *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="Ex: Pack Batè"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Slug (identifiant unique) *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.slug}
                    onChange={(e) => setFormData({ ...formData, slug: e.target.value.toLowerCase().replace(/\s+/g, '-') })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="Ex: bate"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Description *
                </label>
                <textarea
                  required
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  rows={3}
                  placeholder="Description détaillée du pack"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Prix Mensuel ({baseCurrency}) *
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    step="1"
                    value={formData.price_monthly}
                    onChange={(e) => setFormData({ ...formData, price_monthly: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="0"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Réduction Annuelle (%) *
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    max="100"
                    step="1"
                    value={formData.yearly_discount_percent}
                    onChange={(e) => setFormData({ ...formData, yearly_discount_percent: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="20"
                  />
                  {formData.price_monthly && (
                    <p className="text-sm text-gray-600 mt-2">
                      Prix annuel calculé : <span className="font-semibold text-blue-600">{calculateYearlyPrice().toLocaleString()} {baseCurrency}</span>
                    </p>
                  )}
                  <p className="text-xs text-gray-500 mt-1">
                    Les prix sont stockés en {baseCurrency} et convertis automatiquement selon la devise de chaque entreprise.
                  </p>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Ordre d'affichage
                </label>
                <input
                  type="number"
                  min="0"
                  value={formData.display_order}
                  onChange={(e) => setFormData({ ...formData, display_order: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="0"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-3">
                  Fonctionnalités
                </label>
                <div className="max-h-64 overflow-y-auto border border-gray-300 rounded-lg p-4 space-y-2">
                  {AVAILABLE_FEATURES.map((feature) => (
                    <label
                      key={feature}
                      className="flex items-start gap-3 p-2 hover:bg-gray-50 rounded-lg cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={formData.features.includes(feature)}
                        onChange={() => toggleFeature(feature)}
                        className="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500 mt-0.5"
                      />
                      <span className="text-sm text-gray-700">{feature}</span>
                    </label>
                  ))}
                </div>
                <p className="text-xs text-gray-500 mt-2">
                  {formData.features.length} fonctionnalité{formData.features.length > 1 ? 's' : ''} sélectionnée{formData.features.length > 1 ? 's' : ''}
                </p>
              </div>

              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  id="active"
                  checked={formData.active}
                  onChange={(e) => setFormData({ ...formData, active: e.target.checked })}
                  className="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                />
                <label htmlFor="active" className="text-sm font-medium text-gray-700">
                  Pack actif (disponible à l'achat)
                </label>
              </div>

              <div className="flex gap-3 pt-4 border-t border-gray-200">
                <button
                  type="button"
                  onClick={() => {
                    setShowForm(false);
                    setEditingPack(null);
                    resetForm();
                  }}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center justify-center gap-2"
                >
                  <Save size={20} />
                  {editingPack ? 'Mettre à jour' : 'Créer le Pack'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {packs.map((pack) => (
          <div
            key={`${pack.id}-${pack.updated_at}-${pack.price_monthly}-${pack.price_yearly}`}
            className={`bg-white rounded-xl border-2 ${
              pack.active ? 'border-blue-200' : 'border-gray-200'
            } p-6 hover:shadow-lg transition-all`}
          >
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-cyan-600 rounded-lg flex items-center justify-center">
                  <Network className="text-white" size={24} />
                </div>
                <div>
                  <h3 className="font-bold text-lg text-gray-900">{pack.name}</h3>
                  <span className="text-xs text-gray-500">{pack.slug}</span>
                </div>
              </div>
              <div className="flex gap-1">
                <button
                  onClick={() => togglePackStatus(pack)}
                  className={`p-2 rounded-lg transition-colors ${
                    pack.active
                      ? 'text-green-600 hover:bg-green-50'
                      : 'text-gray-400 hover:bg-gray-50'
                  }`}
                  title={pack.active ? 'Désactiver le pack' : 'Activer le pack'}
                >
                  <Power size={16} />
                </button>
                <button
                  onClick={() => handleEdit(pack)}
                  className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg"
                  title="Modifier le pack"
                >
                  <Edit2 size={16} />
                </button>
                <button
                  onClick={() => handleDelete(pack.id)}
                  className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                  title="Supprimer le pack"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>

            <p className="text-sm text-gray-600 mb-4 line-clamp-2">{pack.description}</p>

            <div className="space-y-3 mb-4">
              <div className="flex items-center gap-2 text-sm">
                <DollarSign className="text-green-600" size={16} />
                <div className="flex flex-col">
                  <span className="font-semibold text-gray-900">{(parseFloat(pack.price_monthly as any) || 0).toLocaleString()} {baseCurrency}/mois</span>
                  <span className="text-xs text-gray-600">{(parseFloat(pack.price_yearly as any) || 0).toLocaleString()} {baseCurrency}/an</span>
                  <span className="text-xs text-gray-500 italic">Converti selon la devise</span>
                </div>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <Calendar className="text-blue-600" size={16} />
                <span className="text-gray-600">Ordre: {pack.display_order || 0}</span>
              </div>
            </div>

            {pack.features && pack.features.length > 0 && (
              <div className="mb-4">
                <p className="text-xs font-semibold text-gray-700 mb-2">Fonctionnalités :</p>
                <ul className="space-y-1">
                  {pack.features.slice(0, 3).map((feature, idx) => (
                    <li key={idx} className="text-xs text-gray-600 flex items-start gap-1">
                      <Check className="text-green-500 flex-shrink-0 mt-0.5" size={12} />
                      <span className="line-clamp-1">{feature}</span>
                    </li>
                  ))}
                  {pack.features.length > 3 && (
                    <li className="text-xs text-gray-400">+{pack.features.length - 3} autres...</li>
                  )}
                </ul>
              </div>
            )}

            <div className="flex items-center justify-between gap-2 pt-4 border-t border-gray-200">
              <button
                onClick={() => togglePackStatus(pack)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  pack.active
                    ? 'bg-green-100 text-green-700 hover:bg-green-200'
                    : 'bg-red-100 text-red-700 hover:bg-red-200'
                }`}
                title={pack.active ? 'Cliquez pour désactiver' : 'Cliquez pour activer'}
              >
                <Power size={14} />
                {pack.active ? 'Actif' : 'Inactif'}
              </button>
              <button
                onClick={() => setSelectedPackId(pack.id)}
                className="px-3 py-1.5 text-xs font-medium text-blue-600 hover:bg-blue-50 rounded-lg flex items-center gap-1"
              >
                <Users size={14} />
                Abonnés
              </button>
            </div>
          </div>
        ))}
      </div>

      {packs.length === 0 && (
        <div className="text-center py-12 bg-white rounded-xl border border-gray-200">
          <Network className="mx-auto text-gray-400 mb-4" size={48} />
          <p className="text-gray-500 mb-4">Aucun pack réseau créé</p>
          <button
            onClick={() => {
              setShowForm(true);
              setEditingPack(null);
              resetForm();
            }}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Créer le premier pack
          </button>
        </div>
      )}

      {selectedPackId && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">Entreprises Abonnées</h2>
                <p className="text-sm text-gray-600">
                  {packs.find(p => p.id === selectedPackId)?.name}
                </p>
              </div>
              <button
                onClick={() => setSelectedPackId(null)}
                className="p-2 hover:bg-gray-100 rounded-lg"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-6">
              {companyPacks.length > 0 ? (
                <div className="space-y-3">
                  {companyPacks.map((cp) => (
                    <div
                      key={cp.id}
                      className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50"
                    >
                      <div className="flex-1">
                        <p className="font-semibold text-gray-900">{cp.company.name}</p>
                        <p className="text-sm text-gray-600">{cp.company.email}</p>
                      </div>
                      <div className="text-right">
                        <span className={`inline-block px-3 py-1 rounded-full text-xs font-medium ${getStatusBadge(cp.status)}`}>
                          {cp.status === 'active' ? 'Actif' : cp.status === 'expired' ? 'Expiré' : 'Annulé'}
                        </span>
                        <p className="text-xs text-gray-500 mt-1">
                          Expire: {new Date(cp.expires_at).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <Users className="mx-auto text-gray-400 mb-3" size={48} />
                  <p className="text-gray-500">Aucune entreprise abonnée à ce pack</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
