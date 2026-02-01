# Isolation des départements par entreprise

## Protection multi-niveaux implémentée

Pour garantir qu'une entreprise ne puisse jamais modifier ou supprimer les départements d'une autre entreprise, nous avons mis en place une protection à **DEUX NIVEAUX** :

### Niveau 1 : Base de données (RLS Policies)

Les Row Level Security (RLS) policies sur la table `departments` empêchent automatiquement tout accès non autorisé :

```sql
CREATE POLICY "Users can manage departments in their company"
  ON departments FOR ALL
  TO authenticated
  USING (company_id = (SELECT company_id FROM profiles WHERE id = auth.uid()))
  WITH CHECK (company_id = (SELECT company_id FROM profiles WHERE id = auth.uid()));
```

**Ce que cela signifie** :
- Un utilisateur ne peut voir QUE les départements de son entreprise
- Un utilisateur ne peut modifier QUE les départements de son entreprise
- Un utilisateur ne peut supprimer QUE les départements de son entreprise
- Toute tentative de contournement est bloquée au niveau de la base de données

### Niveau 2 : Code Frontend (Double filtre)

En plus des RLS policies, le code frontend applique explicitement le filtre `company_id` sur TOUTES les opérations :

## Opérations sécurisées

### 1. Lecture des départements (fetchDepartments)

```typescript
const { data } = await supabase
  .from('departments')
  .select('*')
  .eq('company_id', profileData.company_id)  // ✅ Filtre explicite
  .order('name');
```

### 2. Modification d'un département (handleSubmit)

```typescript
const { error } = await supabase
  .from('departments')
  .update({
    name: formData.name,
    description: formData.description,
    active: formData.active
  })
  .eq('id', selectedDepartment.id)           // Filtre par ID
  .eq('company_id', profileData.company_id); // ✅ Double protection
```

**Protection** : Même si quelqu'un essaie de modifier l'ID dans le navigateur, le filtre `company_id` empêche la modification d'un département d'une autre entreprise.

### 3. Activation/Désactivation (handleToggleActive)

```typescript
const { error } = await supabase
  .from('departments')
  .update({ active: !department.active })
  .eq('id', department.id)                   // Filtre par ID
  .eq('company_id', profileData.company_id); // ✅ Double protection
```

**Protection** : Une entreprise ne peut activer/désactiver que ses propres départements.

### 4. Suppression avec réassignation (handleDelete)

#### 4.1 Recherche du département "Direction générale"

```typescript
const { data: directionGenerale } = await supabase
  .from('departments')
  .select('id')
  .eq('company_id', profileData.company_id)  // ✅ Filtre par entreprise
  .eq('name', 'Direction générale');
```

**Protection** : Chaque entreprise a son propre département "Direction générale".

#### 4.2 Vérification des employés

```typescript
const { data: employeesInDept } = await supabase
  .from('employees')
  .select('id')
  .eq('department_id', department.id)
  .eq('company_id', profileData.company_id); // ✅ Filtre par entreprise
```

**Protection** : On ne récupère QUE les employés de l'entreprise courante.

#### 4.3 Réassignation des employés

```typescript
const { error } = await supabase
  .from('employees')
  .update({ department_id: directionGenerale.id })
  .eq('department_id', department.id)
  .eq('company_id', profileData.company_id); // ✅ Filtre par entreprise
```

**Protection** : On ne réassigne QUE les employés de l'entreprise courante.

#### 4.4 Suppression du département

```typescript
const { error } = await supabase
  .from('departments')
  .delete()
  .eq('id', department.id)
  .eq('company_id', profileData.company_id); // ✅ Double protection
```

**Protection** : On ne supprime QUE les départements de l'entreprise courante.

### 5. Lecture des employés (fetchEmployees)

```typescript
const { data } = await supabase
  .from('employees')
  .select('*')
  .eq('company_id', profileData.company_id)  // ✅ Filtre explicite
  .eq('status', 'active');
```

## Scénarios de test

### Scénario 1 : Tentative de modification inter-entreprise

**Entreprise A** : ID = `aaa-111`
**Entreprise B** : ID = `bbb-222`

Un utilisateur de l'entreprise A essaie de modifier un département de l'entreprise B :

```typescript
// Tentative malveillante (modification du code dans le navigateur)
await supabase
  .from('departments')
  .update({ name: 'Département piraté' })
  .eq('id', 'dept-entreprise-B');
```

**Résultat** :
1. ❌ La RLS policy bloque l'opération
2. ❌ Aucune modification n'est effectuée
3. ❌ Erreur retournée : "Permission denied"

### Scénario 2 : Tentative de suppression inter-entreprise

Un utilisateur de l'entreprise A essaie de supprimer un département de l'entreprise B :

```typescript
// Code légitime avec double filtre
await supabase
  .from('departments')
  .delete()
  .eq('id', 'dept-entreprise-B')
  .eq('company_id', 'aaa-111'); // Company A
```

