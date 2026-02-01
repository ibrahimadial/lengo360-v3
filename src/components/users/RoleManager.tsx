import { useState, useEffect } from 'react';
import { Shield, Plus, Edit2, Trash2, X, Save, Check, Layers } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import SubMenuPermissionsManager from './SubMenuPermissionsManager';

interface Role {
  id: string;
  name: string;
  description: string;
  is_admin: boolean;
  created_at: string;
  permissions_count?: number;
}

interface Module {
  id: string;
  name: string;
  display_name: string;
  description: string;
  icon: string;
}

interface RolePermission {
  module_id: string;
  can_view: boolean;
  can_create: boolean;
  can_edit: boolean;
  can_delete: boolean;
}

export default function RoleManager() {
  const { user } = useAuth();
  const [roles, setRoles] = useState<Role[]>([]);
  const [modules, setModules] = useState<Module[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingRole, setEditingRole] = useState<Role | null>(null);
  const [showPermissions, setShowPermissions] = useState<string | null>(null);
  const [permissionsTab, setPermissionsTab] = useState<'modules' | 'submenus'>('modules');
  const [loading, setLoading] = useState(true);
  const [loadingPermissions, setLoadingPermissions] = useState(false);
  const [companyId, setCompanyId] = useState<string>('');

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    is_admin: false
  });

  const [permissions, setPermissions] = useState<{ [key: string]: RolePermission }>({});

  useEffect(() => {
    loadData();
  }, [user]);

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
      setCompanyId(profile.company_id);

      await Promise.all([
        loadRoles(profile.company_id),
        loadModules()
      ]);
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  const loadRoles = async (companyId: string) => {
    const { data, error } = await supabase
      .from('roles')
      .select('*')
      .eq('company_id', companyId)
      .order('name');

    if (!error && data) {
      // Load permissions count for each role
      const rolesWithCount = await Promise.all(
        data.map(async (role) => {
          const { count } = await supabase
            .from('role_permissions')
            .select('*', { count: 'exact', head: true })
            .eq('role_id', role.id);

          return {
            ...role,
            permissions_count: count || 0
          };
        })
      );
      setRoles(rolesWithCount);
    }
  };

  const loadModules = async () => {
    const { data, error } = await supabase
      .from('modules')
      .select('*')
      .order('display_name');

    if (error) {
    }

    if (data) {
      setModules(data);
    } else {
      setModules([]);
    }
  };

  const loadRolePermissions = async (roleId: string) => {
    const { data, error } = await supabase
      .from('role_permissions')
      .select('*')
      .eq('role_id', roleId);

    if (error) {
    }

    if (data) {
      const perms: { [key: string]: RolePermission } = {};
      data.forEach(p => {
        perms[p.module_id] = {
          module_id: p.module_id,
          can_view: p.can_view,
          can_create: p.can_create,
          can_edit: p.can_edit,
          can_delete: p.can_delete
        };
      });
      setPermissions(perms);
    } else {
      setPermissions({});
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (editingRole) {
      const { error } = await supabase
        .from('roles')
        .update(formData)
        .eq('id', editingRole.id);

      if (!error) {
        await supabase
          .from('role_permissions')
          .delete()
          .eq('role_id', editingRole.id);

        if (!formData.is_admin && Object.keys(permissions).length > 0) {
          const permissionsToInsert = Object.values(permissions).map(perm => ({
            role_id: editingRole.id,
            module_id: perm.module_id,
            can_view: perm.can_view,
            can_create: perm.can_create,
            can_edit: perm.can_edit,
            can_delete: perm.can_delete
          }));

          await supabase
            .from('role_permissions')
            .insert(permissionsToInsert);
        }

        await loadRoles(companyId);
        resetForm();
      }
    } else {
      const { data: newRole, error } = await supabase
        .from('roles')
        .insert([{ ...formData, company_id: companyId }])
        .select()
        .single();

      if (!error && newRole) {
        if (!formData.is_admin && Object.keys(permissions).length > 0) {
          const permissionsToInsert = Object.values(permissions).map(perm => ({
            role_id: newRole.id,
            module_id: perm.module_id,
            can_view: perm.can_view,
            can_create: perm.can_create,
            can_edit: perm.can_edit,
            can_delete: perm.can_delete
          }));

          await supabase
            .from('role_permissions')
            .insert(permissionsToInsert);
        }

        await loadRoles(companyId);
        resetForm();
      }
    }
  };

  const handleEdit = async (role: Role) => {
    setEditingRole(role);
    setFormData({
      name: role.name,
      description: role.description || '',
      is_admin: role.is_admin
    });

    if (!role.is_admin) {
      await loadRolePermissions(role.id);
    }

    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer ce rôle ?')) return;

    const { error } = await supabase
      .from('roles')
      .delete()
      .eq('id', id);

    if (!error) {
      await loadRoles(companyId);
    }
  };

  const handleShowPermissions = async (roleId: string) => {
    setShowPermissions(roleId);
    setLoadingPermissions(true);
    await loadRolePermissions(roleId);
    setLoadingPermissions(false);
  };

  const handlePermissionChange = (moduleId: string, field: keyof RolePermission, value: boolean) => {
    setPermissions(prev => ({
      ...prev,
      [moduleId]: {
        ...prev[moduleId],
        module_id: moduleId,
        [field]: value
      }
    }));
  };

  const savePermissions = async () => {
    if (!showPermissions) return;

    try {
      // First, get all existing permissions for this role
      const { data: existingPerms } = await supabase
        .from('role_permissions')
        .select('id, module_id')
        .eq('role_id', showPermissions);

      // Delete permissions that are no longer in the permissions object
      const moduleIdsToKeep = Object.keys(permissions);
      const permsToDelete = existingPerms?.filter(p => !moduleIdsToKeep.includes(p.module_id)) || [];

      if (permsToDelete.length > 0) {
        await supabase
          .from('role_permissions')
          .delete()
          .in('id', permsToDelete.map(p => p.id));
      }

      // Insert or update permissions
      for (const moduleId in permissions) {
        const perm = permissions[moduleId];
        const existing = existingPerms?.find(p => p.module_id === moduleId);

        if (existing) {
          await supabase
            .from('role_permissions')
            .update({
              can_view: perm.can_view,
              can_create: perm.can_create,
              can_edit: perm.can_edit,
              can_delete: perm.can_delete
            })
            .eq('id', existing.id);
        } else {
          await supabase
            .from('role_permissions')
            .insert([{
              role_id: showPermissions,
              module_id: moduleId,
              can_view: perm.can_view,
              can_create: perm.can_create,
              can_edit: perm.can_edit,
              can_delete: perm.can_delete
            }]);
        }
      }

      // Reload roles to update permissions count
      await loadRoles(companyId);

      setShowPermissions(null);
      setPermissions({});
      setPermissionsTab('modules');
    } catch (error) {
      alert('Erreur lors de l\'enregistrement des permissions');
    }
  };

  const resetForm = () => {
    setFormData({ name: '', description: '', is_admin: false });
    setEditingRole(null);
    setShowForm(false);
    setPermissions({});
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
          <h2 className="text-2xl font-bold text-dark">Rôles et permissions</h2>
          <p className="text-gray-600 mt-1">Gérez les rôles et leurs permissions</p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2 bg-primary text-white px-4 py-2 rounded-lg hover:bg-primary/90"
        >
          <Plus size={20} />
          Nouveau rôle
        </button>
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex justify-between items-center rounded-t-xl">
              <h3 className="text-xl font-semibold text-dark">
                {editingRole ? 'Modifier le rôle' : 'Nouveau rôle'}
              </h3>
              <button onClick={resetForm} className="text-gray-400 hover:text-gray-600">
                <X size={24} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Nom du rôle *
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
                  placeholder="Ex: Manager, Employé..."
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Description
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
                  rows={3}
                  placeholder="Description du rôle..."
                />
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="is_admin"
                  checked={formData.is_admin}
                  onChange={(e) => {
                    setFormData({ ...formData, is_admin: e.target.checked });
                    if (e.target.checked) {
                      setPermissions({});
                    }
                  }}
                  className="w-4 h-4 text-primary border-gray-300 rounded focus:ring-primary"
                />
                <label htmlFor="is_admin" className="text-sm font-medium text-gray-700">
                  Administrateur (accès à tous les modules)
                </label>
              </div>

              {!formData.is_admin && (
                <div className="border-t pt-4 mt-4">
                  <h4 className="font-semibold text-dark mb-4 flex items-center gap-2">
                    <Shield size={20} />
                    Permissions par module
                  </h4>

                  {modules.length === 0 ? (
                    <div className="text-center py-8">
                      <Shield size={48} className="mx-auto text-gray-400 mb-4" />
                      <p className="text-gray-500 mb-2">Aucun module disponible</p>
                      <button
                        type="button"
                        onClick={loadModules}
                        className="mt-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90"
                      >
                        Recharger les modules
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="mb-4 p-4 bg-blue-50 rounded-lg">
                        <p className="text-sm text-blue-800 mb-2">
                          Cochez les cases pour définir les permissions de ce rôle pour chaque module.
                        </p>
                        <p className="text-xs text-blue-600">
                          {modules.length} module(s) disponible(s)
                        </p>
                      </div>

                      <div className="space-y-2 max-h-96 overflow-y-auto">
                        {modules.map((module) => (
                          <div
                            key={module.id}
                            className="border border-gray-200 rounded-lg p-4 hover:border-primary transition-colors"
                          >
                            <div className="flex items-start justify-between mb-3">
                              <div>
                                <h4 className="font-semibold text-dark">{module.display_name}</h4>
                                {module.description && (
                                  <p className="text-sm text-gray-600 mt-1">{module.description}</p>
                                )}
                              </div>
                            </div>

                            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                              <label className="flex items-center gap-2 text-sm">
                                <input
                                  type="checkbox"
                                  checked={permissions[module.id]?.can_view || false}
                                  onChange={(e) =>
                                    setPermissions({
                                      ...permissions,
                                      [module.id]: {
                                        module_id: module.id,
                                        can_view: e.target.checked,
                                        can_create: permissions[module.id]?.can_create || false,
                                        can_edit: permissions[module.id]?.can_edit || false,
                                        can_delete: permissions[module.id]?.can_delete || false
                                      }
                                    })
                                  }
                                  className="w-4 h-4 text-primary border-gray-300 rounded focus:ring-primary"
                                />
                                <span className="text-gray-700">Voir</span>
                              </label>

                              <label className="flex items-center gap-2 text-sm">
                                <input
                                  type="checkbox"
                                  checked={permissions[module.id]?.can_create || false}
                                  onChange={(e) =>
                                    setPermissions({
                                      ...permissions,
                                      [module.id]: {
                                        module_id: module.id,
                                        can_view: permissions[module.id]?.can_view || false,
                                        can_create: e.target.checked,
                                        can_edit: permissions[module.id]?.can_edit || false,
                                        can_delete: permissions[module.id]?.can_delete || false
                                      }
                                    })
                                  }
                                  className="w-4 h-4 text-green-600 border-gray-300 rounded focus:ring-green-600"
                                />
                                <span className="text-gray-700">Créer</span>
                              </label>

                              <label className="flex items-center gap-2 text-sm">
                                <input
                                  type="checkbox"
                                  checked={permissions[module.id]?.can_edit || false}
                                  onChange={(e) =>
                                    setPermissions({
                                      ...permissions,
                                      [module.id]: {
                                        module_id: module.id,
                                        can_view: permissions[module.id]?.can_view || false,
                                        can_create: permissions[module.id]?.can_create || false,
                                        can_edit: e.target.checked,
                                        can_delete: permissions[module.id]?.can_delete || false
                                      }
                                    })
                                  }
                                  className="w-4 h-4 text-yellow-600 border-gray-300 rounded focus:ring-yellow-600"
                                />
                                <span className="text-gray-700">Modifier</span>
                              </label>

                              <label className="flex items-center gap-2 text-sm">
                                <input
                                  type="checkbox"
                                  checked={permissions[module.id]?.can_delete || false}
                                  onChange={(e) =>
                                    setPermissions({
                                      ...permissions,
                                      [module.id]: {
                                        module_id: module.id,
                                        can_view: permissions[module.id]?.can_view || false,
                                        can_create: permissions[module.id]?.can_create || false,
                                        can_edit: permissions[module.id]?.can_edit || false,
                                        can_delete: e.target.checked
                                      }
                                    })
                                  }
                                  className="w-4 h-4 text-red-600 border-gray-300 rounded focus:ring-red-600"
                                />
                                <span className="text-gray-700">Supprimer</span>
                              </label>
                            </div>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              )}

              <div className="flex justify-end gap-3 pt-4 border-t">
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
                  {editingRole ? 'Mettre à jour' : 'Créer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showPermissions && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex justify-between items-center">
              <div>
                <h3 className="text-xl font-semibold text-dark">
                  Permissions du rôle
                </h3>
                <p className="text-sm text-gray-500 mt-1">
                  {roles.find(r => r.id === showPermissions)?.name}
                </p>
              </div>
              <button onClick={() => {
                setShowPermissions(null);
                setPermissions({});
                setPermissionsTab('modules');
              }} className="text-gray-400 hover:text-gray-600">
                <X size={24} />
              </button>
            </div>

            <div className="p-6">
              {/* Tabs for switching between module and submenu permissions */}
              <div className="flex border-b border-gray-200 mb-6">
                <button
                  onClick={() => setPermissionsTab('modules')}
                  className={`flex items-center gap-2 px-4 py-3 font-medium transition-colors ${
                    permissionsTab === 'modules'
                      ? 'text-primary border-b-2 border-primary'
                      : 'text-gray-500 hover:text-gray-700'
                  }`}
                >
                  <Shield size={18} />
                  Permissions par module
                </button>
                <button
                  onClick={() => setPermissionsTab('submenus')}
                  className={`flex items-center gap-2 px-4 py-3 font-medium transition-colors ${
                    permissionsTab === 'submenus'
                      ? 'text-primary border-b-2 border-primary'
                      : 'text-gray-500 hover:text-gray-700'
                  }`}
                >
                  <Layers size={18} />
                  Permissions granulaires
                </button>
              </div>

              {loadingPermissions ? (
                <div className="flex flex-col items-center justify-center py-12">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mb-4"></div>
                  <p className="text-gray-500">Chargement des permissions...</p>
                </div>
              ) : permissionsTab === 'submenus' ? (
                <SubMenuPermissionsManager
                  roleId={showPermissions!}
                  onPermissionsChange={() => loadRoles(companyId)}
                />
              ) : modules.length === 0 ? (
                <div className="text-center py-12">
                  <Shield size={48} className="mx-auto text-gray-400 mb-4" />
                  <p className="text-gray-500 mb-2">Aucun module disponible</p>
                  <p className="text-xs text-gray-400">Vérifiez la console pour plus d'informations</p>
                  <button
                    onClick={loadModules}
                    className="mt-4 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90"
                  >
                    Réessayer
                  </button>
                </div>
              ) : (
                <>
                  <div className="mb-4 p-4 bg-blue-50 rounded-lg flex justify-between items-center">
                    <div>
                      <p className="text-sm text-blue-800">
                        Cochez les cases pour définir les permissions de ce rôle pour chaque module.
                      </p>
                      <p className="text-xs text-blue-600 mt-1">
                        {modules.length} module(s) disponible(s)
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const allPerms: { [key: string]: RolePermission } = {};
                          modules.forEach(module => {
                            allPerms[module.id] = {
                              module_id: module.id,
                              can_view: true,
                              can_create: true,
                              can_edit: true,
                              can_delete: true
                            };
                          });
                          setPermissions(allPerms);
                        }}
                        className="text-xs px-3 py-1 bg-green-100 text-green-700 rounded hover:bg-green-200"
                      >
                        Tout cocher
                      </button>
                      <button
                        type="button"
                        onClick={() => setPermissions({})}
                        className="text-xs px-3 py-1 bg-gray-100 text-gray-700 rounded hover:bg-gray-200"
                      >
                        Tout décocher
                      </button>
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Module</th>
                          <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">Voir</th>
                          <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">Créer</th>
                          <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">Modifier</th>
                          <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">Supprimer</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200">
                        {modules.map(module => {
                          const perm = permissions[module.id] || {
                            module_id: module.id,
                            can_view: false,
                            can_create: false,
                            can_edit: false,
                            can_delete: false
                          };

                          return (
                            <tr key={module.id} className="hover:bg-gray-50">
                              <td className="px-4 py-3">
                                <div className="text-sm font-medium text-dark">{module.display_name}</div>
                                <div className="text-xs text-gray-500">{module.description}</div>
                              </td>
                              <td className="px-4 py-3 text-center">
                                <input
                                  type="checkbox"
                                  checked={perm.can_view}
                                  onChange={(e) => handlePermissionChange(module.id, 'can_view', e.target.checked)}
                                  className="w-4 h-4 text-primary border-gray-300 rounded focus:ring-primary"
                                />
                              </td>
                              <td className="px-4 py-3 text-center">
                                <input
                                  type="checkbox"
                                  checked={perm.can_create}
                                  onChange={(e) => handlePermissionChange(module.id, 'can_create', e.target.checked)}
                                  className="w-4 h-4 text-primary border-gray-300 rounded focus:ring-primary"
                                />
                              </td>
                              <td className="px-4 py-3 text-center">
                                <input
                                  type="checkbox"
                                  checked={perm.can_edit}
                                  onChange={(e) => handlePermissionChange(module.id, 'can_edit', e.target.checked)}
                                  className="w-4 h-4 text-primary border-gray-300 rounded focus:ring-primary"
                                />
                              </td>
                              <td className="px-4 py-3 text-center">
                                <input
                                  type="checkbox"
                                  checked={perm.can_delete}
                                  onChange={(e) => handlePermissionChange(module.id, 'can_delete', e.target.checked)}
                                  className="w-4 h-4 text-primary border-gray-300 rounded focus:ring-primary"
                                />
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  <div className="flex justify-end gap-3 pt-6">
                    {permissionsTab === 'modules' ? (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setShowPermissions(null);
                            setPermissions({});
                            setPermissionsTab('modules');
                          }}
                          className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
                        >
                          Annuler
                        </button>
                        <button
                          onClick={savePermissions}
                          className="flex items-center gap-2 bg-primary text-white px-4 py-2 rounded-lg hover:bg-primary/90"
                        >
                          <Save size={20} />
                          Enregistrer
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setShowPermissions(null);
                          setPermissions({});
                          setPermissionsTab('modules');
                        }}
                        className="flex items-center gap-2 bg-primary text-white px-4 py-2 rounded-lg hover:bg-primary/90"
                      >
                        <Check size={20} />
                        Fermer
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {roles.map((role) => (
          <div key={role.id} className="bg-white rounded-xl shadow-sm p-6 hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between mb-4">
              <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${
                role.is_admin ? 'bg-red-100' : 'bg-blue-100'
              }`}>
                <Shield size={24} className={role.is_admin ? 'text-red-600' : 'text-blue-600'} />
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleEdit(role)}
                  className="p-1 text-blue-600 hover:bg-blue-50 rounded"
                  title="Modifier"
                >
                  <Edit2 size={18} />
                </button>
                <button
                  onClick={() => handleDelete(role.id)}
                  className="p-1 text-red-600 hover:bg-red-50 rounded"
                  title="Supprimer"
                >
                  <Trash2 size={18} />
                </button>
              </div>
            </div>
            <div className="flex items-center gap-2 mb-2">
              <h3 className="text-lg font-semibold text-dark">{role.name}</h3>
              {role.is_admin && (
                <span className="text-xs bg-red-100 text-red-800 px-2 py-1 rounded">Admin</span>
              )}
            </div>
            <p className="text-sm text-gray-600 mb-2">{role.description || 'Aucune description'}</p>
            <p className="text-xs text-gray-500 mb-4">
              {role.permissions_count || 0} permission(s) configurée(s)
            </p>
            <button
              onClick={() => handleShowPermissions(role.id)}
              className="w-full flex items-center justify-center gap-2 bg-gray-100 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-200"
            >
              <Shield size={18} />
              Gérer les permissions
            </button>
          </div>
        ))}
      </div>

      {roles.length === 0 && (
        <div className="bg-white rounded-xl shadow-sm p-12 text-center">
          <Shield size={48} className="mx-auto text-gray-400 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">Aucun rôle</h3>
          <p className="text-gray-500 mb-4">Commencez par créer des rôles pour votre entreprise</p>
          <button
            onClick={() => setShowForm(true)}
            className="inline-flex items-center gap-2 bg-primary text-white px-4 py-2 rounded-lg hover:bg-primary/90"
          >
            <Plus size={20} />
            Créer un rôle
          </button>
        </div>
      )}
    </div>
  );
}
