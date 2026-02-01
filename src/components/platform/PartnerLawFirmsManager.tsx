import { useState, useEffect } from 'react';
import { Building2, Plus, Search, Edit2, Trash2, X, MapPin, Phone, Mail, Globe, Star, CheckCircle, XCircle, Upload } from 'lucide-react';
import { supabase } from '../../lib/supabase';

export default function PartnerLawFirmsManager() {
  const [firms, setFirms] = useState<any[]>([]);
  const [filteredFirms, setFilteredFirms] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [showForm, setShowForm] = useState(false);
  const [editingFirm, setEditingFirm] = useState<any>(null);
  const [selectedFirm, setSelectedFirm] = useState<any>(null);

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    category: 'legal',
    specialties: [] as string[],
    address: '',
    city: '',
    country: 'Guinée',
    phone: '',
    email: '',
    website: '',
    logo_url: '',
    is_verified: false,
    rating: 0
  });

  const categories = [
    { value: 'legal', label: 'Juridique' },
    { value: 'accounting', label: 'Comptable' },
    { value: 'communication', label: 'Communication' }
  ];

  const legalSpecialties = [
    'Droit des affaires',
    'Droit commercial',
    'Droit du travail',
    'Droit fiscal',
    'Propriété intellectuelle',
    'Droit immobilier',
    'Droit des contrats',
    'Contentieux',
    'Compliance',
    'Droit pénal des affaires',
    'Droit de la famille',
    'Droit administratif',
    'Droit bancaire',
    'Droit de l\'environnement'
  ];

  const accountingSpecialties = [
    'Comptabilité générale',
    'Audit financier',
    'Expertise comptable',
    'Consolidation',
    'Fiscalité',
    'Gestion de paie',
    'Conseil financier',
    'Contrôle de gestion',
    'Normes IFRS',
    'SYSCOHADA',
    'Déclarations fiscales',
    'Révision comptable'
  ];

  const communicationSpecialties = [
    'Communication digitale',
    'Relations publiques',
    'Marketing digital',
    'Gestion des réseaux sociaux',
    'Création de contenu',
    'Stratégie de marque',
    'Community management',
    'Publicité',
    'Événementiel',
    'Relations médias',
    'Communication interne',
    'Communication de crise'
  ];

  const getSpecialtiesList = () => {
    switch (formData.category) {
      case 'accounting':
        return accountingSpecialties;
      case 'communication':
        return communicationSpecialties;
      default:
        return legalSpecialties;
    }
  };

  const countries = [
    'Guinée',
    'Côte d\'Ivoire',
    'Mali',
    'Sénégal',
    'Burkina Faso',
    'Niger',
    'Togo',
    'Bénin',
    'Maroc',
    'France'
  ];

  useEffect(() => {
    fetchFirms();

    // Écouter les changements en temps réel
    const channel = supabase
      .channel('partner_law_firms_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'partner_law_firms'
        },
        (payload) => {
          fetchFirms();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  useEffect(() => {
    filterFirms();
  }, [firms, searchTerm, categoryFilter]);

  const fetchFirms = async () => {
    try {
      const { data, error } = await supabase
        .from('partner_law_firms')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setFirms(data || []);
    } catch (error: any) {
    } finally {
      setLoading(false);
    }
  };

  const filterFirms = () => {
    let filtered = firms;

    if (categoryFilter !== 'all') {
      filtered = filtered.filter(f => f.category === categoryFilter);
    }

    if (searchTerm) {
      filtered = filtered.filter(f =>
        f.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        f.city?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        f.country?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    setFilteredFirms(filtered);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      if (editingFirm) {
        const { error } = await supabase
          .from('partner_law_firms')
          .update({
            ...formData,
            updated_at: new Date().toISOString()
          })
          .eq('id', editingFirm.id);

        if (error) throw error;
        alert('Cabinet mis à jour avec succès');
      } else {
        const { error } = await supabase
          .from('partner_law_firms')
          .insert([formData]);

        if (error) throw error;
        alert('Cabinet créé avec succès');
      }

      resetForm();
      fetchFirms();
    } catch (error: any) {
      alert(error.message);
    }
  };

  const handleEdit = (firm: any) => {
    setEditingFirm(firm);
    setFormData({
      name: firm.name || '',
      description: firm.description || '',
      category: firm.category || 'legal',
      specialties: firm.specialties || [],
      address: firm.address || '',
      city: firm.city || '',
      country: firm.country || 'Guinée',
      phone: firm.phone || '',
      email: firm.email || '',
      website: firm.website || '',
      logo_url: firm.logo_url || '',
      is_verified: firm.is_verified || false,
      rating: firm.rating || 0
    });
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer ce cabinet ?')) return;

    try {
      const { error } = await supabase
        .from('partner_law_firms')
        .delete()
        .eq('id', id);

      if (error) throw error;
      alert('Cabinet supprimé avec succès');
      fetchFirms();
    } catch (error: any) {
      alert(error.message);
    }
  };

  const toggleVerification = async (firm: any) => {
    try {
      const { error } = await supabase
        .from('partner_law_firms')
        .update({ is_verified: !firm.is_verified })
        .eq('id', firm.id);

      if (error) throw error;
      fetchFirms();
    } catch (error: any) {
      alert(error.message);
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      category: 'legal',
      specialties: [],
      address: '',
      city: '',
      country: 'Guinée',
      phone: '',
      email: '',
      website: '',
      logo_url: '',
      is_verified: false,
      rating: 0
    });
    setEditingFirm(null);
    setShowForm(false);
  };

  const toggleSpecialty = (specialty: string) => {
    setFormData(prev => ({
      ...prev,
      specialties: prev.specialties.includes(specialty)
        ? prev.specialties.filter(s => s !== specialty)
        : [...prev.specialties, specialty]
    }));
  };

  if (loading) {
    return <div className="flex items-center justify-center h-64"><div className="text-gray-500">Chargement...</div></div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Cabinets Partenaires</h2>
          <p className="text-gray-600 mt-1">Gérer le réseau de cabinets juridiques vérifiés</p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg flex items-center gap-2 font-medium"
        >
          <Plus size={20} />
          Ajouter un cabinet
        </button>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <div className="flex flex-col md:flex-row items-start md:items-center gap-4 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="Rechercher un cabinet..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setCategoryFilter('all')}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                categoryFilter === 'all'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Tous
            </button>
            {categories.map(cat => (
              <button
                key={cat.value}
                onClick={() => setCategoryFilter(cat.value)}
                className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                  categoryFilter === cat.value
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-4 text-sm whitespace-nowrap">
            <span className="text-gray-600">Total: <strong>{firms.length}</strong></span>
            <span className="text-green-600">Vérifiés: <strong>{firms.filter(f => f.is_verified).length}</strong></span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left py-3 px-4 font-semibold text-gray-700">Cabinet</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-700">Catégorie</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-700">Localisation</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-700">Contact</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-700">Spécialités</th>
                <th className="text-center py-3 px-4 font-semibold text-gray-700">Note</th>
                <th className="text-center py-3 px-4 font-semibold text-gray-700">Statut</th>
                <th className="text-right py-3 px-4 font-semibold text-gray-700">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredFirms.map(firm => (
                <tr key={firm.id} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="py-4 px-4">
                    <div className="flex items-center gap-3">
                      {firm.logo_url ? (
                        <img src={firm.logo_url} alt={firm.name} className="w-10 h-10 rounded-lg object-cover" />
                      ) : (
                        <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                          <Building2 size={20} className="text-blue-600" />
                        </div>
                      )}
                      <div>
                        <div className="font-medium text-gray-900">{firm.name}</div>
                        {firm.description && (
                          <div className="text-xs text-gray-500 line-clamp-1">{firm.description}</div>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="py-4 px-4">
                    <span className={`inline-flex px-3 py-1 rounded-full text-xs font-medium ${
                      firm.category === 'legal' ? 'bg-blue-100 text-blue-700' :
                      firm.category === 'accounting' ? 'bg-green-100 text-green-700' :
                      firm.category === 'communication' ? 'bg-orange-100 text-orange-700' :
                      'bg-gray-100 text-gray-700'
                    }`}>
                      {categories.find(c => c.value === firm.category)?.label || 'Juridique'}
                    </span>
                  </td>
                  <td className="py-4 px-4">
                    <div className="text-sm">
                      <div className="font-medium text-gray-900">{firm.city}</div>
                      <div className="text-gray-500">{firm.country}</div>
                    </div>
                  </td>
                  <td className="py-4 px-4">
                    <div className="text-sm space-y-1">
                      {firm.email && (
                        <div className="flex items-center gap-1 text-gray-600">
                          <Mail size={12} />
                          <span className="truncate max-w-[150px]">{firm.email}</span>
                        </div>
                      )}
                      {firm.phone && (
                        <div className="flex items-center gap-1 text-gray-600">
                          <Phone size={12} />
                          <span>{firm.phone}</span>
                        </div>
                      )}
                    </div>
                  </td>
                  <td className="py-4 px-4">
                    <div className="flex flex-wrap gap-1">
                      {firm.specialties?.slice(0, 2).map((spec: string, index: number) => (
                        <span
                          key={index}
                          className="text-xs px-2 py-1 bg-blue-50 text-blue-700 rounded"
                        >
                          {spec}
                        </span>
                      ))}
                      {firm.specialties?.length > 2 && (
                        <span className="text-xs px-2 py-1 bg-gray-100 text-gray-600 rounded">
                          +{firm.specialties.length - 2}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="py-4 px-4 text-center">
                    <div className="flex items-center justify-center gap-1">
                      <Star size={14} className={firm.rating > 0 ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'} />
                      <span className="text-sm font-medium">{firm.rating?.toFixed(1) || '0.0'}</span>
                    </div>
                  </td>
                  <td className="py-4 px-4 text-center">
                    <button
                      onClick={() => toggleVerification(firm)}
                      className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium ${
                        firm.is_verified
                          ? 'bg-green-100 text-green-700 hover:bg-green-200'
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      }`}
                    >
                      {firm.is_verified ? (
                        <>
                          <CheckCircle size={12} />
                          Vérifié
                        </>
                      ) : (
                        <>
                          <XCircle size={12} />
                          Non vérifié
                        </>
                      )}
                    </button>
                  </td>
                  <td className="py-4 px-4">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => setSelectedFirm(firm)}
                        className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg"
                        title="Voir"
                      >
                        👁️
                      </button>
                      <button
                        onClick={() => handleEdit(firm)}
                        className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg"
                        title="Modifier"
                      >
                        <Edit2 size={16} />
                      </button>
                      <button
                        onClick={() => handleDelete(firm.id)}
                        className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                        title="Supprimer"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {filteredFirms.length === 0 && (
            <div className="text-center py-12">
              <Building2 size={48} className="mx-auto text-gray-400 mb-3" />
              <p className="text-gray-600">Aucun cabinet trouvé</p>
            </div>
          )}
        </div>
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col">
            <div className="flex justify-between items-center p-6 border-b border-gray-200">
              <h3 className="text-xl font-bold text-gray-900">
                {editingFirm ? 'Modifier le cabinet' : 'Ajouter un cabinet'}
              </h3>
              <button
                onClick={resetForm}
                className="p-2 hover:bg-gray-100 rounded-lg"
              >
                <X size={24} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 overflow-y-auto flex-1">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Nom du cabinet <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Catégorie <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value, specialties: [] })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    required
                  >
                    {categories.map(cat => (
                      <option key={cat.value} value={cat.value}>{cat.label}</option>
                    ))}
                  </select>
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Description
                  </label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    rows={3}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Ville
                  </label>
                  <input
                    type="text"
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Pays
                  </label>
                  <select
                    value={formData.country}
                    onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  >
                    {countries.map(country => (
                      <option key={country} value={country}>{country}</option>
                    ))}
                  </select>
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Adresse complète
                  </label>
                  <input
                    type="text"
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Téléphone
                  </label>
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Email
                  </label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Site web
                  </label>
                  <input
                    type="url"
                    value={formData.website}
                    onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                    placeholder="https://..."
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    URL du logo
                  </label>
                  <input
                    type="url"
                    value={formData.logo_url}
                    onChange={(e) => setFormData({ ...formData, logo_url: e.target.value })}
                    placeholder="https://..."
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Note (0-5)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="5"
                    step="0.1"
                    value={formData.rating}
                    onChange={(e) => setFormData({ ...formData, rating: parseFloat(e.target.value) || 0 })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="is_verified"
                    checked={formData.is_verified}
                    onChange={(e) => setFormData({ ...formData, is_verified: e.target.checked })}
                    className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                  />
                  <label htmlFor="is_verified" className="text-sm font-medium text-gray-700">
                    Cabinet vérifié
                  </label>
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-3">
                    Spécialités
                  </label>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                    {getSpecialtiesList().map(specialty => (
                      <label
                        key={specialty}
                        className={`flex items-center gap-2 px-3 py-2 border rounded-lg cursor-pointer transition-colors ${
                          formData.specialties.includes(specialty)
                            ? 'bg-blue-50 border-blue-500 text-blue-700'
                            : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={formData.specialties.includes(specialty)}
                          onChange={() => toggleSpecialty(specialty)}
                          className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                        />
                        <span className="text-sm">{specialty}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            </form>

            <div className="p-6 border-t border-gray-200 flex gap-3">
              <button
                type="button"
                onClick={handleSubmit}
                className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium"
              >
                {editingFirm ? 'Mettre à jour' : 'Créer'}
              </button>
              <button
                type="button"
                onClick={resetForm}
                className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg font-medium"
              >
                Annuler
              </button>
            </div>
          </div>
        </div>
      )}

      {selectedFirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-3xl w-full max-h-[90vh] overflow-hidden flex flex-col">
            <div className="bg-gradient-to-br from-blue-500 to-blue-600 p-8 text-white">
              <div className="flex items-start justify-between mb-6">
                <div className="flex items-center gap-4">
                  {selectedFirm.logo_url ? (
                    <img src={selectedFirm.logo_url} alt={selectedFirm.name} className="w-16 h-16 rounded-lg bg-white" />
                  ) : (
                    <div className="p-4 bg-white/20 rounded-lg">
                      <Building2 size={32} />
                    </div>
                  )}
                  <div>
                    <h3 className="text-2xl font-bold mb-2">{selectedFirm.name}</h3>
                    <div className="flex items-center gap-3 mb-1">
                      <MapPin size={16} />
                      <span>{selectedFirm.city}, {selectedFirm.country}</span>
                    </div>
                    <div>
                      <span className={`inline-flex px-3 py-1 rounded-full text-xs font-medium ${
                        selectedFirm.category === 'legal' ? 'bg-blue-500/20 text-white' :
                        selectedFirm.category === 'accounting' ? 'bg-green-500/20 text-white' :
                        selectedFirm.category === 'communication' ? 'bg-orange-500/20 text-white' :
                        'bg-white/20 text-white'
                      }`}>
                        {categories.find(c => c.value === selectedFirm.category)?.label || 'Juridique'}
                      </span>
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedFirm(null)}
                  className="p-2 hover:bg-white/20 rounded-lg transition-colors"
                >
                  <X size={24} />
                </button>
              </div>

              <div className="flex items-center gap-4">
                {selectedFirm.rating > 0 && (
                  <div className="flex items-center gap-2 bg-white/20 px-4 py-2 rounded-lg">
                    <Star size={18} className="fill-yellow-300 text-yellow-300" />
                    <span className="font-medium">{selectedFirm.rating.toFixed(1)} / 5</span>
                  </div>
                )}
                {selectedFirm.is_verified && (
                  <div className="flex items-center gap-2 bg-green-500/30 px-4 py-2 rounded-lg">
                    <CheckCircle size={18} />
                    <span className="font-medium">Vérifié</span>
                  </div>
                )}
              </div>
            </div>

            <div className="p-8 overflow-y-auto flex-1">
              {selectedFirm.description && (
                <div className="mb-6">
                  <h4 className="font-semibold text-gray-900 mb-2">À propos</h4>
                  <p className="text-gray-700">{selectedFirm.description}</p>
                </div>
              )}

              {selectedFirm.specialties && selectedFirm.specialties.length > 0 && (
                <div className="mb-6">
                  <h4 className="font-semibold text-gray-900 mb-3">Domaines d'expertise</h4>
                  <div className="flex flex-wrap gap-2">
                    {selectedFirm.specialties.map((spec: string, index: number) => (
                      <span
                        key={index}
                        className="px-3 py-2 bg-blue-50 text-blue-700 rounded-lg text-sm font-medium"
                      >
                        {spec}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-4 pt-6 border-t border-gray-200">
                <h4 className="font-semibold text-gray-900">Coordonnées</h4>

                {selectedFirm.address && (
                  <div className="flex items-start gap-3">
                    <MapPin size={20} className="text-gray-400 mt-0.5" />
                    <div>
                      <p className="text-sm text-gray-600">Adresse</p>
                      <p className="text-gray-900">{selectedFirm.address}</p>
                    </div>
                  </div>
                )}

                {selectedFirm.phone && (
                  <div className="flex items-start gap-3">
                    <Phone size={20} className="text-gray-400 mt-0.5" />
                    <div>
                      <p className="text-sm text-gray-600">Téléphone</p>
                      <a href={`tel:${selectedFirm.phone}`} className="text-blue-600 hover:underline">
                        {selectedFirm.phone}
                      </a>
                    </div>
                  </div>
                )}

                {selectedFirm.email && (
                  <div className="flex items-start gap-3">
                    <Mail size={20} className="text-gray-400 mt-0.5" />
                    <div>
                      <p className="text-sm text-gray-600">Email</p>
                      <a href={`mailto:${selectedFirm.email}`} className="text-blue-600 hover:underline">
                        {selectedFirm.email}
                      </a>
                    </div>
                  </div>
                )}

                {selectedFirm.website && (
                  <div className="flex items-start gap-3">
                    <Globe size={20} className="text-gray-400 mt-0.5" />
                    <div>
                      <p className="text-sm text-gray-600">Site web</p>
                      <a
                        href={selectedFirm.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:underline"
                      >
                        {selectedFirm.website}
                      </a>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="p-6 border-t border-gray-200 flex gap-3">
              <button
                onClick={() => {
                  setSelectedFirm(null);
                  handleEdit(selectedFirm);
                }}
                className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium"
              >
                Modifier
              </button>
              <button
                onClick={() => setSelectedFirm(null)}
                className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg font-medium"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