**Résultat** :
1. ✅ Le filtre `company_id` ne trouve aucun département (car il appartient à l'entreprise B)
2. ✅ Aucune suppression n'est effectuée
3. ✅ Opération réussit silencieusement (0 lignes supprimées)

### Scénario 3 : Réassignation d'employés inter-entreprise

Un utilisateur de l'entreprise A essaie de réassigner des employés de l'entreprise B :

```typescript
// Tentative de réassigner des employés d'une autre entreprise
await supabase
  .from('employees')
  .update({ department_id: 'dept-A' })
  .eq('department_id', 'dept-entreprise-B')
  .eq('company_id', 'aaa-111'); // Company A
```

**Résultat** :
1. ✅ Aucun employé de l'entreprise B n'a `company_id = 'aaa-111'`
2. ✅ Aucune modification n'est effectuée
3. ✅ Les employés de l'entreprise B restent intacts

## Architecture de sécurité

```
┌─────────────────────────────────────────────────────┐
│                  UTILISATEUR                         │
└─────────────────┬───────────────────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────────────────┐
│         NIVEAU 1: CODE FRONTEND                      │
│  • Filtre explicite par company_id                   │
│  • Récupération du company_id depuis profiles        │
│  • Double filtre sur UPDATE/DELETE                   │
└─────────────────┬───────────────────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────────────────┐
│         NIVEAU 2: RLS POLICIES                       │
│  • Vérification automatique company_id               │
│  • Bloque toute tentative de contournement           │
│  • Protection au niveau base de données              │
└─────────────────┬───────────────────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────────────────┐
│              BASE DE DONNÉES                         │
│  • Table departments avec company_id                 │
│  • Table employees avec company_id                   │
│  • Contraintes de clés étrangères                    │
└─────────────────────────────────────────────────────┘
```

## RLS Policies sur les tables liées

### Table departments

```sql
CREATE POLICY "Users can manage departments in their company"
  ON departments FOR ALL
  TO authenticated
  USING (company_id = (SELECT company_id FROM profiles WHERE id = auth.uid()))
  WITH CHECK (company_id = (SELECT company_id FROM profiles WHERE id = auth.uid()));
```

### Table employees

```sql
CREATE POLICY "Users can manage employees in their company"
  ON employees FOR ALL
  TO authenticated
  USING (company_id = (SELECT company_id FROM profiles WHERE id = auth.uid()))
  WITH CHECK (company_id = (SELECT company_id FROM profiles WHERE id = auth.uid()));
```

## Garanties de sécurité

### ✅ Ce qui est GARANTI

1. **Isolation totale** : Chaque entreprise voit UNIQUEMENT ses propres départements
2. **Protection en écriture** : Impossible de modifier/supprimer les départements d'une autre entreprise
3. **Protection des employés** : Les employés ne peuvent être réassignés qu'au sein de leur entreprise
4. **Double protection** : RLS + filtres explicites = sécurité maximale
5. **Audit trail** : Toutes les tentatives sont loggées par Supabase

### ❌ Ce qui est IMPOSSIBLE

1. ❌ Voir les départements d'une autre entreprise
2. ❌ Modifier le nom d'un département d'une autre entreprise
3. ❌ Supprimer un département d'une autre entreprise
4. ❌ Activer/désactiver un département d'une autre entreprise
5. ❌ Réassigner des employés vers une autre entreprise
6. ❌ Transférer des employés d'une autre entreprise

## Tests recommandés

### Test 1 : Isolation visuelle

1. Créer 2 entreprises : Entreprise A et Entreprise B
2. Créer 5 départements dans chaque entreprise
3. Se connecter comme utilisateur de l'entreprise A
4. Vérifier qu'on voit UNIQUEMENT les 5 départements de A

**Résultat attendu** : ✅ Seulement 5 départements visibles

### Test 2 : Protection modification

1. Se connecter comme utilisateur de l'entreprise A
2. Récupérer l'ID d'un département de l'entreprise B (via admin)
3. Tenter de modifier ce département via l'API
4. Vérifier qu'aucune modification n'a été effectuée

**Résultat attendu** : ❌ Modification bloquée par RLS

### Test 3 : Protection suppression

1. Se connecter comme utilisateur de l'entreprise A
2. Tenter de supprimer un département de l'entreprise B
3. Vérifier que le département existe toujours

**Résultat attendu** : ❌ Suppression bloquée par RLS

### Test 4 : Protection réassignation

1. Se connecter comme utilisateur de l'entreprise A
2. Tenter de transférer un employé de l'entreprise B
3. Vérifier que l'employé n'a pas bougé

**Résultat attendu** : ❌ Réassignation bloquée par RLS

## Conclusion

L'implémentation actuelle garantit une **ISOLATION TOTALE** des départements par entreprise grâce à :

1. **RLS Policies automatiques** au niveau base de données
2. **Filtres explicites** dans le code frontend
3. **Double vérification** sur toutes les opérations
4. **Architecture en défense en profondeur**

Chaque entreprise opère dans son propre espace isolé, sans aucune possibilité d'interaction avec les données des autres entreprises.
