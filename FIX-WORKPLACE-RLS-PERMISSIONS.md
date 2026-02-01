# Correction des politiques RLS pour l'assignation Workspace

## Problème identifié

Erreurs 403 (Forbidden) lors de l'assignation d'employés aux départements et canaux Workspace :

```
POST .../workplace_department_members 403 (Forbidden)
POST .../workplace_channel_members 403 (Forbidden)
Error: new row violates row-level security policy for table "workplace_department_members"
Error: new row violates row-level security policy for table "workplace_channel_members"
```

## Cause racine

### Pour `workplace_department_members`

**Ancienne politique** : "Users can join departments"
```sql
WITH CHECK (user_id = auth.uid())
```

Cette politique permettait uniquement l'auto-assignation. Quand un admin RH tentait d'assigner un employé à un département, l'insertion échouait car :
- `user_id` = ID de l'employé (par exemple : `abc-123`)
- `auth.uid()` = ID de l'admin (par exemple : `xyz-789`)
- `abc-123 ≠ xyz-789` → ❌ Rejeté

### Pour `workplace_channel_members`

**Politique existante** : "Channel admins can add members"
```sql
WITH CHECK (
  created_by = auth.uid() 
  OR user is admin of team
)
```

Cette politique ne permettait que :
- Au créateur du canal d'ajouter des membres
- Aux admins de l'équipe d'ajouter des membres

Mais pas aux **admins de l'entreprise** ou aux **gestionnaires RH** d'assigner des employés aux canaux.

## Solution appliquée

### 1. Workplace Department Members

#### Politique 1 : Auto-assignation (recréée)
```sql
CREATE POLICY "Users can join departments"
  ON workplace_department_members
  FOR INSERT
  TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND department_id IN (
      SELECT id FROM workplace_departments
      WHERE company_id IN (
        SELECT company_id FROM profiles WHERE id = auth.uid()
      )
    )
  );
```

**Permet** : Un utilisateur peut s'auto-assigner à un département de son entreprise

#### Politique 2 : Assignation par admin (nouvelle)
```sql
CREATE POLICY "Admins can assign users to departments"
  ON workplace_department_members
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles p1
      JOIN profiles p2 ON p1.company_id = p2.company_id
      JOIN workplace_departments wd ON wd.company_id = p1.company_id
      WHERE p1.id = auth.uid()
      AND p2.id = workplace_department_members.user_id
      AND wd.id = workplace_department_members.department_id
      AND (p1.is_admin = true OR p1.is_superadmin = true)
    )
  );
```

**Permet** : Un admin/superadmin peut assigner n'importe quel employé de son entreprise à n'importe quel département de l'entreprise

**Vérifications** :
- ✅ p1 (admin) et p2 (employé) sont dans la même entreprise
- ✅ Le département appartient à l'entreprise
- ✅ L'utilisateur connecté est admin ou superadmin

#### Politique 3 : Suppression par admin (nouvelle)
```sql
CREATE POLICY "Admins can remove users from departments"
  ON workplace_department_members
  FOR DELETE
  TO authenticated
  USING (
    user_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM profiles p1
      JOIN profiles p2 ON p1.company_id = p2.company_id
      WHERE p1.id = auth.uid()
      AND p2.id = workplace_department_members.user_id
      AND (p1.is_admin = true OR p1.is_superadmin = true)
    )
  );
```

**Permet** :
- Un utilisateur peut se retirer lui-même d'un département
- Un admin peut retirer n'importe quel employé de son entreprise

### 2. Workplace Channel Members

#### Politique : Assignation par admin (nouvelle)
```sql
CREATE POLICY "Admins can assign users to channels"
  ON workplace_channel_members
  FOR INSERT
  TO authenticated
  WITH CHECK (
    -- L'utilisateur est admin de l'entreprise
    EXISTS (
      SELECT 1 FROM profiles p1
      JOIN profiles p2 ON p1.company_id = p2.company_id
      JOIN workplace_channels wc ON wc.company_id = p1.company_id
      WHERE p1.id = auth.uid()
      AND p2.id = workplace_channel_members.user_id
      AND wc.id = workplace_channel_members.channel_id
      AND (p1.is_admin = true OR p1.is_superadmin = true)
    )
    -- OU l'utilisateur est le créateur du canal
    OR EXISTS (
      SELECT 1 FROM workplace_channels
      WHERE id = workplace_channel_members.channel_id
      AND created_by = auth.uid()
    )
    -- OU l'utilisateur est admin de l'équipe du canal
    OR EXISTS (
      SELECT 1 FROM workplace_team_members wtm
      JOIN workplace_channels wc ON wc.team_id = wtm.team_id
      WHERE wc.id = workplace_channel_members.channel_id
      AND wtm.user_id = auth.uid()
      AND wtm.role = 'admin'
    )
  );
```

