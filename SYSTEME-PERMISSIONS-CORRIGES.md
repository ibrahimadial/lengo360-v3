# Systeme de Permissions et Roles - Corrections Appliquees

## Problemes Identifies et Corriges

### 1. Probleme de Connexion
**Avant:** La logique de redirection bloquait les utilisateurs sans permissions specifiques.
**Apres:** Tous les utilisateurs peuvent se connecter et sont rediriges vers le dashboard avec des acces limites selon leur role.

### 2. Acces par Defaut Trop Permissifs

#### Dans `usePermissions.ts`
**Avant:**
```typescript
if (!hasRole) return true; // Acces total par defaut !
```

**Apres:**
```typescript
if (!hasRole) {
  const baseModules = ['Dashboard', 'Profil', 'Parametres', 'Mes Factures', 'Mon Abonnement'];
  return baseModules.includes(moduleName) && action === 'view';
}
```

#### Dans `redirectionHelper.ts`
**Avant:**
```typescript
// Pas de role = acces complet par defaut
if (!profile.role_id) return true;
```

**Apres:**
```typescript
// Pas de role = acces limite aux modules de base uniquement
if (!profile.role_id) {
  const baseModules = ['Dashboard', 'Profil', 'Parametres', 'Mes Factures', 'Mon Abonnement'];
  return baseModules.includes(moduleName);
}
```

#### Dans `DashboardApp.tsx`
**Avant:**
```typescript
// Trop de modules accessibles par defaut
if (item.id === 'dashboard' || item.id === 'workspace' ||
    item.id === 'support' || item.id === 'parametres' ||
    item.id === 'statistique' || item.id === 'reseau') {
  return true;
}
```

**Apres:**
```typescript
// Seuls les modules essentiels sont accessibles par defaut
if (item.id === 'dashboard' || item.id === 'support' ||
    item.id === 'parametres') {
  return true;
}

// Super admin et admin ont acces a tous les modules
if (isSuperAdmin || isAdmin) {
  return true;
}

// Pour tous les autres modules, verifier les permissions
const moduleName = getModuleNameForMenuItem(item.id);
if (!moduleName) return false;

return canAccessModule(moduleName);
```

## Hierarchie des Acces

### Niveau 1: Super Administrateur
- Acces TOTAL a tous les modules
- Toutes les permissions (view, create, edit, delete)
- Peut gerer les utilisateurs et les roles

### Niveau 2: Administrateur
- Acces TOTAL a tous les modules
- Toutes les permissions (view, create, edit, delete)
- Peut gerer les utilisateurs et les roles

### Niveau 3: Employe avec Role Assigne
- Acces aux modules definis dans les permissions de son role
- Permissions specifiques (view, create, edit, delete) selon la configuration
- Le menu de la sidebar n'affiche que les modules autorises

### Niveau 4: Employe sans Role Assigne
- Acces LIMITE aux modules de base uniquement:
  - Dashboard (vue limitee)
  - Profil
  - Parametres
  - Mes Factures
  - Mon Abonnement
  - Support
- Permissions en lecture seule (view only)

## Modules de Base Toujours Accessibles

Ces modules sont accessibles a TOUS les utilisateurs connectes:
1. **Dashboard** - Tableau de bord (avec donnees filtrees selon les permissions)
2. **Profil** - Gestion du profil personnel
3. **Parametres** - Parametres de compte
4. **Support** - Assistance et tickets de support

## Modules Necessitant des Permissions

Tous les autres modules requirent des permissions specifiques:
- Clients
- Prospects
- Fournisseurs
- Devis
- Commandes
- Factures
- Paiements
- Comptabilite
- Produits & Services
- Stock
- Expeditions
- Projets
- CRM
- RH (sauf "Mon espace RH" accessible a tous)
- Workspace
- Communication
- Reseau
- Partenariats
- Juridique
- Ressources

## Comment Assigner des Permissions

### 1. Via l'Interface Administrateur
1. Aller dans **Parametres** > **Utilisateurs et Roles**
2. Creer ou modifier un role
3. Cocher les permissions pour chaque module:
   - **Voir** - Afficher le module
   - **Creer** - Ajouter de nouveaux elements
   - **Modifier** - Editer les elements existants
   - **Supprimer** - Effacer des elements

### 2. Assigner un Role a un Employe
1. Aller dans **Parametres** > **Utilisateurs et Roles**
2. Selectionner l'employe
3. Assigner un role dans la liste deroulante
4. Les permissions du role s'appliquent immediatement

## Verification des Permissions

### Dans le Code
```typescript
// Verifier l'acces a un module
const canView = canAccessModule('clients');

// Verifier une permission specifique
const canCreate = hasPermission('clients', 'create');
const canEdit = hasPermission('clients', 'edit');
const canDelete = hasPermission('clients', 'delete');
```

### Dans la Base de Donnees
```sql
-- Voir les permissions d'un role
SELECT
  r.name as role_name,
  m.name as module_name,
  rp.can_view,
  rp.can_create,
  rp.can_edit,
  rp.can_delete
FROM role_permissions rp
JOIN roles r ON r.id = rp.role_id
JOIN modules m ON m.id = rp.module_id
WHERE r.id = 'ROLE_ID';

-- Voir les roles assignes aux employes
SELECT
  p.full_name,
  p.email,
  r.name as role_name,
  r.is_admin
FROM profiles p
LEFT JOIN roles r ON r.id = p.role_id
WHERE p.company_id = 'COMPANY_ID';
```

## Securite

### Protection au Niveau Frontend
- Le menu affiche uniquement les modules autorises
- Les boutons d'action sont caches selon les permissions
- La navigation est bloquee pour les modules non autorises

### Protection au Niveau Backend (RLS)
- Les politiques RLS (Row Level Security) dans Supabase verifient les permissions
- Aucune donnee ne peut etre accedee sans les permissions appropriees
- Double verification: frontend ET backend

## Tests a Effectuer

1. **Connexion en tant que Super Admin**
   - Verifier l'acces a tous les modules
   - Verifier toutes les actions (CRUD)

2. **Connexion en tant qu'Administrateur**
   - Verifier l'acces a tous les modules
   - Verifier toutes les actions (CRUD)

3. **Connexion en tant qu'Employe avec Role**
   - Verifier que seuls les modules autorises sont visibles
   - Verifier les permissions specifiques (view/create/edit/delete)
   - Tenter d'acceder a un module non autorise (doit etre bloque)

4. **Connexion en tant qu'Employe sans Role**
   - Verifier l'acces limite aux modules de base uniquement
   - Tenter d'acceder a d'autres modules (doit etre bloque)

## Notes Importantes

- Les permissions sont verifiees en temps reel
- Un changement de role ou de permissions prend effet immediatement
- Les Super Admins et Admins bypassent tous les controles de permissions
- Les employes sans role ont un acces minimal pour des raisons de securite
- Le module RH a une logique speciale : "Mon espace RH" est accessible a tous, mais la gestion complete RH necessite des permissions

## Recommandations

1. **Toujours assigner un role** aux employes pour un controle precis des acces
2. **Creer des roles specifiques** selon les fonctions (Commercial, Comptable, Chef de Projet, etc.)
3. **Suivre le principe du moindre privilege** : donner uniquement les acces necessaires
4. **Revoir regulierement** les permissions des roles pour s'assurer qu'elles sont appropriees
5. **Former les utilisateurs** sur les limitations de leur role

## Date de Mise a Jour
30 Janvier 2026
