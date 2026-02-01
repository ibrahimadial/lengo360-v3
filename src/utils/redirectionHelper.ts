import { supabase } from '../lib/supabase';

// Mapping des modules vers les routes de l'application
const MODULE_ROUTES: Record<string, string> = {
  'dashboard': '/dashboard',
  'clients': '/clients',
  'prospects': '/prospects',
  'products': '/products',
  'quotes': '/quotes',
  'orders': '/orders',
  'invoices': '/invoices',
  'payments': '/payments',
  'accounting': '/accounting',
  'stock': '/stock',
  'shipments': '/shipments',
  'suppliers': '/suppliers',
  'crm': '/crm',
  'projects': '/projects',
  'hr': '/hr',
  'workplace': '/workspace',
  'promotion': '/promotion',
  'network': '/network',
  'partnerships': '/partnerships',
  'legal': '/legal',
  'resources': '/resources',
  'settings': '/settings'
};

// Ordre de priorité pour la redirection (du plus important au moins important)
const MODULE_PRIORITY = [
  'dashboard',
  'clients',
  'products',
  'invoices',
  'quotes',
  'orders',
  'payments',
  'crm',
  'prospects',
  'accounting',
  'stock',
  'projects',
  'hr',
  'workplace',
  'promotion',
  'network',
  'shipments',
  'suppliers',
  'partnerships',
  'legal',
  'resources',
  'settings'
];

interface UserPermission {
  module_id: string;
  module_name: string;
  can_view: boolean;
}

/**
 * Détermine la page de redirection appropriée selon les permissions du rôle de l'utilisateur
 * @param userId - ID de l'utilisateur connecté
 * @returns L'URL de redirection appropriée
 */
export async function getRedirectUrlForUser(userId: string): Promise<string> {
  try {
    // Récupérer le profil de l'utilisateur avec son rôle
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select(`
        role,
        role_id,
        is_admin,
        is_superadmin,
        roles:roles (
          id,
          name,
          is_admin
        )
      `)
      .eq('id', userId)
      .maybeSingle();

    if (profileError || !profile) {
      // Par défaut, rediriger vers le dashboard
      return '/dashboard';
    }

    // Vérifier si l'utilisateur est super admin ou admin
    const profileRole = (profile as any).role;
    const isSuperAdminDirect = profileRole === 'super_admin';
    const roleData = (profile as any).roles;
    const isAdminUser = roleData?.is_admin || (profile as any).is_admin || false;
    const isSuperAdmin = isSuperAdminDirect || roleData?.name === 'Super Administrateur' || (profile as any).is_superadmin;

    // Super admin et admin ont accès à tout, rediriger vers le dashboard
    if (isSuperAdmin || isAdminUser) {
      return '/dashboard';
    }

    // Si l'utilisateur n'a pas de rôle assigné, accès complet par défaut
    if (!profile.role_id) {
      return '/dashboard';
    }

    // Récupérer les permissions du rôle
    const { data: rolePermissions, error: permError } = await supabase
      .from('role_permissions')
      .select(`
        module_id,
        can_view,
        modules!inner (
          name
        )
      `)
      .eq('role_id', profile.role_id);

    if (permError || !rolePermissions || rolePermissions.length === 0) {
      // Aucune permission trouvée, rediriger vers dashboard (accès par défaut pour les abonnés)
      return '/dashboard';
    }

    // Créer un map des modules accessibles
    const accessibleModules = rolePermissions
      .filter(p => p.can_view)
      .map(p => (p as any).modules?.name)
      .filter(Boolean);

    if (accessibleModules.length === 0) {
      // Aucun module accessible, rediriger vers dashboard (accès par défaut)
      return '/dashboard';
    }

    // Trouver le premier module accessible selon l'ordre de priorité
    for (const moduleName of MODULE_PRIORITY) {
      if (accessibleModules.includes(moduleName)) {
        return MODULE_ROUTES[moduleName] || '/dashboard';
      }
    }

    // Si aucun module prioritaire trouvé, prendre le premier accessible
    const firstAccessibleModule = accessibleModules[0];
    return MODULE_ROUTES[firstAccessibleModule] || '/dashboard';

  } catch (error) {
    // En cas d'erreur, rediriger vers dashboard (accès par défaut)
    return '/dashboard';
  }
}

/**
 * Vérifie si un utilisateur a accès à un module spécifique
 * @param userId - ID de l'utilisateur
 * @param moduleName - Nom du module à vérifier
 * @returns true si l'utilisateur a accès, false sinon
 */
export async function canAccessModule(userId: string, moduleName: string): Promise<boolean> {
  try {
    const { data: profile } = await supabase
      .from('profiles')
      .select(`
        role,
        role_id,
        is_admin,
        is_superadmin,
        roles:roles (
          is_admin
        )
      `)
      .eq('id', userId)
      .maybeSingle();

    if (!profile) return false;

    // Super admin et admin ont accès à tout
    const profileRole = (profile as any).role;
    const isSuperAdminDirect = profileRole === 'super_admin';
    const roleData = (profile as any).roles;
    const isAdminUser = roleData?.is_admin || (profile as any).is_admin || false;

    if (isSuperAdminDirect || isAdminUser) return true;

    // Modules toujours accessibles : profil et support uniquement
    const alwaysAccessibleModules = ['Profil', 'Support'];
    if (alwaysAccessibleModules.includes(moduleName)) {
      return true;
    }

    // Pas de rôle = aucun autre accès
    if (!profile.role_id) {
      return false;
    }

    // Vérifier les permissions du rôle strictement depuis la base de données
    const { data: permission } = await supabase
      .from('role_permissions')
      .select(`
        can_view,
        modules!inner (
          name
        )
      `)
      .eq('role_id', profile.role_id)
      .eq('modules.name', moduleName)
      .maybeSingle();

    return permission?.can_view || false;

  } catch (error) {
    return false;
  }
}
