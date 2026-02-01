import { useEffect, useState, useCallback, useRef } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

interface Permission {
  module_id: string;
  module_name: string;
  can_view: boolean;
  can_create: boolean;
  can_edit: boolean;
  can_delete: boolean;
}

export function usePermissions() {
  const { user } = useAuth();
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [hasRole, setHasRole] = useState(false);
  const [loading, setLoading] = useState(true);
  const [roleName, setRoleName] = useState<string>('');
  const [permissionsUpdated, setPermissionsUpdated] = useState(false);
  const currentRoleIdRef = useRef<string | null>(null);

  const loadPermissions = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }

    try {
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select(`
          role,
          role_id,
          roles:roles (
            id,
            name,
            is_admin
          )
        `)
        .eq('id', user.id)
        .single();

      if (!profile) {
        setHasRole(false);
        setLoading(false);
        return;
      }

      // Vérifier d'abord le champ role direct dans le profil (super_admin)
      const profileRole = (profile as any).role;
      const isSuperAdminDirect = profileRole === 'super_admin';

      if (isSuperAdminDirect) {
        setHasRole(true);
        setIsAdmin(true);
        setIsSuperAdmin(true);
        setRoleName('Super Administrateur');

        // Donner tous les droits au super_admin
        const { data: allModules } = await supabase
          .from('modules')
          .select('id, name');

        if (allModules) {
          setPermissions(
            allModules.map(m => ({
              module_id: m.id,
              module_name: m.name,
              can_view: true,
              can_create: true,
              can_edit: true,
              can_delete: true
            }))
          );
        }
        setLoading(false);
        return;
      }

      // Sinon, vérifier le système de rôles via role_id
      if (!profile.role_id) {
        setHasRole(false);
        setLoading(false);
        return;
      }

      setHasRole(true);
      currentRoleIdRef.current = profile.role_id;

      const roleData = (profile as any).roles;
      // Vérifier is_admin du rôle OU du profil directement
      const isAdminUser = roleData?.is_admin || (profile as any).is_admin || false;
      setIsAdmin(isAdminUser);
      setIsSuperAdmin(roleData?.name === 'Super Administrateur' || (profile as any).is_superadmin);
      setRoleName(roleData?.name || '');

      if (isAdminUser) {
        const { data: allModules } = await supabase
          .from('modules')
          .select('id, name');

        if (allModules) {
          setPermissions(
            allModules.map(m => ({
              module_id: m.id,
              module_name: m.name,
              can_view: true,
              can_create: true,
              can_edit: true,
              can_delete: true
            }))
          );
        }
      } else {
        const { data: rolePermissions } = await supabase
          .from('role_permissions')
          .select(`
            module_id,
            can_view,
            can_create,
            can_edit,
            can_delete,
            module:modules (
              name
            )
          `)
          .eq('role_id', profile.role_id);

        if (rolePermissions) {
          setPermissions(
            rolePermissions.map(p => ({
              module_id: p.module_id,
              module_name: (p.module as any).name,
              can_view: p.can_view,
              can_create: p.can_create,
              can_edit: p.can_edit,
              can_delete: p.can_delete
            }))
          );
        }
      }
    } catch (error) {
      // Silently handle error
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadPermissions();
  }, [loadPermissions]);

  // Écouter les changements en temps réel
  useEffect(() => {
    if (!user || !currentRoleIdRef.current) return;

    // S'abonner aux changements de permissions pour le rôle actuel
    const permissionsChannel = supabase
      .channel('role-permissions-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'role_permissions',
          filter: `role_id=eq.${currentRoleIdRef.current}`
        },
        (payload) => {
          // Recharger immédiatement les permissions
          loadPermissions();
          setPermissionsUpdated(true);

          // Réinitialiser l'indicateur après 3 secondes
          setTimeout(() => setPermissionsUpdated(false), 3000);
        }
      )
      .subscribe();

    // S'abonner aux changements de rôle du profil
    const profileChannel = supabase
      .channel('profile-role-changes')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'profiles',
          filter: `id=eq.${user.id}`
        },
        (payload) => {
          // Si le rôle a changé, recharger tout
          const newData = payload.new as any;
          const oldData = payload.old as any;

          if (newData.role_id !== oldData.role_id) {
            loadPermissions();
            setPermissionsUpdated(true);
            setTimeout(() => setPermissionsUpdated(false), 3000);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(permissionsChannel);
      supabase.removeChannel(profileChannel);
    };
  }, [user, loadPermissions]);

  const hasPermission = (moduleName: string, action: 'view' | 'create' | 'edit' | 'delete' = 'view') => {
    // Super Admin et Admin ont tous les droits
    if (isSuperAdmin || isAdmin) return true;

    // Modules toujours accessibles (même sans rôle) : profil personnel et support uniquement
    const alwaysAccessibleModules = ['Profil', 'Support'];
    if (alwaysAccessibleModules.includes(moduleName) && action === 'view') {
      return true;
    }

    // Si l'utilisateur n'a pas de rôle assigné, aucun autre accès
    if (!hasRole) {
      return false;
    }

    // Vérifier les permissions spécifiques du rôle dans la base de données
    const permission = permissions.find(p => p.module_name === moduleName);
    if (!permission) return false;

    switch (action) {
      case 'view':
        return permission.can_view;
      case 'create':
        return permission.can_create;
      case 'edit':
        return permission.can_edit;
      case 'delete':
        return permission.can_delete;
      default:
        return false;
    }
  };

  const canAccessModule = (moduleName: string) => {
    // Super Admin et Admin ont accès à tout
    if (isSuperAdmin || isAdmin) return true;

    // Modules toujours accessibles : profil et support uniquement
    const alwaysAccessibleModules = ['Profil', 'Support'];
    if (alwaysAccessibleModules.includes(moduleName)) {
      return true;
    }

    // Si pas de rôle, aucun autre accès
    if (!hasRole) {
      return false;
    }

    // Vérifier les permissions du rôle strictement depuis la base de données
    return hasPermission(moduleName, 'view');
  };

  return {
    permissions,
    isAdmin,
    isSuperAdmin,
    hasRole,
    loading,
    roleName,
    hasPermission,
    canAccessModule,
    permissionsUpdated,
    reloadPermissions: loadPermissions
  };
}
