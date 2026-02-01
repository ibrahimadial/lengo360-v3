# Système de Permissions Granulaires par Sous-Menu

## Vue d'ensemble

Le système de permissions granulaires permet aux administrateurs de contrôler l'accès aux sous-menus de chaque module avec une précision au niveau CRUD (Créer, Lire, Modifier, Supprimer).

## Architecture

### Tables de base de données

#### 1. `sub_menu_items`
Définit tous les sous-menus disponibles dans l'application.

**Colonnes :**
- `id` : Identifiant unique
- `module_key` : Module parent (crm, accounting, hr, etc.)
- `sub_menu_key` : Clé unique du sous-menu
- `sub_menu_name` : Nom affiché
- `description` : Description du sous-menu
- `icon` : Icône Lucide React
- `route` : Route associée
- `display_order` : Ordre d'affichage
- `is_active` : Actif/Inactif

#### 2. `role_sub_menu_permissions`
Associe les rôles aux sous-menus avec les permissions CRUD.

**Colonnes :**
- `id` : Identifiant unique
- `role_id` : Référence au rôle
- `sub_menu_id` : Référence au sous-menu
- `can_view` : Peut voir
- `can_create` : Peut créer
- `can_update` : Peut modifier
- `can_delete` : Peut supprimer

### Fonction RPC

```sql
get_user_sub_menu_permissions(user_id uuid)
```
Retourne toutes les permissions des sous-menus pour un utilisateur donné.

## Modules avec sous-menus pré-configurés

### 1. CRM (10 sous-menus)
- Tableau de bord
- Contacts
- Opportunités
- Tâches
- Interactions
- Calendrier
- Documents
- Emails
- WhatsApp
- Rapports

### 2. Comptabilité (14 sous-menus)
- Tableau de bord
- Plan comptable
- Journaux
- Écritures
- Grand livre
- Balance
- États financiers
- TVA
- Banques
- Caisse
- Virements
- Borderaux
- Dépenses
- Impôts & taxes

### 3. Ressources Humaines (10 sous-menus)
- Tableau de bord
- Employés
- Recrutement
- Pointage
- Congés
- Notes de frais
- Paie
- Documents RH
- Affectations
- Compétences

### 4. Stock (5 sous-menus)
- Tableau de bord
- Entrepôts
- Mouvements
- Réapprovisionnement
- Statistiques

### 5. Projets (5 sous-menus)
- Tableau de bord
- Projets
- Tâches
- Calendrier
- Rapports

### 6. Promotion (3 sous-menus)
- Emailing
- SMS
- Note Pro

### 7. Juridique (5 sous-menus)
- Contrats
- Contentieux
- Consultants
- Cabinets
- Honoraires

### 8. Partenariats (4 sous-menus)
- Partenaires
- Contrats
- Opportunités
- Activités

## Utilisation

### Côté Administration

1. **Accéder au gestionnaire de rôles**
   - Menu : Paramètres → Utilisateurs et rôles → Rôles

2. **Gérer les permissions d'un rôle**
   - Cliquer sur "Gérer les permissions" sur une carte de rôle
   - Deux onglets disponibles :
     - **Permissions par module** : Permissions globales (ancien système)
     - **Permissions granulaires** : Permissions par sous-menu (nouveau)

3. **Configuration des permissions granulaires**
   - Les modules sont regroupés et pliables/dépliables
   - Chaque sous-menu peut avoir 4 permissions :
     - 👁️ Voir
     - ➕ Créer
     - ✏️ Modifier
     - 🗑️ Supprimer
   - Sauvegarde automatique à chaque changement
   - Bouton "Tout activer/désactiver" par module

### Règles automatiques

1. **Activation automatique de "Voir"**
   - Si vous activez Créer, Modifier ou Supprimer, "Voir" s'active automatiquement

2. **Désactivation en cascade**
   - Si vous désactivez "Voir", toutes les autres permissions sont désactivées automatiquement

3. **Masquage des modules**
   - Si aucun sous-menu n'est accessible dans un module, le module entier est invisible pour l'utilisateur

### Côté Développement

#### Hook personnalisé : `useSubMenuPermissions`

```typescript
import { useSubMenuPermissions } from '../hooks/useSubMenuPermissions';

function MyComponent() {
  const {
    canView,
    canCreate,
    canUpdate,
    canDelete,
    getPermissions,
    getAccessibleSubMenus,
    hasAccessToModule,
    loading,
    refresh
  } = useSubMenuPermissions();

  // Vérifier une permission
  if (!canView('crm_contacts')) {
    return <div>Accès refusé</div>;
  }

  // Obtenir toutes les permissions d'un sous-menu
  const perms = getPermissions('crm_contacts');

  // Vérifier si un module est accessible
  const hasCrmAccess = await hasAccessToModule('crm');

  return (
    <div>
      {canCreate('crm_contacts') && (
        <button>Créer un contact</button>
      )}
    </div>
  );
}
```

