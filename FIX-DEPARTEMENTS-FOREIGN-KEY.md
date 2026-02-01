# Correction : Foreign Key manquante pour departments.manager_id

## Problèmes identifiés

### 1. Erreur 400 lors du chargement des départements
```
Could not find a relationship between 'departments' and 'profiles' in the schema cache
```

**Cause** : La foreign key entre `departments.manager_id` et `profiles.id` n'existait pas dans la base de données.

### 2. Message "0 départements ont été créés"
**Cause** : L'entreprise avait déjà 55 départements. La fonction `create_default_departments_for_company()` utilise `ON CONFLICT DO NOTHING` pour éviter les doublons, donc aucun département supplémentaire n'a été créé.

## Solutions implémentées

### 1. Ajout de la foreign key manquante (Migration)

Fichier : `fix_departments_manager_foreign_key.sql`

```sql
ALTER TABLE departments
ADD CONSTRAINT departments_manager_id_fkey
FOREIGN KEY (manager_id)
REFERENCES profiles(id)
ON DELETE SET NULL;
```

**Comportement** :
- Permet à Supabase de faire le JOIN entre `departments` et `profiles`
- Si un manager est supprimé, `manager_id` est mis à NULL (préserve le département)
- Index ajouté sur `manager_id` pour améliorer les performances

### 2. Amélioration du message de création (Code)

Fichier : `src/components/hr/DepartmentManagement.tsx:277-299`

**Nouveau comportement** :
- Si des départements sont créés : "X départements ont été créés avec succès !"
- Si l'entreprise a déjà des départements : "Votre entreprise a déjà X départements. Aucun département supplémentaire n'a été créé."
- Sinon : "Aucun département n'a pu être créé."

```typescript
if (result.departments_created > 0) {
  alert(`${result.departments_created} départements ont été créés avec succès !`);
} else if (result.departments_before > 0) {
  alert(`Votre entreprise a déjà ${result.departments_before} départements. Aucun département supplémentaire n'a été créé.`);
} else {
  alert('Aucun département n\'a pu être créé.');
}
```

## Pourquoi la foreign key était manquante ?

La table `departments` avait bien la colonne `manager_id`, mais la contrainte de clé étrangère n'avait jamais été créée dans les migrations précédentes. Cela empêchait Supabase de :
- Détecter la relation entre les tables
- Effectuer les JOINs automatiques via `.select()`
- Valider l'intégrité référentielle

## Requête Supabase corrigée

**Avant (échouait avec 400)** :
```typescript
const { data, error } = await supabase
  .from('departments')
  .select(`
    *,
    manager:profiles!departments_manager_id_fkey(first_name, last_name)
  `)
  .eq('company_id', companyId);
```

**Maintenant (fonctionne)** :
Supabase peut maintenant résoudre la relation `departments_manager_id_fkey` car la foreign key existe dans la base de données.

## Contrainte unique existante

La table `departments` a une contrainte unique sur `(company_id, name)` :
```sql
CONSTRAINT departments_company_id_name_key UNIQUE (company_id, name)
```

Cela signifie qu'une entreprise ne peut pas avoir deux départements avec le même nom. La fonction `create_default_departments_for_company()` utilise `ON CONFLICT DO NOTHING` pour éviter les erreurs lors de tentatives de création de doublons.

## Test de validation

```sql
-- Vérifier que la foreign key existe
SELECT
    tc.constraint_name,
    kcu.column_name,
    ccu.table_name AS foreign_table_name,
    ccu.column_name AS foreign_column_name
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
  ON tc.constraint_name = kcu.constraint_name
JOIN information_schema.constraint_column_usage AS ccu
  ON ccu.constraint_name = tc.constraint_name
WHERE tc.table_name = 'departments'
  AND tc.constraint_type = 'FOREIGN KEY'
  AND kcu.column_name = 'manager_id';
```

**Résultat attendu** :
```
departments_manager_id_fkey | manager_id | profiles | id
```

## Résultat final

- Les départements se chargent correctement dans la page "Gestion des départements"
- Les managers sont affichés quand ils sont assignés aux départements
- Les messages sont clairs et informatifs
- La contrainte d'intégrité référentielle est respectée
- L'index améliore les performances des requêtes

## Entreprises existantes

Pour les entreprises qui avaient déjà des départements créés :
- Aucun impact négatif
- Les départements existants restent inchangés
- La foreign key peut maintenant être utilisée pour assigner des managers
- Le chargement fonctionne désormais correctement
