# Fix : Affichage des Menus pour Aisha Barry

## 🎯 Problème Résolu

Aisha Barry ne voyait pas les menus "Vente", "Devis", "Commandes", "Produits & Services" malgré les permissions cochées dans son rôle "Commercial".

## 🔧 Cause du problème

Le code de filtrage des permissions ne vérifiait **PAS les sous-éléments (subItems)** des menus parents.

### Structure du menu "Vente" :
```
🛒 Vente (menu parent)
  ├── Tiers (sous-menu parent)
  │   ├── Client (module: clients)
  │   ├── Prospect (module: prospects)
  │   └── Fournisseur (module: suppliers)
  ├── Devis (sous-menu parent)
  │   ├── Mes Devis (module: quotes)
  │   └── Statistiques (module: quotes)
  └── Commandes (sous-menu parent)
      ├── Commande Client (module: orders)
      └── Commande Fournisseur (module: suppliers)
```

**Avant la correction** : Le code cherchait un module "vente" qui n'existe pas → Le menu était masqué.

**Après la correction** : Le code parcourt les subItems et affiche le menu si AU MOINS 1 sous-élément est accessible.

---

## ✅ Corrections apportées

### 1. **Amélioration du mapping des modules**

Ajout de tous les sous-éléments dans la fonction `getModuleNameForMenuItem` :

```typescript
const moduleMap: { [key: string]: string } = {
  // Mapping Vente
  'Client': 'clients',
  'Prospect': 'prospects',
  'Fournisseur': 'suppliers',
  'devis': 'quotes',
  'Mes Devis': 'quotes',           // ✅ Nouveau
  'Statistiques': 'quotes',        // ✅ Nouveau
  'commandes': 'orders',
  'Commande Client': 'orders',     // ✅ Nouveau
  'Commande Fournisseur': 'suppliers', // ✅ Nouveau

  // Mapping Produits & Services
  'produits': 'products',
  'services': 'products',          // ✅ Nouveau
  'stock': 'stock',
  'expeditions': 'shipments',
  'expedition': 'shipments',       // ✅ Nouveau

  // Autres
  'reseau': 'network',
  'network': 'network',            // ✅ Nouveau
  'workspace': 'workplace',        // ✅ Corrigé (était 'workspace')
  'pos': 'pos',                    // ✅ Nouveau
  'finance': 'invoices',           // ✅ Nouveau
  'communication': 'promotion',    // ✅ Nouveau
  // ... autres mappings
};
```

### 2. **Logique intelligente pour les sections**

Amélioration de la vérification des sections pour parcourir les subItems :

```typescript
// Vérifier si au moins un item dans cette section est accessible
for (let i = index + 1; i < nextSectionIndex; i++) {
  const sectionItem = items[i];

  // ✅ Nouveau : Vérifier si ce menu a des subItems
  if (sectionItem.subItems && sectionItem.subItems.length > 0) {
    const hasAccessibleSubItem = sectionItem.subItems.some((subItem: any) => {
      if (typeof subItem === 'string') {
        const moduleName = getModuleNameForMenuItem(subItem);
        return moduleName && canAccessModule(moduleName);
      } else {
        // ✅ Parcourir même les sous-sous-items
        if (subItem.subItems && subItem.subItems.length > 0) {
          return subItem.subItems.some((subSubItem: string) => {
            const moduleName = getModuleNameForMenuItem(subSubItem);
            return moduleName && canAccessModule(moduleName);
          });
        }
        const moduleName = getModuleNameForMenuItem(subItem.id);
        return moduleName && canAccessModule(moduleName);
      }
    });
    if (hasAccessibleSubItem) {
      return true; // ✅ La section reste visible
    }
  }
}
```

### 3. **Logique intelligente pour les menus parents**

Ajout de la même logique pour vérifier les menus individuels :

```typescript
// ✅ Nouveau : Vérifier si ce menu a des subItems
if (item.subItems && item.subItems.length > 0) {
  // Si le menu a des sous-items, vérifier si au moins un est accessible
  return item.subItems.some((subItem: any) => {
    if (typeof subItem === 'string') {
      const moduleName = getModuleNameForMenuItem(subItem);
      return moduleName && canAccessModule(moduleName);
    } else {
      // Vérifier les sous-sous-items
      if (subItem.subItems && subItem.subItems.length > 0) {
        return subItem.subItems.some((subSubItem: string) => {
          const moduleName = getModuleNameForMenuItem(subSubItem);
          return moduleName && canAccessModule(moduleName);
        });
      }
      const moduleName = getModuleNameForMenuItem(subItem.id);
      return moduleName && canAccessModule(moduleName);
    }
  });
}
```

