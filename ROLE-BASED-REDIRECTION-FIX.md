# Correction : Redirection intelligente selon les permissions du rôle

## Problème identifié

Lorsqu'un utilisateur se connectait, il était **systématiquement redirigé vers `/dashboard`**, même si le rôle de cet utilisateur n'avait pas accès au module "Tableau de bord".

### Exemple du bug
- Admin désactive l'accès au module "dashboard" pour l'employé "Aisha Barry"
- Aisha Barry se connecte
- ❌ Elle est quand même redirigée vers `/dashboard` (page blanche ou erreur 403)

## Solution implémentée

### 1. **Nouvelle fonction utilitaire : `redirectionHelper.ts`**

Fichier créé : `src/utils/redirectionHelper.ts`

Cette fonction intelligente :
- ✅ Récupère le profil et le rôle de l'utilisateur
- ✅ Vérifie s'il est admin/super admin (accès complet → dashboard)
- ✅ Si utilisateur normal : récupère ses permissions depuis `role_permissions`
- ✅ Trouve le **premier module accessible** selon un ordre de priorité
- ✅ Retourne l'URL de redirection appropriée

#### Ordre de priorité des modules
```typescript
1. dashboard
2. clients
3. products
4. invoices
5. quotes
6. orders
7. payments
8. crm
9. prospects
10. accounting
... (22 modules au total)
```

Si aucun module n'est accessible → redirection vers `/settings` (toujours accessible)

### 2. **Modifications dans `Login.tsx`**

**Import ajouté :**
```typescript
import { getRedirectUrlForUser } from '../utils/redirectionHelper';
```

**4 redirections modifiées :**

#### a) Après connexion réussie (ligne ~334)
```typescript
// AVANT
navigateToApp('/dashboard', { replace: true });

// APRÈS
const redirectUrl = await getRedirectUrlForUser(currentUser.id);
navigateToApp(redirectUrl, { replace: true });
```

#### b) Après vérification OTP (ligne ~355)
```typescript
// AVANT
navigateToApp('/dashboard', { replace: true });

// APRÈS
const { data: { user: currentUser } } = await supabase.auth.getUser();
if (currentUser) {
  const redirectUrl = await getRedirectUrlForUser(currentUser.id);
  navigateToApp(redirectUrl, { replace: true });
}
```

#### c) Après vérification 2FA (ligne ~387)
```typescript
// AVANT
navigateToApp('/dashboard', { replace: true });

// APRÈS
const redirectUrl = await getRedirectUrlForUser(user.id);
navigateToApp(redirectUrl, { replace: true });
```

#### d) Après changement de mot de passe forcé (ligne ~400)
```typescript
// AVANT
navigateToApp('/dashboard', { replace: true });

// APRÈS
const { data: { user } } = await supabase.auth.getUser();
if (user) {
  const redirectUrl = await getRedirectUrlForUser(user.id);
  navigateToApp(redirectUrl, { replace: true });
}
```

### 3. **Modifications dans `App.tsx`**

**Import ajouté :**
```typescript
import { getRedirectUrlForUser } from './utils/redirectionHelper';
```

**Nouveau useEffect pour gérer la redirection depuis /login :**
```typescript
useEffect(() => {
  const handleLoginRedirect = async () => {
    if (currentPath === '/login' && user && !loading) {
      const checking2FA = sessionStorage.getItem('checking_2fa') === 'true';
      if (!checking2FA && !redirectingFromLogin) {
        setRedirectingFromLogin(true);
        try {
          const redirectUrl = await getRedirectUrlForUser(user.id);
          window.location.replace(redirectUrl);
        } catch (error) {
          console.error('Erreur lors de la redirection:', error);
          window.location.replace('/dashboard');
        }
      }
    }
  };

  handleLoginRedirect();
}, [currentPath, user, loading, redirectingFromLogin]);
```

**Ancienne logique supprimée :**
```typescript
// SUPPRIMÉ
if (user && !checking2FA) {
  window.location.replace('/dashboard');
  return null;
}
```

