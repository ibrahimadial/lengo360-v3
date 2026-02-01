import { useState, useEffect } from 'react';
import { User, Mail, Phone, Plus, Edit2, Trash2, X, Save, Search, Filter, UserCheck, UserX, Globe } from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface AccountManager {
  id: string;
  name: string;
  title: string;
  email: string;
  phone: string;
  photo_url: string;
  availability: string;
  bio: string;
  is_active: boolean;
  specialties: string;
  languages: string;
  created_at: string;
  updated_at: string;
}

interface FormData {
  name: string;
  title: string;
  email: string;
  phone: string;
  photo_url: string;
  availability: string;
  bio: string;
  specialties: string;
  languages: string;
}

export default function AccountManagerProfile() {
  const [managers, setManagers] = useState<AccountManager[]>([]);
  const [filteredManagers, setFilteredManagers] = useState<AccountManager[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingManager, setEditingManager] = useState<AccountManager | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'inactive'>('all');
  const [formData, setFormData] = useState<FormData>({
    name: '',
    title: '',
    email: '',
    phone: '',
    photo_url: '',
    availability: 'Disponible',
    bio: '',
    specialties: '',
    languages: 'Français'
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadManagers();
  }, []);

  useEffect(() => {
    filterManagers();
  }, [managers, searchTerm, filterStatus]);

  const loadManagers = async () => {
    try {
      const { data, error } = await supabase
        .from('account_manager_profile')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setManagers(data || []);
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  const filterManagers = () => {
    let filtered = [...managers];

    if (searchTerm) {
      filtered = filtered.filter(m =>
        m.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        m.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        m.title.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (filterStatus !== 'all') {
      filtered = filtered.filter(m =>
        filterStatus === 'active' ? m.is_active : !m.is_active
      );
    }

    setFilteredManagers(filtered);
  };

  const handleOpenModal = (manager?: AccountManager) => {
    if (manager) {
      setEditingManager(manager);
      setFormData({
        name: manager.name,
        title: manager.title,
        email: manager.email,
        phone: manager.phone,
        photo_url: manager.photo_url,
        availability: manager.availability,
        bio: manager.bio,
        specialties: manager.specialties,
        languages: manager.languages
      });
    } else {
      setEditingManager(null);
      setFormData({
        name: '',
        title: '',
        email: '',
        phone: '',
        photo_url: '',
        availability: 'Disponible',
        bio: '',
        specialties: '',
        languages: 'Français'
      });
    }
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingManager(null);
  };

  const handleSave = async () => {
    if (!formData.name || !formData.email || !formData.phone) {
      alert('Veuillez remplir tous les champs obligatoires');
      return;
    }

    setSaving(true);
    try {
      if (editingManager) {
        const { error } = await supabase
          .from('account_manager_profile')
          .update({
            ...formData,
            updated_at: new Date().toISOString()
          })
          .eq('id', editingManager.id);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('account_manager_profile')
          .insert([{ ...formData, is_active: true }]);

        if (error) throw error;
      }

      await loadManagers();
      handleCloseModal();
      alert(editingManager ? 'Gestionnaire mis à jour' : 'Gestionnaire ajouté');
    } catch (error) {
      alert('Erreur lors de la sauvegarde');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (manager: AccountManager) => {
    try {
      const { error } = await supabase
        .from('account_manager_profile')
        .update({ is_active: !manager.is_active })
        .eq('id', manager.id);

      if (error) throw error;
      await loadManagers();
    } catch (error) {
      alert('Erreur lors du changement de statut');
    }
  };

  const handleDelete = async (manager: AccountManager) => {
    if (!confirm(`Êtes-vous sûr de vouloir supprimer ${manager.name} ?`)) {
      return;
    }

    try {
      const { error } = await supabase
        .from('account_manager_profile')
        .delete()
        .eq('id', manager.id);

      if (error) throw error;
      await loadManagers();
      alert('Gestionnaire supprimé');
    } catch (error) {
      alert('Erreur lors de la suppression');
    }
  };

  const getAvailabilityColor = (availability: string) => {
    switch (availability) {
      case 'Disponible':
        return 'bg-green-100 text-green-700 border-green-200';
      case 'Occupé':
        return 'bg-orange-100 text-orange-700 border-orange-200';
      case 'Absent':
        return 'bg-red-100 text-red-700 border-red-200';
      case 'En réunion':
        return 'bg-blue-100 text-blue-700 border-blue-200';
      default:
        return 'bg-gray-100 text-gray-700 border-gray-200';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Chargement...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Gestionnaires de Compte VIP</h1>
          <p className="text-gray-600 mt-1">Gérez votre équipe de support VIP</p>
        </div>
        <button
          onClick={() => handleOpenModal()}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          <Plus size={20} />
          Ajouter un gestionnaire
        </button>
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Rechercher par nom, email ou titre..."
                className="w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Filter size={20} className="text-gray-400" />
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value as any)}
              className="px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="all">Tous</option>
              <option value="active">Actifs</option>
              <option value="inactive">Inactifs</option>
            </select>
          </div>
        </div>

        <div className="mt-4 flex items-center gap-4 text-sm text-gray-600">
          <span className="font-medium">Total: {filteredManagers.length}</span>
          <span>Actifs: {filteredManagers.filter(m => m.is_active).length}</span>
          <span>Inactifs: {filteredManagers.filter(m => !m.is_active).length}</span>
        </div>
      </div>

      {filteredManagers.length === 0 ? (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-12 text-center">
          <User size={48} className="text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">Aucun gestionnaire trouvé</h3>
          <p className="text-gray-600 mb-4">
            {searchTerm || filterStatus !== 'all'
              ? 'Aucun résultat ne correspond à vos critères de recherche'
              : 'Commencez par ajouter votre premier gestionnaire de compte VIP'
            }
          </p>
          {!searchTerm && filterStatus === 'all' && (
            <button
              onClick={() => handleOpenModal()}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              Ajouter un gestionnaire
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {filteredManagers.map((manager) => (
            <div
              key={manager.id}
              className={`bg-white rounded-lg shadow-sm border-2 transition-all ${
                manager.is_active ? 'border-gray-200' : 'border-red-200 opacity-75'
              }`}
            >
              <div className="bg-gradient-to-r from-blue-600 to-blue-700 h-20 rounded-t-lg"></div>

              <div className="p-6 -mt-10">
                <div className="flex items-start gap-4">
                  {manager.photo_url ? (
                    <img
                      src={manager.photo_url}
                      alt={manager.name}
                      className="w-20 h-20 rounded-full border-4 border-white shadow-lg object-cover"
                    />
                  ) : (
                    <div className="w-20 h-20 bg-gradient-to-br from-blue-100 to-blue-200 rounded-full border-4 border-white shadow-lg flex items-center justify-center">
                      <User size={32} className="text-blue-600" />
                    </div>
                  )}

                  <div className="flex-1 mt-8">
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="text-lg font-bold text-gray-900">{manager.name}</h3>
                        <p className="text-sm text-gray-600">{manager.title}</p>
                      </div>
                      <span className={`px-3 py-1 rounded-full text-xs font-medium border ${getAvailabilityColor(manager.availability)}`}>
                        {manager.availability}
                      </span>
                    </div>

                    {!manager.is_active && (
                      <div className="mt-2 px-3 py-1 bg-red-100 text-red-700 rounded text-xs font-medium inline-block">
                        Inactif
                      </div>
                    )}
                  </div>
                </div>

                <p className="text-sm text-gray-700 mt-4 line-clamp-2">{manager.bio}</p>

                <div className="mt-4 space-y-2">
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <Mail size={16} className="text-blue-600" />
                    <span>{manager.email}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <Phone size={16} className="text-green-600" />
                    <span>{manager.phone}</span>
                  </div>
                  {manager.languages && (
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <Globe size={16} className="text-purple-600" />
                      <span>{manager.languages}</span>
                    </div>
                  )}
                </div>

                {manager.specialties && (
                  <div className="mt-4">
                    <p className="text-xs text-gray-500 font-medium mb-2">Spécialités</p>
                    <div className="flex flex-wrap gap-1">
                      {manager.specialties.split(',').map((spec, idx) => (
                        <span
                          key={idx}
                          className="px-2 py-1 bg-blue-50 text-blue-700 rounded text-xs"
                        >
                          {spec.trim()}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div className="mt-6 flex gap-2 pt-4 border-t">
                  <button
                    onClick={() => handleOpenModal(manager)}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    <Edit2 size={16} />
                    Modifier
                  </button>
                  <button
                    onClick={() => handleToggleStatus(manager)}
                    className={`flex items-center justify-center gap-2 px-4 py-2 rounded-lg transition-colors ${
                      manager.is_active
                        ? 'bg-orange-600 text-white hover:bg-orange-700'
                        : 'bg-green-600 text-white hover:bg-green-700'
                    }`}
                  >
                    {manager.is_active ? <UserX size={16} /> : <UserCheck size={16} />}
                  </button>
                  <button
                    onClick={() => handleDelete(manager)}
                    className="flex items-center justify-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b px-6 py-4 flex items-center justify-between">
              <h2 className="text-xl font-bold text-gray-900">
                {editingManager ? 'Modifier le gestionnaire' : 'Nouveau gestionnaire'}
              </h2>
              <button
                onClick={handleCloseModal}
                className="text-gray-400 hover:text-gray-600"
              >
                <X size={24} />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Nom complet *
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Marie-Claire Koné"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Titre *
                  </label>
                  <input
                    type="text"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Gestionnaire de Compte VIP"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Email *
                  </label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="marie.kone@lengo360.com"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Téléphone *
                  </label>
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="+225 07 00 00 00 00"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Disponibilité
                  </label>
                  <select
                    value={formData.availability}
                    onChange={(e) => setFormData({ ...formData, availability: e.target.value })}
                    className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="Disponible">Disponible</option>
                    <option value="Occupé">Occupé</option>
                    <option value="Absent">Absent</option>
                    <option value="En réunion">En réunion</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Langues
                  </label>
                  <input
                    type="text"
                    value={formData.languages}
                    onChange={(e) => setFormData({ ...formData, languages: e.target.value })}
                    className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Français, Anglais"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  URL de la photo
                </label>
                <input
                  type="text"
                  value={formData.photo_url}
                  onChange={(e) => setFormData({ ...formData, photo_url: e.target.value })}
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="https://example.com/photo.jpg"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Spécialités (séparées par des virgules)
                </label>
                <input
                  type="text"
                  value={formData.specialties}
                  onChange={(e) => setFormData({ ...formData, specialties: e.target.value })}
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Comptabilité, CRM, Support technique"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Biographie
                </label>
                <textarea
                  value={formData.bio}
                  onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                  rows={4}
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Expérience et expertise..."
                />
              </div>
            </div>

            <div className="sticky bottom-0 bg-gray-50 px-6 py-4 border-t flex gap-3 justify-end">
              <button
                onClick={handleCloseModal}
                disabled={saving}
                className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50"
              >
                Annuler
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className="flex items-center gap-2 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
              >
                <Save size={20} />
                {saving ? 'Enregistrement...' : 'Enregistrer'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