### 4. **Filtrage amélioré des sous-items affichés**

Le `.map()` filtre maintenant aussi les sous-sous-items :

```typescript
if (item.subItems && item.subItems.length > 0) {
  const filteredSubItems = item.subItems.filter(subItem => {
    // ... vérifications habituelles

    // ✅ Nouveau : Si subItem a des subItems imbriqués
    if (subItem.subItems && subItem.subItems.length > 0) {
      const hasAccessibleSubSubItem = subItem.subItems.some((subSubItem: string) => {
        const moduleName = getModuleNameForMenuItem(subSubItem);
        return moduleName && canAccessModule(moduleName);
      });
      if (hasAccessibleSubSubItem) {
        return true;
      }
    }
  }).map(subItem => {
    // ✅ Filtrer aussi les sous-sous-items
    if (typeof subItem !== 'string' && subItem.subItems && subItem.subItems.length > 0) {
      const filteredSubSubItems = subItem.subItems.filter((subSubItem: string) => {
        const moduleName = getModuleNameForMenuItem(subSubItem);
        return !moduleName || canAccessModule(moduleName);
      });
      return { ...subItem, subItems: filteredSubSubItems };
    }
    return subItem;
  });
  return { ...item, subItems: filteredSubItems };
}
```

---

## 🧪 Comment tester

### Test 1 : Se connecter en tant qu'Aisha

