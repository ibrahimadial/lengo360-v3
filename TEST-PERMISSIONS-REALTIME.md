# Test des Permissions en Temps Réel

## Ce qui a été implémenté

### 1. **Système Realtime activé**
- ✅ `role_permissions` : écoute les changements (INSERT, UPDATE, DELETE)
- ✅ `profiles` : écoute les changements de rôle (role_id)

### 2. **Hook usePermissions amélioré**
```typescript
- useCallback pour optimiser loadPermissions
- Subscription Realtime sur role_permissions
- Subscription Realtime sur profile (changement de rôle)
- Indicateur permissionsUpdated qui s'active pendant 3 secondes
- Fonction reloadPermissions pour forcer le rechargement
```

### 3. **Notification visuelle dans DashboardApp**
- Notification bleue animée en haut à droite
- Affiche "Permissions mises à jour"
- Bouton "Actualiser" pour recharger la page
- Animation slide-in-right
- Disparaît automatiquement après 3 secondes

### 4. **Triggers automatiques**
- `notify_permission_change()` : crée une notification dans la table notifications
- `notify_role_change()` : notifie quand le rôle d'un utilisateur change
- Les notifications sont créées pour TOUS les utilisateurs ayant ce rôle

---

## Comment tester

### Test 1 : Retirer une permission
1. **Admin** : Se connecter en tant qu'admin
2. Aller dans **Paramètres → Utilisateurs & Rôles → Rôles**
3. Cliquer sur "Gérer les permissions" du rôle "Commercial"
4. **Décocher** par exemple "Créer" sur le module "Devis"
5. Cliquer sur "Enregistrer"

6. **Aisha (Commercial)** :
   - Devrait voir une notification bleue en haut à droite
   - "Permissions mises à jour"
   - Si elle clique sur "Actualiser", la page se recharge
   - Elle ne peut plus créer de devis

### Test 2 : Ajouter une permission
1. **Admin** :
2. Aller dans les permissions du rôle "Commercial"
3. **Cocher** "Supprimer" sur "Clients"
4. Enregistrer

5. **Aisha** :
   - Notification apparaît immédiatement
   - Après actualisation, elle peut maintenant supprimer des clients

### Test 3 : Changer le rôle d'un utilisateur
1. **Admin** :
2. Aller dans **Paramètres → Utilisateurs & Rôles → Utilisateurs**
3. Trouver Aisha Barry
4. Changer son rôle de "Commercial" à "Manager" (si existe)

5. **Aisha** :
   - Notification apparaît : "Changement de rôle"
   - Ses permissions sont rechargées automatiquement
   - Accès à plus de modules

### Test 4 : Retirer complètement l'accès à un module
1. **Admin** :
2. Permissions du rôle "Commercial"
3. **Décocher toutes les cases** (Voir, Créer, Modifier, Supprimer) pour "CRM"
4. Enregistrer

5. **Aisha** :
   - Notification apparaît
   - Le module CRM disparaît du menu
   - Si elle essaie d'y accéder directement, elle est bloquée

---

## Architecture technique

### Flux des changements
```
Admin modifie permissions
    ↓
Supabase UPDATE role_permissions
    ↓
Trigger notify_permission_change()
    ↓
INSERT dans notifications
    ↓
Realtime broadcast aux clients connectés
    ↓
usePermissions écoute le changement
    ↓
loadPermissions() rechargé
    ↓
permissionsUpdated = true (3 secondes)
    ↓
DashboardApp affiche notification
    ↓
Utilisateur actualise ou attend
    ↓
Permissions appliquées
```

### Tables impliquées
- `role_permissions` : Stocke les permissions par rôle
- `profiles` : Stocke le role_id de chaque utilisateur
- `notifications` : Notifications système
- `modules` : Liste des modules disponibles

### Fonctions créées
- `notify_permission_change()` : Trigger sur role_permissions
- `notify_role_change()` : Trigger sur profiles
- Ces fonctions sont SECURITY DEFINER (exécutées avec droits admin)

---

## Points importants

### Sécurité
✅ Les utilisateurs ne voient QUE leurs propres changements de permissions
✅ Pas de fuite de données entre entreprises (company_id filtré)
✅ Les triggers créent des notifications individuelles par utilisateur

### Performance
✅ Realtime utilise WebSockets (pas de polling)
✅ useCallback évite les re-renders inutiles
✅ La notification disparaît automatiquement après 3 secondes
✅ Un seul rechargement de permissions par changement

### UX
✅ Notification claire et visible
✅ Bouton pour actualiser immédiatement
✅ Animation fluide
✅ Message explicite

---

## Résolution de problèmes

### La notification n'apparaît pas
1. Vérifier que Realtime est activé sur la table
2. Ouvrir la console : il doit y avoir un channel "role-permissions-changes"
3. Vérifier les erreurs Supabase dans la console

### Les permissions ne se rechargent pas
1. Actualiser manuellement la page
2. Vérifier que l'utilisateur a un role_id valide
3. Vérifier dans la console si loadPermissions() est appelé

### Les anciens accès restent disponibles
1. Cliquer sur "Actualiser" dans la notification
2. Ou recharger la page (F5)
3. Les composants React gardent leur état tant qu'on ne recharge pas

---

## Exemple concret : Restriction d'Aisha

**Avant** (permissions actuelles d'Aisha - rôle Commercial) :
- ✅ Clients : Voir, Créer, Modifier (❌ Supprimer)
- ✅ Prospects : Voir, Créer, Modifier (❌ Supprimer)
- ✅ Devis : Voir, Créer, Modifier (❌ Supprimer)
- ✅ Commandes : Voir, Créer, Modifier (❌ Supprimer)
- ✅ Produits : Voir, Créer, Modifier (❌ Supprimer)
- ✅ CRM : Voir, Créer, Modifier (❌ Supprimer)
- ✅ Réseau : Voir, Créer
- ✅ Ressources : Voir
- ✅ Workplace : Voir

**Pour tester - Retirer l'accès CRM** :
1. Admin déselectionne toutes les permissions CRM pour le rôle "Commercial"
2. Aisha reçoit notification instantanément
3. Après actualisation, CRM disparaît de son menu

**Pour tester - Empêcher la création de devis** :
1. Admin déselectionne "Créer" pour Devis
2. Aisha reçoit notification
3. Le bouton "Nouveau devis" devient grisé ou disparaît
