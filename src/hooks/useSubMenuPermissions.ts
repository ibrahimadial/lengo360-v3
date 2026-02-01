import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

interface SubMenuPermission {
  sub_menu_key: string;
  module_key: string;
  sub_menu_name: string;
  can_view: boolean;
  can_create: boolean;
  can_update: boolean;
  can_delete: boolean;
}

interface SubMenuPermissionsMap {
  [key: string]: {
    view: boolean;
    create: boolean;
    update: boolean;
    delete: boolean;
  };
}

export function useSubMenuPermissions() {
  const { user } = useAuth();
  const [permissions, setPermissions] = useState<SubMenuPermissionsMap>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setPermissions({});
      setLoading(false);
      return;
    }

    loadPermissions();
  }, [user]);

  const loadPermissions = async () => {
    try {
      setLoading(true);

      const { data, error } = await supabase.rpc('get_user_sub_menu_permissions', {
        user_id: user!.id
      });

      if (error) throw error;

      // Convert array to map for easy lookup
      const permissionsMap: SubMenuPermissionsMap = {};

      if (data) {
        data.forEach((perm: SubMenuPermission) => {
          permissionsMap[perm.sub_menu_key] = {
            view: perm.can_view,
            create: perm.can_create,
            update: perm.can_update,
            delete: perm.can_delete
          };
        });
      }

      setPermissions(permissionsMap);
    } catch (error) {
      console.error('Error loading sub-menu permissions:', error);
      setPermissions({});
    } finally {
      setLoading(false);
    }
  };

  /**
   * Check if user can view a specific sub-menu
   */
  const canView = (subMenuKey: string): boolean => {
    return permissions[subMenuKey]?.view || false;
  };

  /**
   * Check if user can create in a specific sub-menu
   */
  const canCreate = (subMenuKey: string): boolean => {
    return permissions[subMenuKey]?.create || false;
  };

  /**
   * Check if user can update in a specific sub-menu
   */
  const canUpdate = (subMenuKey: string): boolean => {
    return permissions[subMenuKey]?.update || false;
  };

  /**
   * Check if user can delete in a specific sub-menu
   */
  const canDelete = (subMenuKey: string): boolean => {
    return permissions[subMenuKey]?.delete || false;
  };

  /**
   * Get all permissions for a specific sub-menu
   */
  const getPermissions = (subMenuKey: string) => {
    return permissions[subMenuKey] || {
      view: false,
      create: false,
      update: false,
      delete: false
    };
  };

  /**
   * Get all accessible sub-menus for a module
   */
  const getAccessibleSubMenus = async (moduleKey: string): Promise<string[]> => {
    try {
      const { data, error } = await supabase.rpc('get_user_sub_menu_permissions', {
        user_id: user!.id
      });

      if (error) throw error;

      return data
        .filter((perm: SubMenuPermission) => perm.module_key === moduleKey && perm.can_view)
        .map((perm: SubMenuPermission) => perm.sub_menu_key);
    } catch (error) {
      console.error('Error getting accessible sub-menus:', error);
      return [];
    }
  };

  /**
   * Check if user has at least one accessible sub-menu in a module
   */
  const hasAccessToModule = async (moduleKey: string): Promise<boolean> => {
    const accessibleSubMenus = await getAccessibleSubMenus(moduleKey);
    return accessibleSubMenus.length > 0;
  };

  return {
    permissions,
    loading,
    canView,
    canCreate,
    canUpdate,
    canDelete,
    getPermissions,
    getAccessibleSubMenus,
    hasAccessToModule,
    refresh: loadPermissions
  };
}