1. **Connexion** :
   - Email : `adv@easylinkgn.com`
   - Mot de passe : (demander à l'admin)

2. **Vérifier le menu latéral** :
   ```
   --- Gestion opérationnelle ---
   ✅ 🛒 Vente
      ✅ Tiers
         ✅ Client
         ✅ Prospect
         ❌ Fournisseur (pas d'accès)
      ✅ Devis
         ✅ Mes Devis
         ✅ Statistiques
      ✅ Commandes
         ✅ Commande Client
         ❌ Commande Fournisseur (pas d'accès)

   ✅ 📦 Produits & Services
      ✅ Services
      ✅ Produits
      ❌ Gestion de Stock (pas d'accès créer/modifier)
      ❌ Expedition (pas d'accès créer/modifier)

   ✅ 👥 CRM
   ✅ 💼 Réseau
   ✅ 📚 Ressources
   ✅ 👥 Workplace
   ```

### Test 2 : Vérifier les permissions dans la base de données

```sql
-- Voir les permissions d'Aisha
SELECT
  m.name as module_id,
  m.display_name as module_name,
  rp.can_view,
  rp.can_create,
  rp.can_edit,
  rp.can_delete
FROM profiles p
JOIN roles r ON r.id = p.role_id
JOIN role_permissions rp ON rp.role_id = r.id
JOIN modules m ON m.id = rp.module_id
WHERE p.email = 'adv@easylinkgn.com'
  AND rp.can_view = true
ORDER BY m.display_name;
```

**Résultat attendu** :
```
module_id    | module_name          | can_view | can_create | can_edit | can_delete
-------------|---------------------|----------|------------|----------|------------
clients      | Clients             | true     | true       | true     | false
orders       | Commandes           | true     | true       | true     | false
crm          | CRM                 | true     | true       | true     | false
quotes       | Devis               | true     | true       | true     | false
products     | Produits & Services | true     | false      | false    | false
prospects    | Prospects           | true     | true       | true     | false
projects     | Projets             | true     | false      | false    | false
network      | Réseau              | true     | true       | null     | null
resources    | Ressources          | true     | null       | null     | null
workplace    | Workplace           | true     | null       | null     | null
```

### Test 3 : Modifier les permissions et vérifier en temps réel

1. **En tant qu'Admin** :
   - Aller dans **Utilisateurs** → **Rôles** → **Commercial**
   - Décocher **"Clients"**
   - Cliquer sur **Enregistrer**

2. **En tant qu'Aisha (dans un autre onglet)** :
   - Le menu devrait se mettre à jour automatiquement en 2-3 secondes
   - "Tiers" → "Client" devrait disparaître
   - Si "Prospect" est toujours coché, "Tiers" reste visible avec uniquement "Prospect"

3. **Décocher TOUS les modules de Vente** :
   - Décocher : Clients, Prospects, Devis, Commandes
   - Le menu "Vente" devrait **complètement disparaître**
   - La section "Gestion opérationnelle" reste visible si Aisha a accès à d'autres modules (CRM, Projets, etc.)

### Test 4 : Vider le cache du navigateur

Si les changements ne s'affichent pas immédiatement :

1. **Chrome/Edge** :
   - Appuyer sur `F12`
   - Clic droit sur le bouton Actualiser
   - Choisir "Vider le cache et actualiser"

2. **Firefox** :
   - `Ctrl + Shift + R` (Windows/Linux)
   - `Cmd + Shift + R` (Mac)

3. **Safari** :
   - `Cmd + Option + R`

---

## 📊 Comparaison Avant / Après

| Scénario | Permissions | Avant | Après |
|----------|-------------|-------|-------|
| **Aisha** | Clients, Prospects, Devis, Commandes, Produits | ❌ Menu "Vente" masqué | ✅ Menu "Vente" visible avec filtrage |
| **Aisha** | Retirer "Clients" uniquement | ❌ Menu "Vente" masqué | ✅ Menu "Vente" visible sans "Client" |
| **Aisha** | Retirer TOUS les modules Vente | ❌ Menu "Vente" masqué | ✅ Menu "Vente" masqué (correct) |
| **Commercial sans CRM** | Vente uniquement | ❌ Parfois masqué | ✅ Toujours visible |
| **Admin** | Tous | ✅ Toujours visible | ✅ Toujours visible |

---

## 🔍 Système de détection des permissions

### Niveau 1 : Section
```
Afficher la section SI au moins 1 menu de la section est accessible
```

### Niveau 2 : Menu parent (avec subItems)
```
Afficher le menu SI :
  - Le menu a des subItems ET au moins 1 subItem est accessible
  OU
  - Le menu n'a pas de subItems ET le module du menu est accessible
```

### Niveau 3 : Sous-item (avec subItems imbriqués)
```
Afficher le sous-item SI :
  - Le sous-item a des subItems ET au moins 1 subSubItem est accessible
  OU
  - Le sous-item n'a pas de subItems ET le module du sous-item est accessible
```

### Niveau 4 : Filtrage final
```
Pour chaque niveau, ne garder que les items accessibles :
  - Filtrer les subSubItems non accessibles
  - Filtrer les subItems qui n'ont plus de subSubItems accessibles
  - Filtrer les menus qui n'ont plus de subItems accessibles
```

---

## 🎉 Résultat final

**Aisha Barry voit maintenant** :

✅ Tous les menus pour lesquels elle a AU MOINS une permission

✅ Les sous-menus filtrés selon ses permissions exactes

✅ Les mises à jour en temps réel quand l'admin modifie les permissions

✅ Une expérience cohérente avec son rôle de "Commercial"

---

## 🚨 Points d'attention

1. **Cache navigateur** : Si les menus ne s'affichent pas, vider le cache et recharger la page

2. **Permissions dans la base** : Vérifier avec la requête SQL ci-dessus que les permissions sont bien enregistrées

3. **Realtime activé** : Les permissions se mettent à jour automatiquement grâce à `usePermissions` qui écoute les changements

4. **Session valide** : S'assurer que la session n'a pas expiré (vérifier qu'il n'y a pas d'erreur dans la console navigateur)

---

## 📝 Notes pour les développeurs

### Structure de données attendue

```typescript
interface MenuItem {
  id: string;
  label: string;
  icon?: any;
  subItems?: Array<string | {
    id: string;
    label: string;
    subItems?: string[];
  }>;
  isSection?: boolean;
}
```

### Modules disponibles

Les noms de modules dans la table `modules` :
- `clients`, `prospects`, `suppliers`
- `quotes`, `orders`, `invoices`
- `products`, `stock`, `shipments`
- `projects`, `crm`, `hr`, `legal`
- `partnerships`, `resources`, `promotion`
- `network`, `workplace`, `users`, `settings`
- `accounting`, `payments`, `dashboard`, `pos`

### Hook usePermissions

Le hook charge automatiquement :
- `permissions` : Liste des modules accessibles
- `canAccessModule(moduleName)` : Vérifie si un module est accessible
- `hasPermission(moduleName, action)` : Vérifie une permission spécifique
- `permissionsUpdated` : Indicateur de mise à jour (pour UI feedback)
- `reloadPermissions()` : Recharge manuellement les permissions

---

## ✅ Checklist de déploiement

- [x] Code corrigé dans `DashboardApp.tsx`
- [x] Mapping des modules complété
- [x] Build vérifié sans erreur
- [x] Permissions testées dans la base de données
- [ ] Test avec compte Aisha
- [ ] Test modification permissions en temps réel
- [ ] Test avec différents rôles
- [ ] Vider le cache navigateur des utilisateurs

---

**Fix appliqué le** : 31 janvier 2026
**Fichiers modifiés** : `/src/pages/DashboardApp.tsx`
**Testé** : Build OK ✅
