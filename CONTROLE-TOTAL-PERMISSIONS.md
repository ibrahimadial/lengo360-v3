# Controle Total des Permissions - Configuration Stricte

## Probleme Initial

Aisha Barry avec le role "Commercial" pouvait voir le "Tableau de bord" et "Parametres" meme si ces permissions etaient desactivees (`can_view: false`) dans sa configuration de role.

## Solution Appliquee

### Controle Strict des Permissions

**AVANT** : Les modules Dashboard, Parametres, Workspace, Reseau et Statistiques etaient accessibles par defaut a TOUS les utilisateurs.

**MAINTENANT** : SEULS les modules Profil et Support sont accessibles sans permission explicite. TOUS les autres modules (y compris Dashboard et Parametres) necessitent une permission explicite dans la base de donnees.

## Modules Toujours Accessibles (Sans Permission)

Uniquement 2 modules :
1. **Profil** - Pour gerer son profil personnel
2. **Support** - Pour demander de l'aide

## Tous Les Autres Modules Necessitent des Permissions

Y compris :
- Dashboard (Tableau de bord)
- Parametres
- Clients
- Prospects
- Devis
- Commandes
- Factures
- Paiements
- Comptabilite
- Produits
- Stock
- CRM
- RH (sauf "Mon espace RH")
- Workspace
- Communication
- Reseau
- Juridique
- Partenariats
- Ressources
- etc.

## Comment Verifier les Permissions d'un Utilisateur

### 1. Voir les Permissions dans la Base de Donnees

```sql
-- Remplacer 'EMAIL_UTILISATEUR' par l'email de l'utilisateur
SELECT
  p.first_name,
  p.last_name,
  p.email,
  r.name as role_name,
  m.name as module_name,
  rp.can_view,
  rp.can_create,
  rp.can_edit,
  rp.can_delete
FROM profiles p
JOIN roles r ON r.id = p.role_id
JOIN role_permissions rp ON rp.role_id = r.id
JOIN modules m ON m.id = rp.module_id
WHERE p.email = 'EMAIL_UTILISATEUR'
ORDER BY m.name;
```

### 2. Exemple : Permissions d'Aisha Barry (Commercial)

```sql
SELECT
  m.name as module_name,
  rp.can_view,
  rp.can_create,
  rp.can_edit,
  rp.can_delete
FROM role_permissions rp
JOIN modules m ON m.id = rp.module_id
JOIN roles r ON r.id = rp.role_id
WHERE r.name = 'Commercial'
ORDER BY m.name;
```

Resultats actuels :
- clients : view ✓, create ✓, edit ✓, delete ✗
- crm : view ✓, create ✓, edit ✓, delete ✗
- **dashboard : view ✗, create ✗, edit ✗, delete ✗** ← PAS D'ACCES
- invoices : view ✗, create ✗, edit ✗, delete ✗
- orders : view ✓, create ✓, edit ✓, delete ✗
- products : view ✓, create ✓, edit ✓, delete ✗
- prospects : view ✓, create ✓, edit ✓, delete ✗
- quotes : view ✓, create ✓, edit ✓, delete ✗
- workplace : view ✓

## Comment Donner Acces au Dashboard

Si vous voulez qu'Aisha Barry (ou tout autre utilisateur avec le role Commercial) ait acces au Dashboard :

### Option 1 : Via l'Interface (Recommande)

1. Connectez-vous en tant qu'Administrateur
2. Allez dans **Parametres** > **Utilisateurs et Roles**
3. Selectionnez le role "Commercial"
4. Dans les permissions, cochez **"Voir"** pour le module **"Dashboard"**
5. Sauvegardez

### Option 2 : Via SQL

```sql
-- Activer l'acces au dashboard pour le role Commercial
UPDATE role_permissions
SET can_view = true
WHERE role_id = (SELECT id FROM roles WHERE name = 'Commercial')
  AND module_id = (SELECT id FROM modules WHERE name = 'dashboard');
```

## Comment Creer un Role avec Acces Limite

### Exemple : Role "Assistant Commercial"

