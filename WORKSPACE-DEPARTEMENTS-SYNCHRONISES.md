# Synchronisation des départements dans le Workspace

## Changements effectués

### 1. Unification des départements standards

Tous les départements ont été unifiés pour garantir que chaque entreprise possède exactement **14 départements standards** :

1. Direction Générale
2. Ressources Humaines
3. Comptabilité et Finance
4. Commercial et Ventes
5. Marketing et Communication
6. Production et Opérations
7. Achats et Approvisionnement
8. Logistique et Distribution
9. Informatique et Systèmes
10. Service Client
11. Recherche et Développement
12. Qualité et Normes
13. Administration Générale
14. Juridique et Conformité

### 2. Synchronisation automatique avec le Workspace

#### Table `workplace_departments`

Ajout de deux colonnes :
- `active` (boolean) : Indique si le département est actif ou désactivé
- `updated_at` (timestamptz) : Date de dernière modification

#### Trigger de synchronisation

Un trigger automatique synchronise les départements de `departments` vers `workplace_departments` :

```sql
CREATE TRIGGER sync_to_workplace_departments
  AFTER INSERT OR UPDATE OR DELETE ON departments
  FOR EACH ROW
  EXECUTE FUNCTION sync_departments_to_workplace();
```

**Comportement** :
- **INSERT** : Crée automatiquement le département dans `workplace_departments`
- **UPDATE** : Met à jour le nom, la description et l'état `active`
- **DELETE** : Désactive le département (au lieu de le supprimer)

### 3. Filtrage dans le Workspace

Les composants du Workspace affichent maintenant uniquement les départements **actifs** :

#### Fichiers modifiés

1. **TeamSidebar.tsx** (lignes 283, 306)
   ```typescript
   .eq('active', true)
   ```

2. **DocumentsSection.tsx** (ligne 129)
   ```typescript
   .eq('active', true)
   ```

3. **UploadDocumentModal.tsx** (ligne 48)
   ```typescript
   .eq('active', true)
   ```

4. **EmployeeManager.tsx** (ligne 227)
   ```typescript
   .eq('active', true)
   ```

## Comment ça fonctionne

### Pour l'administrateur

1. **Activer/Désactiver un département** :
   - Aller dans "Gestion des utilisateurs" > "Départements"
   - Basculer le statut `active` d'un département
   - Le changement se propage automatiquement dans le Workspace

2. **Résultat dans le Workspace** :
   - Les départements **actifs** sont visibles et accessibles
   - Les départements **désactivés** sont masqués automatiquement
   - Les utilisateurs ne peuvent plus voir les posts, documents ou membres des départements désactivés

### Pour les utilisateurs

- Dans le Workspace, seuls les départements **actifs** apparaissent dans la barre latérale
- Impossible d'accéder à un département désactivé
- Les documents et posts des départements désactivés ne sont plus accessibles

## Exemple d'utilisation

### Scénario : Désactiver "Achats et Approvisionnement"

1. **Action** : L'admin désactive le département "Achats et Approvisionnement"

2. **Résultat immédiat** :
   ```sql
   UPDATE departments 
   SET active = false 
   WHERE name = 'Achats et Approvisionnement';
   ```

3. **Synchronisation automatique** :
   - Le trigger détecte le changement
   - Met à jour `workplace_departments.active = false`

4. **Dans le Workspace** :
   - Le département "Achats et Approvisionnement" disparaît de la sidebar
   - Les utilisateurs ne peuvent plus y accéder
   - Les documents et posts restent en base de données (non supprimés)

### Scénario : Réactiver le département

1. **Action** : L'admin réactive le département

2. **Résultat** :
   ```sql
   UPDATE departments 
   SET active = true 
   WHERE name = 'Achats et Approvisionnement';
   ```

3. **Dans le Workspace** :
   - Le département réapparaît dans la sidebar
   - Les utilisateurs peuvent à nouveau y accéder
   - Tous les documents et posts sont toujours là

## Migrations appliquées

### Migration 1 : `unify_departments_correct_table`
- Unifie tous les doublons de départements
- Crée une fonction unique `create_unified_default_departments()`
- Garantit 14 départements par entreprise

### Migration 2 : `add_active_to_workplace_departments_fixed`
- Ajoute les colonnes `active` et `updated_at`
- Synchronise les départements existants
- Crée le trigger de synchronisation automatique

### Migration 3 : `cleanup_workplace_departments_keep_only_standards`
- Supprime les départements non-standards
- Met à jour l'état `active` pour tous les départements

## Avantages

### 1. Centralisation
- **Une seule source de vérité** : La table `departments`
- Les changements se propagent automatiquement au Workspace

### 2. Flexibilité
- L'admin peut activer/désactiver des départements selon les besoins
- Pas de suppression définitive (données préservées)

### 3. Sécurité
- Les utilisateurs ne peuvent pas accéder aux départements désactivés
- Isolation complète par entreprise maintenue

### 4. Performance
- Requêtes filtrées : `.eq('active', true)`
- Moins de départements à charger si certains sont désactivés

## Vérification

### Compter les départements par entreprise
```sql
SELECT company_id, COUNT(*) as nb_depts
FROM workplace_departments
WHERE active = true
GROUP BY company_id;
```

### Voir les départements désactivés
```sql
SELECT company_id, name, active
FROM workplace_departments
WHERE active = false
ORDER BY company_id, name;
```

### Tester la synchronisation
```sql
-- Désactiver un département
UPDATE departments 
SET active = false 
WHERE name = 'Marketing et Communication';

-- Vérifier la synchronisation
SELECT name, active 
FROM workplace_departments 
WHERE name = 'Marketing et Communication';
```

## Notes importantes

1. **Ne jamais supprimer un département** : Utiliser `active = false` à la place
2. **Les 14 départements standards** sont créés automatiquement pour chaque nouvelle entreprise
3. **Les données ne sont jamais perdues** : La désactivation masque uniquement l'accès
4. **Réversible** : On peut toujours réactiver un département

## Maintenance future

Si un département doit être ajouté ou retiré des standards :

1. Modifier la fonction `create_unified_default_departments()`
2. Modifier la liste des fusions dans `merge_departments()`
3. Exécuter la migration pour toutes les entreprises existantes

Le système garantit la cohérence entre `departments` et `workplace_departments` grâce au trigger automatique.
