import { useState, useEffect } from 'react';
import { Building, Edit2, Eye, Key, Mail, MoreVertical, Phone, Power, RefreshCw, Save, Shield, Trash2, User, UserPlus, Users, X } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';

interface User {
  id: string;
  email: string;
  full_name: string;
  phone: string;
  department_id: string;
  role_id: string;
  is_active: boolean;
  is_admin: boolean;
  is_superadmin: boolean;
  last_login: string;
  has_auth_account: boolean;
  department?: { name: string };
  role?: { name: string; is_admin: boolean };
}

interface Department {
  id: string;
  name: string;
  description: string;
}

interface Role {
  id: string;
  name: string;
  description: string;
  is_admin: boolean;
}

export default function UserManager() {
  const { user } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentUserCompanyId, setCurrentUserCompanyId] = useState<string>('');
  const [showResetPasswordModal, setShowResetPasswordModal] = useState(false);
  const [resetPasswordUserId, setResetPasswordUserId] = useState<string | null>(null);
  const [resetPasswordMethod, setResetPasswordMethod] = useState<'email' | 'sms' | 'both'>('email');
  const [openDropdownId, setOpenDropdownId] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    email: '',
    first_name: '',
    last_name: '',
    phone: '',
    department_id: '',
    role_id: '',
    is_active: true,
    is_admin: false,
    is_superadmin: false
  });

  useEffect(() => {
    loadData();
  }, [user]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (!target.closest('.relative')) {
        setOpenDropdownId(null);
      }
    };

    if (openDropdownId) {
      document.addEventListener('click', handleClickOutside);
      return () => document.removeEventListener('click', handleClickOutside);
    }
  }, [openDropdownId]);

  const loadData = async () => {
    if (!user) return;

    setLoading(true);
    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .single();

      if (!profile) return;
      setCurrentUserCompanyId(profile.company_id);

      await Promise.all([
        loadUsers(profile.company_id),
        loadDepartments(profile.company_id),
        loadRoles(profile.company_id)
      ]);
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  const loadUsers = async (companyId: string) => {
    
    const { data, error } = await supabase
      .from('user_profiles_with_email')
      .select('*')
      .eq('company_id', companyId)
      .order('full_name');

    if (!error && data) {
      
      // Transformer les données pour utiliser role_data et department_data
      const usersWithRelations = data.map((user: any) => ({
        ...user,
        role: user.role_data && Object.keys(user.role_data).length > 0 ? user.role_data : undefined,
        department: user.department_data && Object.keys(user.department_data).length > 0 ? user.department_data : undefined
      }));

      
      setUsers(usersWithRelations);
    } else if (error) {
          }
  };

  const loadDepartments = async (companyId: string) => {
    const { data, error } = await supabase
      .from('departments')
      .select('*')
      .eq('company_id', companyId)
      .eq('active', true)
      .order('name');

    if (!error && data) {
      setDepartments(data);
    }
  };

  const loadRoles = async (companyId: string) => {
    const { data, error } = await supabase
      .from('roles')
      .select('*')
      .eq('company_id', companyId)
      .order('name');

    if (!error && data) {
      setRoles(data);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (editingUser) {
      
      const updateData = {
        first_name: formData.first_name,
        last_name: formData.last_name,
        phone: formData.phone,
        department_id: formData.department_id || null,
        role_id: formData.role_id || null,
        is_active: formData.is_active,
        is_admin: formData.is_admin,
        is_superadmin: formData.is_superadmin
      };

      
      const { data, error } = await supabase
        .from('profiles')
        .update(updateData)
        .eq('id', editingUser.id)
        .select();

      if (error) {
                alert('Erreur lors de la mise à jour: ' + error.message);
      } else {
                await loadUsers(currentUserCompanyId);
        resetForm();
      }
    } else {
      try {
        const response = await fetch(
          `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/create-app-user`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
            },
            body: JSON.stringify({
              email: formData.email,
              first_name: formData.first_name,
              last_name: formData.last_name,
              phone: formData.phone,
              company_id: currentUserCompanyId,
              department_id: formData.department_id || null,
              role_id: formData.role_id || null,
              is_active: formData.is_active,
              requesting_user_id: user?.id
            }),
          }
        );

        const data = await response.json();

        if (!response.ok || data.error) {
          alert('Erreur: ' + (data.error || 'Une erreur est survenue'));
          return;
        }

        if (data.temp_password) {
          const message = `✅ Utilisateur créé avec succès!\n\n` +
            `📧 Email: ${data.user.email}\n` +
            `🔑 Mot de passe temporaire: ${data.temp_password}\n\n` +
            `⚠️ IMPORTANT: Communiquez ce mot de passe temporaire à l'utilisateur de manière sécurisée.\n` +
            `L'utilisateur devra changer ce mot de passe lors de sa première connexion.`;

          alert(message);

          navigator.clipboard.writeText(data.temp_password).then(() => {
          }).catch(() => {
          });
        } else {
          alert('Utilisateur créé avec succès');
        }

        await loadUsers(currentUserCompanyId);
        resetForm();
      } catch (error: any) {
        alert('Erreur lors de la création de l\'utilisateur');
      }
    }
  };

  const handleEdit = (user: User) => {
    
    setEditingUser(user);
    const nameParts = (user.full_name || '').split(' ');
    const firstName = nameParts[0] || '';
    const lastName = nameParts.slice(1).join(' ') || '';

    const newFormData = {
      email: user.email,
      first_name: firstName,
      last_name: lastName,
      phone: user.phone || '',
      department_id: user.department_id || '',
      role_id: user.role_id || '',
      is_active: user.is_active,
      is_admin: user.is_admin || false,
      is_superadmin: user.is_superadmin || false
    };

    
    setFormData(newFormData);
    setShowForm(true);
  };

  const handleToggleActive = async (userId: string, currentStatus: boolean) => {
    if (!currentStatus) {
      if (!confirm('Voulez-vous activer cet utilisateur ? Un mot de passe temporaire sera généré automatiquement et envoyé par SMS.')) {
        return;
      }

      try {
        const response = await fetch(
          `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/activate-user-account`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
            },
            body: JSON.stringify({
              user_id: userId
            }),
          }
        );

        const data = await response.json();

        if (!response.ok || data.status === 'error') {
          alert('Erreur: ' + (data.message || 'Une erreur est survenue'));
          return;
        }

        alert(data.sms_sent
          ? 'Utilisateur activé avec succès. Un mot de passe temporaire a été généré et envoyé par SMS.'
          : 'Utilisateur activé avec succès. SMS non envoyé (vérifiez la configuration SMS).'
        );
        await loadUsers(currentUserCompanyId);
      } catch (error: any) {
        alert('Erreur lors de l\'activation de l\'utilisateur');
      }
    } else {
      const { error } = await supabase
        .from('profiles')
        .update({ is_active: false })
        .eq('id', userId);

      if (!error) {
        await loadUsers(currentUserCompanyId);
      }
    }
  };

  const handleResetProfile = async (userId: string) => {
    if (!confirm('Êtes-vous sûr de vouloir réinitialiser ce profil ? Le compte auth sera supprimé mais le profil sera conservé.')) return;

    try {
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/delete-app-user`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
          },
          body: JSON.stringify({
            user_id: userId,
            requesting_user_id: user?.id
          }),
        }
      );

      const data = await response.json();

      if (!response.ok || data.error) {
        alert('Erreur: ' + (data.error || 'Une erreur est survenue'));
        return;
      }

      alert('Profil réinitialisé avec succès. L\'utilisateur peut maintenant recréer son compte.');
      setOpenDropdownId(null);
      await loadUsers(currentUserCompanyId);
    } catch (error: any) {
      alert('Erreur lors de la réinitialisation du profil');
    }
  };

  const handleDelete = async (userId: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer cet utilisateur ?')) return;

    try {
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/delete-app-user`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
          },
          body: JSON.stringify({
            user_id: userId,
            requesting_user_id: user?.id
          }),
        }
      );

      const data = await response.json();

      if (!response.ok || data.error) {
        alert('Erreur: ' + (data.error || 'Une erreur est survenue'));
        return;
      }

      setUsers(prevUsers => prevUsers.filter(u => u.id !== userId));
      alert('Utilisateur supprimé avec succès');
      setOpenDropdownId(null);
      await loadUsers(currentUserCompanyId);
    } catch (error: any) {
      alert('Erreur lors de la suppression de l\'utilisateur');
    }
  };

  const handleResetPassword = async () => {
    if (!resetPasswordUserId) return;

    try {
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/reset-user-password`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
          },
          body: JSON.stringify({
            user_id: resetPasswordUserId,
            send_via: resetPasswordMethod
          }),
        }
      );

      const data = await response.json();

      if (!response.ok || data.status === 'error') {
        alert('Erreur: ' + (data.message || 'Une erreur est survenue'));
        return;
      }

      let message = 'Mot de passe réinitialisé avec succès.\n\n';

      if (resetPasswordMethod === 'email' || resetPasswordMethod === 'both') {
        if (data.email_sent) {
          message += '✅ Email envoyé avec succès\n';
        } else if (data.email_error) {
          message += `❌ Email: ${data.email_error}\n`;
        }
      }

      if (resetPasswordMethod === 'sms' || resetPasswordMethod === 'both') {
        if (data.sms_sent) {
          message += '✅ SMS envoyé avec succès\n';
        } else if (data.sms_error) {
          message += `❌ SMS: ${data.sms_error}\n`;
        }
      }

      alert(message);
      setShowResetPasswordModal(false);
      setResetPasswordUserId(null);
    } catch (error: any) {
      alert('Erreur lors de la réinitialisation du mot de passe');
    }
  };

  const openResetPasswordModal = (userId: string) => {
    setResetPasswordUserId(userId);
    setResetPasswordMethod('email');
    setShowResetPasswordModal(true);
  };

  const resetForm = () => {
    setFormData({
      email: '',
      first_name: '',
      last_name: '',
      phone: '',
      department_id: '',
      role_id: '',
      is_active: true,
      is_admin: false,
      is_superadmin: false
    });
    setEditingUser(null);
    setShowForm(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-dark">Gestion des utilisateurs</h2>
          <p className="text-gray-600 mt-1">Gérez les utilisateurs, rôles et permissions</p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2 bg-primary text-white px-4 py-2 rounded-lg hover:bg-primary/90"
        >
          <UserPlus size={20} />
          Nouvel utilisateur
        </button>
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex justify-between items-center">
              <h3 className="text-xl font-semibold text-dark">
                {editingUser ? 'Modifier l\'utilisateur' : 'Nouvel utilisateur'}
              </h3>
              <button onClick={resetForm} className="text-gray-400 hover:text-gray-600">
                <X size={24} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Prénom *
                  </label>
                  <input
                    type="text"
                    value={formData.first_name}
                    onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Nom *
                  </label>
                  <input
                    type="text"
                    value={formData.last_name}
                    onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Email *
                  </label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
                    required
                    disabled={!!editingUser}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Téléphone
                  </label>
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Département
                  </label>
                  <select
                    value={formData.department_id}
                    onChange={(e) => setFormData({ ...formData, department_id: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
                  >
                    <option value="">Aucun département</option>
                    {departments.map(dept => (
                      <option key={dept.id} value={dept.id}>{dept.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Rôle *
                  </label>
                  <select
                    value={formData.role_id}
                    onChange={(e) => setFormData({ ...formData, role_id: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
                    required
                  >
                    <option value="">Sélectionner un rôle</option>
                    {roles.map(role => (
                      <option key={role.id} value={role.id}>
                        {role.name} {role.is_admin ? '(Admin)' : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="is_active"
                    checked={formData.is_active}
                    onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                    className="w-4 h-4 text-primary border-gray-300 rounded focus:ring-primary"
                  />
                  <label htmlFor="is_active" className="text-sm font-medium text-gray-700">
                    Compte actif
                  </label>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="is_admin"
                    checked={formData.is_admin}
                    onChange={(e) => setFormData({ ...formData, is_admin: e.target.checked })}
                    className="w-4 h-4 text-primary border-gray-300 rounded focus:ring-primary"
                  />
                  <label htmlFor="is_admin" className="text-sm font-medium text-gray-700">
                    Administrateur
                  </label>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="is_superadmin"
                    checked={formData.is_superadmin}
                    onChange={(e) => setFormData({ ...formData, is_superadmin: e.target.checked })}
                    className="w-4 h-4 text-primary border-gray-300 rounded focus:ring-primary"
                  />
                  <label htmlFor="is_superadmin" className="text-sm font-medium text-gray-700">
                    Super Administrateur
                  </label>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="flex items-center gap-2 bg-primary text-white px-4 py-2 rounded-lg hover:bg-primary/90"
                >
                  <Save size={20} />
                  {editingUser ? 'Mettre à jour' : 'Créer un compte utilisateur'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showResetPasswordModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full">
            <div className="bg-white border-b border-gray-200 px-6 py-4 flex justify-between items-center">
              <h3 className="text-xl font-semibold text-dark">Réinitialiser le mot de passe</h3>
              <button
                onClick={() => {
                  setShowResetPasswordModal(false);
                  setResetPasswordUserId(null);
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <X size={24} />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <p className="text-gray-600">
                Un nouveau mot de passe sera généré et envoyé à l'utilisateur. Choisissez le mode d'envoi :
              </p>

              <div className="space-y-3">
                <label className="flex items-center gap-3 p-3 border border-gray-200 rounded-lg cursor-pointer hover:bg-gray-50">
                  <input
                    type="radio"
                    name="reset_method"
                    value="email"
                    checked={resetPasswordMethod === 'email'}
                    onChange={(e) => setResetPasswordMethod(e.target.value as 'email')}
                    className="w-4 h-4 text-primary"
                  />
                  <Mail size={20} className="text-blue-600" />
                  <div>
                    <div className="font-medium text-dark">Par Email</div>
                  </div>
                </label>

                <label className="flex items-center gap-3 p-3 border border-gray-200 rounded-lg cursor-pointer hover:bg-gray-50">
                  <input
                    type="radio"
                    name="reset_method"
                    value="sms"
                    checked={resetPasswordMethod === 'sms'}
                    onChange={(e) => setResetPasswordMethod(e.target.value as 'sms')}
                    className="w-4 h-4 text-primary"
                  />
                  <Phone size={20} className="text-green-600" />
                  <div>
                    <div className="font-medium text-dark">Par SMS</div>
                    <div className="text-sm text-gray-500">Via Lengo SMS (si configuré)</div>
                  </div>
                </label>

                <label className="flex items-center gap-3 p-3 border border-gray-200 rounded-lg cursor-pointer hover:bg-gray-50">
                  <input
                    type="radio"
                    name="reset_method"
                    value="both"
                    checked={resetPasswordMethod === 'both'}
                    onChange={(e) => setResetPasswordMethod(e.target.value as 'both')}
                    className="w-4 h-4 text-primary"
                  />
                  <div className="flex gap-1">
                    <Mail size={20} className="text-blue-600" />
                    <Phone size={20} className="text-green-600" />
                  </div>
                  <div>
                    <div className="font-medium text-dark">Email et SMS</div>
                    <div className="text-sm text-gray-500">Envoyer par les deux canaux</div>
                  </div>
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowResetPasswordModal(false);
                    setResetPasswordUserId(null);
                  }}
                  className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
                >
                  Annuler
                </button>
                <button
                  onClick={handleResetPassword}
                  className="flex items-center gap-2 bg-primary text-white px-4 py-2 rounded-lg hover:bg-primary/90"
                >
                  <Key size={20} />
                  Réinitialiser
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Utilisateur
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Contact
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Département
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Rôle
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Statut
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {users.map((userItem) => (
                <tr key={userItem.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
                        <Users size={20} className="text-primary" />
                      </div>
                      <div>
                        <div className="text-sm font-medium text-dark">{userItem.full_name}</div>
                        <div className="text-sm text-gray-500">{userItem.email}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <Phone size={16} />
                      {userItem.phone || 'N/A'}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <Building size={16} />
                      {userItem.department?.name || 'N/A'}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Shield size={16} className={userItem.is_superadmin ? 'text-purple-600' : userItem.is_admin ? 'text-red-600' : 'text-blue-600'} />
                      <span className="text-sm text-gray-600">{userItem.role?.name || 'N/A'}</span>
                      {userItem.is_superadmin && (
                        <span className="text-xs bg-purple-100 text-purple-800 px-2 py-1 rounded font-semibold">Super Admin</span>
                      )}
                      {userItem.is_admin && !userItem.is_superadmin && (
                        <span className="text-xs bg-red-100 text-red-800 px-2 py-1 rounded">Admin</span>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <button
                      onClick={() => handleToggleActive(userItem.id, userItem.is_active)}
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium ${
                        userItem.is_active
                          ? 'bg-green-100 text-green-800'
                          : 'bg-red-100 text-red-800'
                      }`}
                    >
                      <Power size={14} />
                      {userItem.is_active ? 'Actif' : 'Inactif'}
                    </button>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      {userItem.has_auth_account ? (
                        <>
                          <button
                            onClick={() => handleEdit(userItem)}
                            className="p-1 text-blue-600 hover:bg-blue-50 rounded"
                            title="Modifier"
                          >
                            <Edit2 size={18} />
                          </button>
                          <button
                            onClick={() => openResetPasswordModal(userItem.id)}
                            className="p-1 text-orange-600 hover:bg-orange-50 rounded"
                            title="Réinitialiser le mot de passe"
                          >
                            <Key size={18} />
                          </button>
                          <div className="relative">
                            <button
                              onClick={() => setOpenDropdownId(openDropdownId === userItem.id ? null : userItem.id)}
                              className="p-1 text-gray-600 hover:bg-gray-100 rounded"
                              title="Plus d'actions"
                            >
                              <MoreVertical size={18} />
                            </button>
                            {openDropdownId === userItem.id && (
                              <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 z-50">
                                <div className="py-1">
                                  <button
                                    onClick={() => {
                                      handleResetProfile(userItem.id);
                                    }}
                                    className="w-full flex items-center gap-2 px-4 py-2 text-sm text-orange-600 hover:bg-orange-50"
                                  >
                                    <RefreshCw size={16} />
                                    Reset profil
                                  </button>
                                  {userItem.id !== user?.id && (
                                    <button
                                      onClick={() => {
                                        handleDelete(userItem.id);
                                      }}
                                      className="w-full flex items-center gap-2 px-4 py-2 text-sm text-red-600 hover:bg-red-50"
                                    >
                                      <Trash2 size={16} />
                                      Supprimer
                                    </button>
                                  )}
                                </div>
                              </div>
                            )}
                          </div>
                        </>
                      ) : (
                        <button
                          onClick={() => {
                            setEditingUser(null);
                            setFormData({
                              email: userItem.email,
                              first_name: userItem.full_name.split(' ')[0] || '',
                              last_name: userItem.full_name.split(' ').slice(1).join(' ') || '',
                              phone: userItem.phone || '',
                              department_id: userItem.department_id || '',
                              role_id: userItem.role_id || '',
                              is_active: true,
                              is_admin: userItem.is_admin || false,
                              is_superadmin: userItem.is_superadmin || false
                            });
                            setShowForm(true);
                          }}
                          className="flex items-center gap-2 px-3 py-1.5 text-sm text-white bg-green-600 hover:bg-green-700 rounded"
                          title="Créer un compte utilisateur"
                        >
                          <UserPlus size={16} />
                          Créer un compte utilisateur
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {users.length === 0 && (
          <div className="text-center py-12">
            <Users size={48} className="mx-auto text-gray-400 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">Aucun utilisateur</h3>
            <p className="text-gray-500">Commencez par ajouter des utilisateurs à votre équipe</p>
          </div>
        )}
      </div>
    </div>
  );
}