#### Composant : `SubMenuPermissionsManager`

```typescript
import SubMenuPermissionsManager from './components/users/SubMenuPermissionsManager';

<SubMenuPermissionsManager
  roleId={roleId}
  onPermissionsChange={() => {
    // Callback quand les permissions changent
  }}
/>
```

## Avantages

1. **Contrôle ultra-précis** : Définir exactement ce que chaque employé peut voir et faire
2. **Principe du moindre privilège** : Limiter l'accès au strict nécessaire
3. **Meilleure organisation** : Interface adaptée à chaque rôle
4. **Sécurité renforcée** : Éviter les accès involontaires
5. **Flexibilité** : Combiner avec les permissions par module

## Cas d'usage

### Exemple 1 : Commercial Junior
- **CRM → Contacts** : Voir, Créer, Modifier
- **CRM → Interactions** : Voir, Créer
- **CRM → Tâches** : Voir, Créer, Modifier
- Pas d'accès aux Opportunités, Rapports, Documents

### Exemple 2 : Comptable
- **Comptabilité → Écritures** : Voir, Créer
- **Comptabilité → Grand livre** : Voir
- **Comptabilité → Balance** : Voir
- Pas d'accès au Plan comptable, TVA (réservés au Chef comptable)

### Exemple 3 : Manager RH
- **RH → Employés** : Voir, Créer, Modifier
- **RH → Congés** : Voir, Créer, Modifier, Supprimer
- **RH → Pointage** : Voir
- **RH → Paie** : Voir (pas de modification)

## Migration et compatibilité

### Coexistence avec l'ancien système
Le système de permissions par module (`role_permissions`) continue de fonctionner en parallèle. Les deux systèmes sont complémentaires :

1. **Permissions par module** : Contrôle l'accès au module entier
2. **Permissions granulaires** : Contrôle l'accès aux sous-menus

### Recommandation
Pour une sécurité optimale, utilisez les deux niveaux :
1. Activez le module avec `role_permissions`
2. Affinez avec `role_sub_menu_permissions`

## Performance

### Optimisations
- Index sur `module_key`, `sub_menu_key`, `role_id`, `sub_menu_id`
- Fonction RPC optimisée avec un seul appel SQL
- Cache côté client dans le hook
- Chargement paresseux des permissions

### Recommandations
- Utiliser `getAccessibleSubMenus()` pour charger d'un coup tous les sous-menus accessibles
- Éviter d'appeler `canView()` dans une boucle serrée
- Utiliser `refresh()` uniquement quand nécessaire

## Sécurité

### RLS (Row Level Security)
- `sub_menu_items` : Lecture publique pour tous les utilisateurs authentifiés
- `role_sub_menu_permissions` : Lecture/écriture limitée aux admins de la même entreprise

### Validation
- Les permissions sont vérifiées côté serveur via RPC
- Les queries Supabase utilisent les policies RLS
- Pas de confiance aveugle au frontend

## Maintenance

### Ajouter un nouveau sous-menu

```sql
INSERT INTO sub_menu_items (
  module_key,
  sub_menu_key,
  sub_menu_name,
  description,
  icon,
  route,
  display_order
) VALUES (
  'crm',
  'crm_campaigns',
  'Campagnes',
  'Gestion des campagnes marketing',
  'Megaphone',
  '/crm/campaigns',
  11
);
```

### Désactiver un sous-menu

```sql
UPDATE sub_menu_items
SET is_active = false
WHERE sub_menu_key = 'crm_whatsapp';
```

## Dépannage

### Les permissions ne se chargent pas
1. Vérifier que l'utilisateur a un `role_id` dans `profiles`
2. Vérifier les policies RLS sur les tables
3. Vérifier que `get_user_sub_menu_permissions` est exécutable

### Un sous-menu n'apparaît pas
1. Vérifier que `is_active = true` dans `sub_menu_items`
2. Vérifier les permissions dans `role_sub_menu_permissions`
3. Vérifier que le module parent est accessible

### Conflit de permissions
Les permissions granulaires sont PLUS restrictives que les permissions par module :
- Si le module est bloqué → Tout est bloqué
- Si le module est autorisé → Les sous-menus suivent leurs permissions granulaires

## Support

Pour toute question ou problème, consultez :
- La documentation technique dans `/docs`
- Les migrations dans `/supabase/migrations`
- Le code source dans `/src/components/users` et `/src/hooks`
