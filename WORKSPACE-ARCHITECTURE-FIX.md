# Correction de l'architecture Workspace

## Problème initial

La première migration a créé **trop de canaux** :
- Chaque département avait ses propres 4 canaux (Annonces, Général, Random, Aide & Support)
- Avec 28 départements, cela créait 112 canaux par company (28 × 4)
- Cette approche était incorrecte et créait de la confusion

## Architecture corrigée

### Structure finale

```
Company
  └── Workplace Team (1 seul par company)
      ├── Canaux (4 au total - PARTAGÉS entre tous les départements)
      │   ├── Annonces
      │   ├── Général
      │   ├── Random
      │   └── Aide & Support
      │
      └── Départements (Ventes, Marketing, Support, etc.)
          ├── Posts (filtrés par department_id)
          ├── Documents (filtrés par department_id)
          └── Membres (liés au département)
```

### Canaux : 4 par company (partagés)

Les 4 canaux sont **partagés entre tous les départements** :
- `department_id` = NULL dans la table `workplace_channels`
- Tous les employés de la company peuvent voir les 4 canaux
- Les posts dans ces canaux sont filtrés par `department_id`

### Posts : Filtrés par département

Quand un employé poste dans le canal "Général" :
- Le post est créé avec `channel_id` = ID du canal "Général"
- Le post reçoit automatiquement le `department_id` de l'employé (via trigger)
- Seul le département de l'employé voit ce post

**Exemple** :
- Aisha Barry (département Ventes) poste dans "Général"
- Le superadmin clique sur "Ventes" → voit le post d'Aisha
- Le superadmin clique sur "Marketing" → ne voit PAS le post d'Aisha

### Documents : Filtrés par département

Les documents sont directement liés à un département :
- `department_id` est assigné lors de l'upload
- Chaque département voit uniquement ses propres documents

## Migrations appliquées

### Migration 1 : assign_channels_to_departments.sql
❌ **Erreur** : Cette migration a créé trop de canaux (1 jeu par département)

### Migration 2 : assign_posts_to_departments_from_channels.sql
✅ **Correcte** : Assigne automatiquement `department_id` aux posts via trigger

### Migration 3 : fix_workspace_channels_shared_architecture.sql
✅ **Correcte** : Nettoie l'architecture et fixe le nombre de canaux à 4 par company

## Code corrigé : TeamSidebar.tsx

### Avant (incorrect)
```typescript
// Filtrait les canaux par department_id
const { data: deptChannels } = await supabase
  .from('workplace_channels')
  .select('*')
  .eq('department_id', deptId);  // ❌ Incorrect
```

### Après (correct)
```typescript
// Récupère tous les canaux de la company (partagés)
const { data: deptChannels } = await supabase
  .from('workplace_channels')
  .select('*')
  .eq('company_id', team.company_id);  // ✅ Correct

// Filtre les posts par department_id
const { data: postsData } = await supabase
  .from('workplace_posts')
  .select('*')
  .eq('department_id', deptId);  // ✅ Correct
```

## Triggers automatiques

### 1. create_default_workplace_channels()
- Déclenché lors de la création d'une nouvelle team
- Crée automatiquement 4 canaux pour la company
- Ces canaux sont partagés (department_id = NULL)

### 2. assign_post_department()
- Déclenché avant l'insertion d'un nouveau post
- Récupère le `department_id` du canal (qui est NULL)
- Assigne le `department_id` de l'employé au post
- Ainsi chaque post est lié au département de son auteur

### 3. notify_new_post()
- Déclenché après l'insertion d'un post
- Crée des notifications pour tous les membres du département
- Les membres des autres départements ne reçoivent pas la notification

## Résultat final

### Statistiques affichées par département

Quand le superadmin clique sur "Ventes" :
- **Documents** : Documents uploadés dans le département Ventes
- **Canaux** : 4 (partagés avec toute la company)
- **Posts** : Posts créés par les membres du département Ventes
- **Membres** : Membres assignés au département Ventes

### Avantages de cette architecture

1. **Simple** : 4 canaux par company au lieu de 112
2. **Flexible** : Les canaux sont partagés, les posts sont isolés
3. **Scalable** : Ajouter un département n'ajoute pas de canaux
4. **Clair** : L'isolation se fait au niveau des posts, pas des canaux

## Note importante

⚠️ **Les posts existants ont été supprimés** lors de la correction car les canaux ont été recréés (CASCADE DELETE).

Pour tester la nouvelle architecture :
1. Connectez-vous en tant qu'employé (ex: Aisha Barry)
2. Allez dans Workspace → "Mon Réseau"
3. Créez un nouveau post dans le canal "Général"
4. Le post sera automatiquement lié au département "Ventes"
5. Connectez-vous en tant que superadmin
6. Cliquez sur "Ventes" → vous verrez le post
7. Cliquez sur "Marketing" → vous ne verrez PAS le post

## Vérification en base de données

```sql
-- Vérifier le nombre de canaux (doit être 4 par company)
SELECT
  c.name as company,
  COUNT(wc.id) as nombre_canaux
FROM companies c
LEFT JOIN workplace_channels wc ON wc.company_id = c.id
GROUP BY c.id, c.name;

-- Résultat attendu :
-- EASY LINK GUINEA : 4 canaux
-- Lengo Pay : 4 canaux

-- Vérifier que les canaux n'ont pas de department_id
SELECT id, name, department_id FROM workplace_channels;

-- Résultat attendu : department_id = NULL pour tous les canaux

-- Vérifier qu'un nouveau post reçoit bien le department_id
-- (créer un post depuis l'interface puis exécuter)
SELECT
  wp.content,
  wp.department_id,
  wd.name as departement
FROM workplace_posts wp
LEFT JOIN workplace_departments wd ON wd.id = wp.department_id
ORDER BY wp.created_at DESC
LIMIT 5;
```

## Schéma de la base de données

```sql
workplace_channels
├── id (uuid)
├── company_id (uuid) → companies
├── team_id (uuid) → workplace_teams
├── department_id (uuid) → NULL (partagé)
├── name (text) : 'annonces', 'général', 'random', 'aide-support'
└── channel_type (text) : 'public'

workplace_posts
├── id (uuid)
├── channel_id (uuid) → workplace_channels
├── department_id (uuid) → workplace_departments ✨ (assigné automatiquement)
├── author_id (uuid) → employees
├── content (text)
└── created_at (timestamptz)

workplace_documents
├── id (uuid)
├── company_id (uuid) → companies
├── department_id (uuid) → workplace_departments
├── name (text)
├── uploaded_by (uuid) → auth.users
└── created_at (timestamptz)
```

## Déploiement en production

Les migrations ont été appliquées dans cet ordre :
1. `assign_channels_to_departments.sql` (a créé trop de canaux)
2. `assign_posts_to_departments_from_channels.sql` (correcte)
3. `fix_workspace_channels_shared_architecture.sql` (correction finale)

La migration finale a :
- Supprimé les triggers incorrects
- Nettoyé les canaux en trop
- Créé exactement 4 canaux par company
- Mis `department_id` à NULL pour les canaux
- Gardé le trigger qui assigne `department_id` aux posts
