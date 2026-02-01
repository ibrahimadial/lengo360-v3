import { useState, useEffect } from 'react';
import { Search, Users, UserPlus, Edit, Trash2, Shield, X, Ban, CheckCircle } from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface PlatformAdmin {
  id: string;
  username: string;
  email: string;
  full_name: string;
  role: string;
  is_active: boolean;
  last_login: string | null;
  created_at: string;
  phone?: string;
  photo_url?: string;
  availability?: string;
  bio?: string;
}

interface AdminFormData {
  username: string;
  password: string;
  email: string;
  full_name: string;
  role: string;
  phone?: string;
  photo_url?: string;
  availability?: string;
  bio?: string;
}

export default function UsersManager() {
  const [admins, setAdmins] = useState<PlatformAdmin[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingAdmin, setEditingAdmin] = useState<PlatformAdmin | null>(null);
  const [formData, setFormData] = useState<AdminFormData>({
    username: '',
    password: '',
    email: '',
    full_name: '',
    role: 'support'
  });

  useEffect(() => {
    loadAdmins();
  }, []);

  const loadAdmins = async () => {
    try {
      const adminData = sessionStorage.getItem('portal_admin');
      if (!adminData) {
        setLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from('platform_admins')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;

      setAdmins(data || []);
    } catch (error) {
      console.error('Erreur lors du chargement des admins:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredAdmins = admins.filter(admin =>
    admin.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    admin.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    admin.username.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleOpenModal = (admin?: PlatformAdmin) => {
    if (admin) {
      setEditingAdmin(admin);
      setFormData({
        username: admin.username,
        password: '',
        email: admin.email,
        full_name: admin.full_name,
        role: admin.role,
        phone: admin.phone || '',
        photo_url: admin.photo_url || '',
        availability: admin.availability || 'Disponible',
        bio: admin.bio || ''
      });
    } else {
      setEditingAdmin(null);
      setFormData({
        username: '',
        password: '',
        email: '',
        full_name: '',
        role: 'support',
        phone: '',
        photo_url: '',
        availability: 'Disponible',
        bio: ''
      });
    }
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingAdmin(null);
    setFormData({
      username: '',
      password: '',
      email: '',
      full_name: '',
      role: 'support',
      phone: '',
      photo_url: '',
      availability: 'Disponible',
      bio: ''
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const adminData = sessionStorage.getItem('portal_admin');
      if (!adminData) return;

      if (editingAdmin) {
        // Mise à jour
        const updateData: any = {
          full_name: formData.full_name,
          email: formData.email,
          role: formData.role
        };

        // Si mot de passe fourni, on doit le hasher
        if (formData.password) {
          // Appeler une edge function pour hasher le mot de passe
          const response = await fetch(
            `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/admin-reset-password`,
            {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`
              },
              body: JSON.stringify({
                admin_id: editingAdmin.id,
                new_password: formData.password
              })
            }
          );

          if (!response.ok) {
            throw new Error('Erreur lors de la mise à jour du mot de passe');
          }
        }

        const { error } = await supabase
          .from('platform_admins')
          .update(updateData)
          .eq('id', editingAdmin.id);

        if (error) throw error;

        alert('Administrateur mis à jour avec succès');
      } else {
        // Création - doit passer par une edge function pour hasher le mot de passe
        const response = await fetch(
          `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/create-app-user`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`
            },
            body: JSON.stringify({
              type: 'portal_admin',
              username: formData.username,
              password: formData.password,
              email: formData.email,
              full_name: formData.full_name,
              role: formData.role
            })
          }
        );

        const data = await response.json();

        if (!response.ok || data.error) {
          throw new Error(data.error || 'Erreur lors de la création');
        }

        alert('Administrateur créé avec succès');
      }

      handleCloseModal();
      loadAdmins();
    } catch (error: any) {
      alert('Erreur: ' + (error.message || 'Une erreur est survenue'));
    }
  };

  const handleToggleStatus = async (adminId: string, currentStatus: boolean) => {
    if (!confirm(`Voulez-vous vraiment ${currentStatus ? 'désactiver' : 'activer'} cet administrateur ?`)) {
      return;
    }

    try {
      const adminData = sessionStorage.getItem('portal_admin');
      if (!adminData) return;

      const { error } = await supabase
        .from('platform_admins')
        .update({ is_active: !currentStatus })
        .eq('id', adminId);

      if (error) throw error;

      alert('Statut mis à jour avec succès');
      loadAdmins();
    } catch (error: any) {
      alert('Erreur: ' + (error.message || 'Erreur lors de la mise à jour du statut'));
    }
  };

  const handleDelete = async (adminId: string, adminUsername: string) => {
    if (!confirm(`Voulez-vous vraiment supprimer l'administrateur "${adminUsername}" ?\n\nCette action est irréversible.`)) {
      return;
    }

    try {
      const adminData = sessionStorage.getItem('portal_admin');
      if (!adminData) return;

      const { error } = await supabase
        .from('platform_admins')
        .delete()
        .eq('id', adminId);

      if (error) throw error;

      alert('Administrateur supprimé avec succès');
      loadAdmins();
    } catch (error: any) {
      alert('Erreur: ' + (error.message || 'Erreur lors de la suppression'));
    }
  };

  const getRoleBadge = (role: string) => {
    const badges = {
      'super_admin': { label: 'Super Admin', class: 'bg-purple-100 text-purple-800' },
      'admin': { label: 'Admin', class: 'bg-blue-100 text-blue-800' },
      'finance': { label: 'Finance', class: 'bg-emerald-100 text-emerald-800' },
      'account_manager': { label: 'Gestionnaire VIP', class: 'bg-amber-100 text-amber-800' },
      'support': { label: 'Support', class: 'bg-green-100 text-green-800' }
    };
    return badges[role as keyof typeof badges] || badges.support;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Rechercher un administrateur..."
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
        <button
          onClick={() => handleOpenModal()}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          <UserPlus size={20} />
          Ajouter un admin
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                  Administrateur
                </th>
                <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                  Identifiant
                </th>
                <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                  Email
                </th>
                <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                  Rôle
                </th>
                <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                  Statut
                </th>
                <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                  Dernière connexion
                </th>
                <th className="px-6 py-3 text-right text-xs font-bold text-gray-700 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {filteredAdmins.map((admin) => {
                const roleBadge = getRoleBadge(admin.role);
                return (
                  <tr key={admin.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center">
                          <span className="text-white font-bold text-sm">
                            {admin.full_name.charAt(0).toUpperCase()}
                          </span>
                        </div>
                        <div>
                          <p className="font-semibold text-gray-900">{admin.full_name}</p>
                          <p className="text-sm text-gray-500">
                            Créé le {new Date(admin.created_at).toLocaleDateString('fr-FR')}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="font-mono text-sm text-gray-700">{admin.username}</span>
                    </td>
                    <td className="px-6 py-4 text-gray-600">{admin.email}</td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium ${roleBadge.class}`}>
                        <Shield size={12} />
                        {roleBadge.label}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      {admin.is_active ? (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                          Actif
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                          Inactif
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {admin.last_login
                        ? new Date(admin.last_login).toLocaleString('fr-FR', {
                            day: '2-digit',
                            month: '2-digit',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                            timeZone: 'UTC'
                          }) + ' UTC'
                        : 'Jamais'}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleOpenModal(admin)}
                          className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                          title="Modifier"
                        >
                          <Edit size={16} />
                        </button>
                        <button
                          onClick={() => handleToggleStatus(admin.id, admin.is_active)}
                          className={`p-2 rounded-lg transition-colors ${
                            admin.is_active
                              ? 'text-orange-600 hover:bg-orange-50'
                              : 'text-green-600 hover:bg-green-50'
                          }`}
                          title={admin.is_active ? 'Désactiver' : 'Activer'}
                        >
                          {admin.is_active ? <Ban size={16} /> : <CheckCircle size={16} />}
                        </button>
                        <button
                          onClick={() => handleDelete(admin.id, admin.username)}
                          className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          title="Supprimer"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {filteredAdmins.length === 0 && (
          <div className="text-center py-12">
            <Users className="mx-auto text-gray-400 mb-3" size={48} />
            <p className="text-gray-600">Aucun administrateur trouvé</p>
          </div>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full my-8 max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between p-4 sm:p-6 border-b border-gray-200 flex-shrink-0">
              <h3 className="text-lg sm:text-xl font-bold text-gray-900">
                {editingAdmin ? 'Modifier l\'administrateur' : 'Nouvel administrateur'}
              </h3>
              <button
                onClick={handleCloseModal}
                className="text-gray-500 hover:text-gray-700"
              >
                <X size={24} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
              <div className="p-4 sm:p-6 space-y-3 sm:space-y-4 overflow-y-auto flex-1">
              <div>
                <label className="block text-xs sm:text-sm font-semibold text-gray-700 mb-1.5">
                  Nom complet *
                </label>
                <input
                  type="text"
                  required
                  value={formData.full_name}
                  onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Ex: Jean Dupont"
                />
              </div>

              <div>
                <label className="block text-xs sm:text-sm font-semibold text-gray-700 mb-1.5">
                  Identifiant de connexion *
                </label>
                <input
                  type="text"
                  required
                  value={formData.username}
                  onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Ex: jdupont"
                  disabled={!!editingAdmin}
                />
                {editingAdmin && (
                  <p className="text-xs text-gray-500 mt-1">L'identifiant ne peut pas être modifié</p>
                )}
              </div>

              <div>
                <label className="block text-xs sm:text-sm font-semibold text-gray-700 mb-1.5">
                  Email *
                </label>
                <input
                  type="email"
                  required
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Ex: jean.dupont@lengo360.com"
                />
              </div>

              <div>
                <label className="block text-xs sm:text-sm font-semibold text-gray-700 mb-1.5">
                  Mot de passe {editingAdmin ? '(laisser vide pour ne pas changer)' : '*'}
                </label>
                <input
                  type="password"
                  required={!editingAdmin}
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="••••••••"
                  minLength={8}
                />
                {!editingAdmin && (
                  <p className="text-xs text-gray-500 mt-1">Minimum 8 caractères</p>
                )}
              </div>

              <div>
                <label className="block text-xs sm:text-sm font-semibold text-gray-700 mb-1.5">
                  Rôle *
                </label>
                <select
                  required
                  value={formData.role}
                  onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="support">Support</option>
                  <option value="account_manager">Gestionnaire VIP</option>
                  <option value="finance">Finance</option>
                  <option value="admin">Admin</option>
                  <option value="super_admin">Super Admin</option>
                </select>
              </div>

              {formData.role === 'account_manager' && (
                <>
                  <div>
                    <label className="block text-xs sm:text-sm font-semibold text-gray-700 mb-1.5">
                      Téléphone *
                    </label>
                    <input
                      type="tel"
                      required
                      value={formData.phone || ''}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="Ex: +225 07 00 00 00 00"
                    />
                  </div>

                  <div>
                    <label className="block text-xs sm:text-sm font-semibold text-gray-700 mb-1.5">
                      Disponibilité
                    </label>
                    <select
                      value={formData.availability || 'Disponible'}
                      onChange={(e) => setFormData({ ...formData, availability: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      <option value="Disponible">Disponible</option>
                      <option value="En réunion">En réunion</option>
                      <option value="Absent(e)">Absent(e)</option>
                      <option value="En congé">En congé</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs sm:text-sm font-semibold text-gray-700 mb-1.5">
                      Photo (URL)
                    </label>
                    <input
                      type="url"
                      value={formData.photo_url || ''}
                      onChange={(e) => setFormData({ ...formData, photo_url: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="https://..."
                    />
                  </div>

                  <div>
                    <label className="block text-xs sm:text-sm font-semibold text-gray-700 mb-1.5">
                      Biographie
                    </label>
                    <textarea
                      value={formData.bio || ''}
                      onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="Présentez brièvement le gestionnaire..."
                      rows={3}
                    />
                  </div>
                </>
              )}
              </div>

              <div className="flex gap-3 p-4 sm:p-6 border-t border-gray-200 flex-shrink-0">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-semibold"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-semibold"
                >
                  {editingAdmin ? 'Mettre à jour' : 'Créer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