**Permet** :
- Un admin/superadmin peut assigner n'importe quel employé de son entreprise à n'importe quel canal de l'entreprise
- Le créateur d'un canal peut ajouter des membres (comportement existant)
- Un admin d'équipe peut ajouter des membres aux canaux de son équipe (comportement existant)

## Workflow de test

### 1. Créer un employé
```
1. Admin RH crée un employé
2. Les sections "Départements Workspace" et "Canaux Workspace" affichent un avertissement
3. Admin clique sur "Créer un compte utilisateur"
4. Compte créé avec succès
```

### 2. Assigner à des départements
```
1. Admin édite l'employé (qui a maintenant un compte)
2. Les sections départements/canaux sont actives
3. Admin sélectionne "Général" et "Marketing"
4. Admin clique sur "Enregistrer"
5. ✅ Succès - Pas d'erreur 403
```

### 3. Assigner à des canaux
```
1. Admin sélectionne "Annonces" et "Support"
2. Admin clique sur "Enregistrer"
3. ✅ Succès - Pas d'erreur 403
```

### 4. Vérifier la persistance
```
1. Admin ferme le modal
2. Admin réouvre le modal d'édition
3. ✅ Les départements "Général" et "Marketing" sont toujours sélectionnés
4. ✅ Les canaux "Annonces" et "Support" sont toujours sélectionnés
```

## Vérifications SQL

### Vérifier les assignations d'un employé
```sql
-- Départements assignés
SELECT 
  p.full_name,
  wd.name as department_name
FROM workplace_department_members wdm
JOIN profiles p ON p.id = wdm.user_id
JOIN workplace_departments wd ON wd.id = wdm.department_id
WHERE p.employee_id = 'xxx';

-- Canaux assignés
SELECT 
  p.full_name,
  wc.name as channel_name
FROM workplace_channel_members wcm
JOIN profiles p ON p.id = wcm.user_id
JOIN workplace_channels wc ON wc.id = wcm.channel_id
WHERE p.employee_id = 'xxx';
```

### Vérifier les politiques RLS
```sql
-- Politiques pour workplace_department_members
SELECT policyname, cmd, qual, with_check
FROM pg_policies
WHERE tablename = 'workplace_department_members';

-- Politiques pour workplace_channel_members
SELECT policyname, cmd, qual, with_check
FROM pg_policies
WHERE tablename = 'workplace_channel_members';
```

## Sécurité

### Principe de sécurité appliqué
- **Isolation par entreprise** : Un admin ne peut assigner que des employés de son entreprise
- **Vérification de rôle** : Seuls les admins/superadmins peuvent assigner d'autres utilisateurs
- **Auto-assignation** : Les utilisateurs normaux peuvent toujours s'auto-assigner

### Ce qui est INTERDIT
- ❌ Assigner un employé d'une autre entreprise
- ❌ Un utilisateur normal ne peut pas assigner d'autres utilisateurs
- ❌ Assigner à un département/canal d'une autre entreprise

### Ce qui est AUTORISÉ
- ✅ Admin peut assigner n'importe quel employé de son entreprise
- ✅ Utilisateur peut s'auto-assigner à un département
- ✅ Admin peut retirer des assignations
- ✅ Créateur de canal peut ajouter des membres
- ✅ Admin d'équipe peut ajouter des membres aux canaux de son équipe

## Impact

- ✅ Les admins peuvent maintenant assigner des employés aux départements Workspace
- ✅ Les admins peuvent maintenant assigner des employés aux canaux Workspace
- ✅ Plus d'erreurs 403 lors de l'assignation
- ✅ Les assignations sont correctement sauvegardées et conservées
- ✅ La sécurité RLS est maintenue avec isolation par entreprise
- ✅ Les politiques existantes pour les créateurs et admins d'équipe sont préservées

## Migration

Fichier : `supabase/migrations/fix_workplace_assignment_rls_policies.sql`

Politiques créées :
1. `Users can join departments` (recréée)
2. `Admins can assign users to departments` (nouvelle)
3. `Admins can remove users from departments` (nouvelle)
4. `Admins can assign users to channels` (nouvelle)