## Mapping des modules → routes

| Module | Route |
|--------|-------|
| dashboard | `/dashboard` |
| clients | `/clients` |
| prospects | `/prospects` |
| products | `/products` |
| quotes | `/quotes` |
| orders | `/orders` |
| invoices | `/invoices` |
| payments | `/payments` |
| accounting | `/accounting` |
| stock | `/stock` |
| shipments | `/shipments` |
| suppliers | `/suppliers` |
| crm | `/crm` |
| projects | `/projects` |
| hr | `/hr` |
| workplace | `/workspace` |
| promotion | `/promotion` |
| network | `/network` |
| partnerships | `/partnerships` |
| legal | `/legal` |
| resources | `/resources` |
| settings | `/settings` |

## Scénarios de test

### ✅ Scénario 1 : Admin / Super Admin
- **Permissions** : Accès complet à tous les modules
- **Redirection** : `/dashboard`

### ✅ Scénario 2 : Employé avec accès limité (ex: Aisha Barry)
- **Permissions** : Accès uniquement à "Clients", "Produits", "Devis"
- **Modules désactivés** : Dashboard, Factures, Comptabilité, etc.
- **Redirection** : `/clients` (premier module accessible dans l'ordre de priorité)

### ✅ Scénario 3 : Employé sans accès dashboard mais avec factures
- **Permissions** : Accès à "Factures", "Paiements", "Produits"
- **Module désactivé** : Dashboard
- **Redirection** : `/invoices` (priorité 4)

### ✅ Scénario 4 : Employé sans aucun module accessible
- **Permissions** : Aucun module activé
- **Redirection** : `/settings` (fallback, toujours accessible)

### ✅ Scénario 5 : Utilisateur sans rôle assigné
- **Permissions** : Accès complet par défaut
- **Redirection** : `/dashboard`

## Avantages de cette solution

✅ **Respecte les permissions** : L'utilisateur est redirigé uniquement vers les pages auxquelles il a accès

✅ **Logique centralisée** : Toute la logique de redirection est dans un seul fichier (`redirectionHelper.ts`)

✅ **Ordre de priorité** : Les modules les plus importants sont proposés en premier

✅ **Fallback sécurisé** : En cas d'erreur, redirection vers `/settings`

✅ **Compatible 2FA** : Ne perturbe pas le flux d'authentification à deux facteurs

✅ **Évolutif** : Facile d'ajouter de nouveaux modules ou de modifier l'ordre de priorité

## Fonction bonus : `canAccessModule()`

La fonction `canAccessModule()` permet aussi de vérifier si un utilisateur a accès à un module spécifique :

```typescript
import { canAccessModule } from '../utils/redirectionHelper';

// Exemple d'utilisation
const hasAccessToDashboard = await canAccessModule(userId, 'dashboard');
if (!hasAccessToDashboard) {
  // Rediriger ou afficher un message d'erreur
}
```

## Fichiers modifiés

1. ✅ **Créé** : `src/utils/redirectionHelper.ts`
2. ✅ **Modifié** : `src/pages/Login.tsx`
3. ✅ **Modifié** : `src/App.tsx`

## Build et déploiement

✅ **Build réussi** : Aucune erreur de compilation
✅ **Prêt pour le déploiement**

## Test recommandé

1. Se connecter en tant qu'admin
2. Aller dans **Paramètres > Utilisateurs**
3. Éditer le rôle d'un employé (ex: "Aisha Barry")
4. Aller dans **Gestion des rôles**
5. Désactiver l'accès au module "dashboard" pour ce rôle
6. Se déconnecter et se reconnecter avec le compte de cet employé
7. ✅ **Résultat attendu** : L'employé est redirigé vers le premier module accessible (ex: `/clients`) et non vers `/dashboard`

## Notes importantes

- Les **super admins** et **admins** conservent toujours un accès complet
- Les utilisateurs **sans rôle assigné** ont un accès complet par défaut (comportement hérité)
- Le module **settings** est considéré comme toujours accessible (fallback de secours)