```sql
-- 1. Creer le role
INSERT INTO roles (company_id, name, is_admin, description)
VALUES (
  'VOTRE_COMPANY_ID',
  'Assistant Commercial',
  false,
  'Peut uniquement consulter les clients et devis'
);

-- 2. Donner les permissions (lecture seule)
INSERT INTO role_permissions (role_id, module_id, can_view, can_create, can_edit, can_delete)
SELECT
  r.id,
  m.id,
  true,  -- can_view
  false, -- can_create
  false, -- can_edit
  false  -- can_delete
FROM roles r
CROSS JOIN modules m
WHERE r.name = 'Assistant Commercial'
  AND m.name IN ('clients', 'quotes', 'dashboard');
```

## Hierarchie des Acces

### Niveau 1 : Super Administrateur
- Acces TOTAL a tous les modules
- Bypass tous les controles de permissions
- Peut gerer tous les utilisateurs et roles

### Niveau 2 : Administrateur
- Acces TOTAL a tous les modules
- Bypass tous les controles de permissions
- Peut gerer tous les utilisateurs et roles

### Niveau 3 : Employe avec Role Assigne
- Acces UNIQUEMENT aux modules definis dans son role
- Permissions strictes (view/create/edit/delete) selon configuration
- Menu filtre : voit UNIQUEMENT ses modules autorises
- **Si can_view = false pour Dashboard, il ne voit PAS le dashboard**

### Niveau 4 : Employe sans Role Assigne
- Acces UNIQUEMENT a Profil et Support
- Aucun autre module accessible
- Menu tres limite

## Modules Speciaux

### Module RH
- **"Mon espace RH"** : Accessible a TOUS les employes (pour consulter leurs propres donnees RH)
- **Gestion RH complete** : Necessite des permissions (pour les RH et admins)

### Module Support
- Toujours accessible a tous pour demander de l'aide

### Module Profil
- Toujours accessible pour gerer son profil personnel

## Tests a Effectuer

### Test 1 : Utilisateur avec Role Limite
1. Connectez-vous avec Aisha Barry
2. Verifiez que le menu n'affiche QUE les modules autorises :
   - Clients ✓
   - Prospects ✓
   - Devis ✓
   - Commandes ✓
   - Produits ✓
   - CRM ✓
   - Workspace ✓
   - Support ✓
   - Profil ✓
3. Verifiez que le menu N'AFFICHE PAS :
   - **Tableau de bord** ✗ (car can_view = false)
   - **Parametres** ✗ (pas dans les permissions)
   - Factures ✗
   - Paiements ✗
   - Comptabilite ✗
   - etc.

### Test 2 : Activer le Dashboard
1. En tant qu'admin, activez "Dashboard" pour le role Commercial
2. Deconnectez Aisha Barry et reconnectez-la
3. Verifiez que "Tableau de bord" apparait maintenant dans son menu

### Test 3 : Super Admin
1. Connectez-vous en tant que Super Admin
2. Verifiez que TOUS les modules sont visibles
3. Verifiez que toutes les actions sont possibles

## Verification Rapide

Pour verifier rapidement si un utilisateur a acces a un module :

```sql
-- Remplacer les valeurs
SELECT
  CASE
    WHEN p.role = 'super_admin' THEN 'OUI (Super Admin)'
    WHEN r.is_admin = true THEN 'OUI (Admin)'
    WHEN rp.can_view = true THEN 'OUI (Permission accordee)'
    ELSE 'NON (Pas de permission)'
  END as a_acces
FROM profiles p
LEFT JOIN roles r ON r.id = p.role_id
LEFT JOIN role_permissions rp ON rp.role_id = r.id
LEFT JOIN modules m ON m.id = rp.module_id
WHERE p.email = 'adv@easylinkgn.com'  -- Email de l'utilisateur
  AND m.name = 'dashboard';             -- Nom du module
```

## Notes Importantes

1. **Les permissions sont verifiees en temps reel** : Aucun cache, les changements s'appliquent immediatement
2. **Double verification** : Frontend (menu) ET Backend (RLS)
3. **Principe du moindre privilege** : Donnez uniquement les acces necessaires
4. **Formation necessaire** : Informez les utilisateurs de leurs limitations

## Modules de Base vs Modules de Gestion

### Modules de Base (Profil, Support)
- Accessibles sans permission
- Pour les fonctions essentielles

### Modules de Gestion (TOUS les autres)
- Necessitent une permission explicite
- Configuration granulaire (view/create/edit/delete)

## Date de Mise a Jour
30 Janvier 2026

## Contact
Pour toute question sur les permissions, contactez votre administrateur systeme.
