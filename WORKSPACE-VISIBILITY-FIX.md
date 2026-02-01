# Correction de la visibilité des données du Workspace

## Problème identifié

Le superadmin ne voyait pas les posts, documents et membres des départements, même si des employés avaient créé des posts et téléchargé des documents.

Les statistiques affichées étaient :
- Documents: 0
- Canaux: 4
- Posts: 0
- Membres: 0

## Causes du problème

1. **Canaux sans department_id** : Les canaux étaient créés avec uniquement `team_id` mais pas de `department_id`, ce qui empêchait le filtrage correct par département.

2. **Requête incorrecte** : Le code de `TeamSidebar` filtrait les canaux par `team_id` au lieu de `department_id`.

3. **Posts sans department_id** : Les posts n'avaient pas de `department_id` assigné automatiquement.

## Solutions appliquées

### 1. Migration : Assignation des canaux aux départements

**Fichier** : `assign_channels_to_departments.sql`

Cette migration :
- Duplique les canaux existants pour chaque département de la company
- Assigne le `department_id` à tous les canaux
- Supprime les anciens canaux sans `department_id`
- Crée un trigger pour assigner automatiquement les nouveaux canaux aux départements

**Résultat** : Chaque département a maintenant ses propres canaux (Annonces, Général, Random, Aide & Support)

### 2. Migration : Assignation des posts aux départements

**Fichier** : `assign_posts_to_departments_from_channels.sql`

Cette migration :
- Met à jour tous les posts existants avec le `department_id` de leur canal
- Crée un trigger pour assigner automatiquement le `department_id` aux nouveaux posts

**Résultat** : Tous les posts sont maintenant liés à un département via leur canal

### 3. Correction du code : TeamSidebar.tsx

**Avant** :
```typescript
const { data: deptChannels } = await supabase
  .from('workplace_channels')
  .select('*')
  .eq('team_id', team.id)  // ❌ Filtre incorrect
  .order('name', { ascending: true });
```

**Après** :
```typescript
const { data: deptChannels } = await supabase
  .from('workplace_channels')
  .select('*')
  .eq('department_id', deptId)  // ✅ Filtre correct
  .order('name', { ascending: true });
```

## Architecture finale

### Structure hiérarchique

```
Company
  └── Workplace Team
      └── Départements (Ventes, Marketing, Support, etc.)
          ├── Canaux (Annonces, Général, Random, Aide & Support)
          │   └── Posts (liés au canal et au département)
          ├── Documents (liés au département)
          └── Membres (liés au département)
```

### Relations clés

1. **workplace_channels** :
   - `company_id` → companies
   - `team_id` → workplace_teams
   - `department_id` → workplace_departments ✨ (nouvelle relation)

2. **workplace_posts** :
   - `channel_id` → workplace_channels
   - `department_id` → workplace_departments ✨ (assigné automatiquement)
   - `company_id` → companies

3. **workplace_documents** :
   - `department_id` → workplace_departments
   - `company_id` → companies

## Triggers automatiques créés

### 1. create_default_workplace_channels_for_department()

Déclenché lors de la création d'un nouveau département.
Crée automatiquement 4 canaux par défaut pour ce département.

### 2. assign_post_department()

Déclenché avant l'insertion d'un nouveau post.
Assigne automatiquement le `department_id` du canal au post.

### 3. notify_new_post()

Déclenché après l'insertion d'un post.
Crée des notifications pour tous les membres du département.

## Vérification

Pour vérifier que tout fonctionne :

1. **Connectez-vous en tant que superadmin**
2. **Allez dans le Workspace → "Mon Réseau"**
3. **Cliquez sur un département** (ex: Ventes)
4. **Vérifiez les statistiques** :
   - Documents : devrait afficher le nombre correct
   - Canaux : devrait afficher 4 (Annonces, Général, Random, Aide & Support)
   - Posts : devrait afficher le nombre correct
   - Membres : devrait afficher le nombre correct

5. **Vérifiez les listes** :
   - Documents (X) : doit lister les documents téléchargés
   - Posts (X) : doit lister les posts créés
   - Membres (X) : doit lister les membres du département

## Permissions RLS

Le superadmin a accès à tous les départements grâce à cette vérification dans `fetchDepartments()` :

```typescript
const isDirectorGeneral = profile?.role === 'dg' || profile?.role === 'super_admin';

if (isDirectorGeneral) {
  // Le DG/superadmin voit tous les départements avec accès complet
  const { data: allDepts } = await supabase
    .from('workplace_departments')
    .select('*')
    .eq('company_id', team.company_id)
    .order('name', { ascending: true });

  const deptsWithAccess = (allDepts || []).map(dept => ({
    ...dept,
    hasAccess: true // Accès complet
  }));

  setDepartments(deptsWithAccess);
}
```

## Scénarios de test

### Test 1 : Visibilité des posts existants

1. Aisha Barry (employée Ventes) a créé 2 posts
2. Le superadmin clique sur "Ventes"
3. Résultat attendu : "Posts (2)" avec la liste des 2 posts

### Test 2 : Visibilité des documents existants

1. Aisha Barry a téléchargé 1 document
2. Le superadmin clique sur "Ventes"
3. Résultat attendu : "Documents (1)" avec le document listé

### Test 3 : Visibilité des membres

1. Aisha Barry est membre du département "Ventes"
2. Le superadmin clique sur "Ventes"
3. Résultat attendu : "Membres (1)" avec Aisha Barry listée

### Test 4 : Nouveau post

1. Aisha Barry crée un nouveau post dans "Ventes > Général"
2. Le post reçoit automatiquement le `department_id` de "Ventes"
3. Le superadmin voit instantanément "Posts (3)"
4. Tous les membres de "Ventes" reçoivent une notification

## Notes importantes

1. **Chaque département a ses propres canaux** : Si vous avez 3 départements, vous aurez 12 canaux au total (4 × 3)

2. **Les posts sont isolés par département** : Un post dans "Ventes > Général" n'apparaît que dans le département "Ventes"

3. **Les documents sont isolés par département** : Un document téléchargé dans "Marketing" n'apparaît que dans ce département

4. **Les notifications sont ciblées** : Seuls les membres d'un département reçoivent les notifications de ce département

5. **Le superadmin voit tout** : Le superadmin (`super_admin`) et le Directeur Général (`dg`) ont accès à tous les départements

## Dépannage

### Si les statistiques sont toujours à 0 :

1. Vérifiez que la migration a bien été appliquée :
   ```sql
   SELECT * FROM workplace_channels WHERE department_id IS NOT NULL LIMIT 5;
   SELECT * FROM workplace_posts WHERE department_id IS NOT NULL LIMIT 5;
   ```

2. Vérifiez que les canaux ont bien un `department_id` :
   ```sql
   SELECT id, name, department_id FROM workplace_channels;
   ```

3. Vérifiez que les posts ont bien un `department_id` :
   ```sql
   SELECT id, content, department_id FROM workplace_posts;
   ```

### Si le superadmin ne voit toujours pas les données :

1. Vérifiez le rôle dans la console :
   ```sql
   SELECT id, email, role FROM profiles WHERE email = 'superadmin@example.com';
   ```

2. Le rôle doit être `'super_admin'` ou `'dg'`

3. Vérifiez les logs de la console navigateur pour voir si des erreurs RLS apparaissent
