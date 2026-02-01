import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import {
  ChevronDown,
  ChevronRight,
  Eye,
  Plus,
  Edit3,
  Trash2,
  Info
} from 'lucide-react';

interface SubMenuItem {
  id: string;
  module_key: string;
  sub_menu_key: string;
  sub_menu_name: string;
  description: string;
  icon: string;
  display_order: number;
}

interface SubMenuPermission {
  id?: string;
  sub_menu_id: string;
  can_view: boolean;
  can_create: boolean;
  can_update: boolean;
  can_delete: boolean;
}

interface Props {
  roleId: string;
  onPermissionsChange?: () => void;
}

const MODULE_NAMES: { [key: string]: string } = {
  crm: 'CRM',
  accounting: 'Comptabilité',
  hr: 'Ressources Humaines',
  stock: 'Stock',
  projects: 'Projets',
  promotion: 'Promotion',
  legal: 'Juridique',
  partnerships: 'Partenariats'
};

export default function SubMenuPermissionsManager({ roleId, onPermissionsChange }: Props) {
  const [subMenuItems, setSubMenuItems] = useState<SubMenuItem[]>([]);
  const [permissions, setPermissions] = useState<{ [key: string]: SubMenuPermission }>({});
  const [expandedModules, setExpandedModules] = useState<{ [key: string]: boolean }>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadData();
  }, [roleId]);

  const loadData = async () => {
    try {
      setLoading(true);

      // Load all sub-menu items
      const { data: items, error: itemsError } = await supabase
        .from('sub_menu_items')
        .select('*')
        .eq('is_active', true)
        .order('display_order');

      if (itemsError) throw itemsError;

      // Load existing permissions for this role
      const { data: perms, error: permsError } = await supabase
        .from('role_sub_menu_permissions')
        .select('*')
        .eq('role_id', roleId);

      if (permsError) throw permsError;

      setSubMenuItems(items || []);

      // Convert permissions array to map
      const permsMap: { [key: string]: SubMenuPermission } = {};
      (perms || []).forEach(perm => {
        permsMap[perm.sub_menu_id] = {
          id: perm.id,
          sub_menu_id: perm.sub_menu_id,
          can_view: perm.can_view,
          can_create: perm.can_create,
          can_update: perm.can_update,
          can_delete: perm.can_delete
        };
      });

      setPermissions(permsMap);
    } catch (error) {
      console.error('Error loading sub-menu permissions:', error);
    } finally {
      setLoading(false);
    }
  };

  const toggleModule = (moduleKey: string) => {
    setExpandedModules(prev => ({
      ...prev,
      [moduleKey]: !prev[moduleKey]
    }));
  };

  const handlePermissionChange = async (
    subMenuId: string,
    permissionType: 'can_view' | 'can_create' | 'can_update' | 'can_delete',
    value: boolean
  ) => {
    const existingPerm = permissions[subMenuId];

    const newPerm = {
      ...existingPerm,
      sub_menu_id: subMenuId,
      [permissionType]: value
    };

    // Auto-enable view if any other permission is enabled
    if (value && permissionType !== 'can_view') {
      newPerm.can_view = true;
    }

    // Auto-disable other permissions if view is disabled
    if (!value && permissionType === 'can_view') {
      newPerm.can_create = false;
      newPerm.can_update = false;
      newPerm.can_delete = false;
    }

    setPermissions(prev => ({
      ...prev,
      [subMenuId]: newPerm
    }));

    await savePermission(newPerm);
  };

  const savePermission = async (permission: SubMenuPermission) => {
    try {
      setSaving(true);

      if (permission.id) {
        // Update existing
        const { error } = await supabase
          .from('role_sub_menu_permissions')
          .update({
            can_view: permission.can_view,
            can_create: permission.can_create,
            can_update: permission.can_update,
            can_delete: permission.can_delete
          })
          .eq('id', permission.id);

        if (error) throw error;
      } else {
        // Insert new
        const { data, error } = await supabase
          .from('role_sub_menu_permissions')
          .insert({
            role_id: roleId,
            sub_menu_id: permission.sub_menu_id,
            can_view: permission.can_view,
            can_create: permission.can_create,
            can_update: permission.can_update,
            can_delete: permission.can_delete
          })
          .select()
          .single();

        if (error) throw error;

        // Update local state with new ID
        setPermissions(prev => ({
          ...prev,
          [permission.sub_menu_id]: {
            ...permission,
            id: data.id
          }
        }));
      }

      onPermissionsChange?.();
    } catch (error) {
      console.error('Error saving permission:', error);
    } finally {
      setSaving(false);
    }
  };

  const toggleAllForModule = async (moduleKey: string, enabled: boolean) => {
    const moduleItems = subMenuItems.filter(item => item.module_key === moduleKey);

    for (const item of moduleItems) {
      const newPerm: SubMenuPermission = {
        ...permissions[item.id],
        sub_menu_id: item.id,
        can_view: enabled,
        can_create: enabled,
        can_update: enabled,
        can_delete: enabled
      };

      setPermissions(prev => ({
        ...prev,
        [item.id]: newPerm
      }));

      await savePermission(newPerm);
    }
  };

  const groupedItems = subMenuItems.reduce((acc, item) => {
    if (!acc[item.module_key]) {
      acc[item.module_key] = [];
    }
    acc[item.module_key].push(item);
    return acc;
  }, {} as { [key: string]: SubMenuItem[] });

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-gray-600">Chargement des permissions...</div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-2 p-4 bg-blue-50 border border-blue-200 rounded-lg">
        <Info className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
        <div className="text-sm text-blue-800">
          <p className="font-medium mb-1">Permissions granulaires par sous-menu</p>
          <p className="text-blue-700">
            Définissez précisément quels sous-menus sont accessibles pour ce rôle.
            Si aucun sous-menu n'est coché pour un module, le module entier sera invisible.
          </p>
        </div>
      </div>

      <div className="space-y-3">
        {Object.entries(groupedItems).map(([moduleKey, items]) => {
          const isExpanded = expandedModules[moduleKey];
          const allEnabled = items.every(item => permissions[item.id]?.can_view);

          return (
            <div key={moduleKey} className="border border-gray-200 rounded-lg overflow-hidden">
              <div className="bg-gray-50 px-4 py-3">
                <div className="flex items-center justify-between">
                  <button
                    onClick={() => toggleModule(moduleKey)}
                    className="flex items-center gap-2 text-left flex-1"
                  >
                    {isExpanded ? (
                      <ChevronDown className="w-5 h-5 text-gray-600" />
                    ) : (
                      <ChevronRight className="w-5 h-5 text-gray-600" />
                    )}
                    <span className="font-medium text-gray-900">
                      {MODULE_NAMES[moduleKey] || moduleKey}
                    </span>
                    <span className="text-sm text-gray-500">
                      ({items.length} sous-menus)
                    </span>
                  </button>

                  <button
                    onClick={() => toggleAllForModule(moduleKey, !allEnabled)}
                    className={`px-3 py-1 text-sm rounded ${
                      allEnabled
                        ? 'bg-red-100 text-red-700 hover:bg-red-200'
                        : 'bg-green-100 text-green-700 hover:bg-green-200'
                    }`}
                    disabled={saving}
                  >
                    {allEnabled ? 'Tout désactiver' : 'Tout activer'}
                  </button>
                </div>
              </div>

              {isExpanded && (
                <div className="divide-y divide-gray-100">
                  {items.map(item => {
                    const perm = permissions[item.id] || {
                      sub_menu_id: item.id,
                      can_view: false,
                      can_create: false,
                      can_update: false,
                      can_delete: false
                    };

                    return (
                      <div key={item.id} className="px-4 py-3 hover:bg-gray-50">
                        <div className="flex items-start gap-3">
                          <div className="flex-1 min-w-0">
                            <h4 className="font-medium text-gray-900">
                              {item.sub_menu_name}
                            </h4>
                            {item.description && (
                              <p className="text-sm text-gray-600 mt-0.5">
                                {item.description}
                              </p>
                            )}
                          </div>

                          <div className="flex items-center gap-4 flex-shrink-0">
                            <label className="flex items-center gap-2 cursor-pointer group">
                              <input
                                type="checkbox"
                                checked={perm.can_view}
                                onChange={(e) => handlePermissionChange(item.id, 'can_view', e.target.checked)}
                                disabled={saving}
                                className="w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-2 focus:ring-blue-500"
                              />
                              <Eye className="w-4 h-4 text-gray-500 group-hover:text-blue-600" />
                              <span className="text-sm text-gray-700">Voir</span>
                            </label>

                            <label className="flex items-center gap-2 cursor-pointer group">
                              <input
                                type="checkbox"
                                checked={perm.can_create}
                                onChange={(e) => handlePermissionChange(item.id, 'can_create', e.target.checked)}
                                disabled={saving || !perm.can_view}
                                className="w-4 h-4 text-green-600 rounded border-gray-300 focus:ring-2 focus:ring-green-500 disabled:opacity-50"
                              />
                              <Plus className="w-4 h-4 text-gray-500 group-hover:text-green-600" />
                              <span className="text-sm text-gray-700">Créer</span>
                            </label>

                            <label className="flex items-center gap-2 cursor-pointer group">
                              <input
                                type="checkbox"
                                checked={perm.can_update}
                                onChange={(e) => handlePermissionChange(item.id, 'can_update', e.target.checked)}
                                disabled={saving || !perm.can_view}
                                className="w-4 h-4 text-yellow-600 rounded border-gray-300 focus:ring-2 focus:ring-yellow-500 disabled:opacity-50"
                              />
                              <Edit3 className="w-4 h-4 text-gray-500 group-hover:text-yellow-600" />
                              <span className="text-sm text-gray-700">Modifier</span>
                            </label>

                            <label className="flex items-center gap-2 cursor-pointer group">
                              <input
                                type="checkbox"
                                checked={perm.can_delete}
                                onChange={(e) => handlePermissionChange(item.id, 'can_delete', e.target.checked)}
                                disabled={saving || !perm.can_view}
                                className="w-4 h-4 text-red-600 rounded border-gray-300 focus:ring-2 focus:ring-red-500 disabled:opacity-50"
                              />
                              <Trash2 className="w-4 h-4 text-gray-500 group-hover:text-red-600" />
                              <span className="text-sm text-gray-700">Supprimer</span>
                            </label>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {saving && (
        <div className="fixed bottom-4 right-4 bg-blue-600 text-white px-4 py-2 rounded-lg shadow-lg">
          Sauvegarde en cours...
        </div>
      )}
    </div>
  );
}
