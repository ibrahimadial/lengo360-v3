# Suppression des départements avec réassignation automatique

## Modification apportée

Tous les départements (y compris ceux par défaut) peuvent maintenant être supprimés. Les employés assignés au département supprimé sont automatiquement transférés vers le département "Direction générale".

## Fonctionnalités ajoutées

### 1. Suppression universelle

Le bouton Supprimer est maintenant visible pour tous les départements :
- Départements personnalisés
- Départements par défaut

### 2. Réassignation automatique des employés

Avant de supprimer un département, le système :

1. **Vérifie les employés assignés** au département à supprimer
2. **Recherche le département "Direction générale"** dans l'entreprise
3. **Transfère automatiquement** tous les employés vers "Direction générale"
4. **Supprime le département** une fois les employés transférés

### 3. Gestion des cas particuliers

#### Cas 1 : Département "Direction générale" existe
```
- Département à supprimer : "Marketing" (5 employés)
- Action : Les 5 employés sont transférés vers "Direction générale"
- Message : "5 employé(s) ont été transférés vers 'Direction générale'."
```

#### Cas 2 : Département "Direction générale" n'existe pas
```
- Département à supprimer : "RH" (3 employés)
- Action : Les employés sont retirés du département (department_id = null)
- Message : "3 employé(s) ont été retirés du département (aucun département 'Direction générale' trouvé)."
```

#### Cas 3 : Aucun employé dans le département
```
- Département à supprimer : "IT" (0 employés)
- Action : Le département est supprimé directement
- Message : "Le département 'IT' a été supprimé avec succès."
```

## Code modifié

### Fonction `handleDelete` (lignes 241-318)

```typescript
const handleDelete = async (department: Department) => {
  // 1. Message de confirmation adapté
  const confirmMessage = department.is_default
    ? `Êtes-vous sûr de vouloir supprimer le département par défaut "${department.name}" ?
       Les employés assignés seront automatiquement transférés vers "Direction générale".`
    : `Êtes-vous sûr de vouloir supprimer le département "${department.name}" ?`;

  if (!confirm(confirmMessage)) return;

  // 2. Récupération de l'entreprise
  const { data: profileData } = await supabase
    .from('profiles')
    .select('company_id')
    .eq('id', user.id)
    .maybeSingle();

  // 3. Recherche du département "Direction générale"
  const { data: directionGenerale } = await supabase
    .from('departments')
    .select('id')
    .eq('company_id', profileData.company_id)
    .eq('name', 'Direction générale')
    .maybeSingle();

  // 4. Récupération des employés du département
  const { data: employeesInDept } = await supabase
    .from('employees')
    .select('id')
    .eq('department_id', department.id);

  // 5. Réassignation des employés
  if (employeesInDept?.length > 0 && directionGenerale) {
    await supabase
      .from('employees')
      .update({ department_id: directionGenerale.id })
      .eq('department_id', department.id);
  } else if (employeesInDept?.length > 0) {
    await supabase
      .from('employees')
      .update({ department_id: null })
      .eq('department_id', department.id);
  }

  // 6. Suppression du département
  await supabase
    .from('departments')
    .delete()
    .eq('id', department.id);
};
```

### Affichage du bouton (lignes 581-588)

**Avant** :
```typescript
{!dept.is_default && (
  <button onClick={() => handleDelete(dept)}>
    <Trash2 size={14} />
  </button>
)}
```

**Après** :
```typescript
<button onClick={() => handleDelete(dept)}>
  <Trash2 size={14} />
</button>
```

Le bouton est maintenant toujours visible, sans condition.

## Messages utilisateur

### 1. Confirmation de suppression

**Pour un département par défaut** :
```
Êtes-vous sûr de vouloir supprimer le département par défaut "Marketing" ?

Les employés assignés à ce département seront automatiquement transférés vers "Direction générale".
```

**Pour un département personnalisé** :
```
Êtes-vous sûr de vouloir supprimer le département "IT Support" ?
```

### 2. Confirmation de transfert

**Si employés transférés vers Direction générale** :
```
5 employé(s) ont été transférés vers "Direction générale".
```

**Si Direction générale n'existe pas** :
```
3 employé(s) ont été retirés du département (aucun département "Direction générale" trouvé).
```

**Après suppression** :
```
Le département "Marketing" a été supprimé avec succès.
```

## Sécurité et protection

### Protection contre les suppressions accidentelles

1. **Double confirmation** : Message explicite pour les départements par défaut
2. **Notification du transfert** : L'utilisateur est informé du nombre d'employés transférés
3. **Gestion des erreurs** : Messages d'erreur clairs en cas de problème

### Intégrité des données

- Les employés ne sont jamais perdus lors de la suppression
- Le transfert vers "Direction générale" garantit une réassignation cohérente
- Si aucun département cible n'existe, les employés sont marqués sans département (null) pour être réassignés manuellement plus tard

## Workflow complet

1. **Clic sur le bouton Supprimer** (icône poubelle rouge)
2. **Message de confirmation** avec information sur le transfert des employés
3. **Validation par l'utilisateur** (OK/Annuler)
4. **Recherche du département "Direction générale"**
5. **Vérification des employés** dans le département à supprimer
6. **Transfert automatique** des employés vers Direction générale
7. **Suppression du département** une fois les employés transférés
8. **Message de confirmation** indiquant le nombre d'employés transférés
9. **Actualisation de la liste** des départements

## Cas d'usage

### Exemple 1 : Réorganisation d'entreprise

Une entreprise décide de supprimer le département "Support technique" qui compte 8 employés :

1. Clic sur Supprimer pour "Support technique"
2. Message : "Les employés assignés seront transférés vers Direction générale"
3. Validation
4. Résultat : 8 employés transférés vers "Direction générale"
5. Le département est supprimé
6. Les RH peuvent ensuite réaffecter manuellement ces employés vers d'autres départements

### Exemple 2 : Suppression d'un département vide

Un département "Projet pilote" sans employés n'est plus utilisé :

1. Clic sur Supprimer
2. Validation
3. Résultat : Suppression immédiate (aucun employé à transférer)

### Exemple 3 : Suppression d'un département par défaut non pertinent

Une petite entreprise ne veut pas conserver tous les 40 départements par défaut :

1. Identifie les départements inutiles (ex: "Recherche et développement" pour une petite boutique)
2. Supprime ces départements
3. Les employés éventuellement assignés sont transférés vers Direction générale
4. L'interface devient plus claire avec seulement les départements pertinents

## Important

Le département "Direction générale" joue un rôle central dans ce système. Il est recommandé de :

- **Ne jamais supprimer** le département "Direction générale"
- **S'assurer** qu'il existe toujours dans chaque entreprise
- L'utiliser comme **département tampon** pour les réaffectations

Si "Direction générale" n'existe pas, les employés seront marqués sans département (null) et devront être réassignés manuellement.
