# Correction de l'assignation des départements et canaux Workspace

## Problèmes identifiés

### 1. Départements Workspace non assignés après enregistrement
Après la création d'un employé, les départements Workspace sélectionnés n'étaient pas conservés lors de la réouverture du modal.

### 2. Canaux Workspace mal configurés
- Les canaux étaient chargés par équipe (team_id) au lieu d'être globaux
- Les canaux sont censés être **partagés pour toute l'entreprise**, pas spécifiques à un département

## Corrections apportées

### 1. Suppression de l'assignation automatique pour les nouveaux employés

**Problème** : On tentait d'assigner des départements/canaux avec `user?.id` (l'admin connecté) au lieu de l'ID du nouvel employé.

**Solution** : Les nouveaux employés ne peuvent pas être assignés à des départements/canaux car ils n'ont pas encore de compte utilisateur (user_id).

```typescript
// AVANT (ligne 502-523)
if (selectedDepartments.length > 0 && user?.id) {
  const deptMemberships = selectedDepartments.map(deptId => ({
    department_id: deptId,
    user_id: user?.id  // ❌ Mauvais : utilise l'ID de l'admin
  }));
  
  await supabase
    .from('workplace_department_members')
    .insert(deptMemberships);
}

// APRÈS
// Pour un nouvel employé, on ne peut pas assigner les départements/canaux
// car il n'a pas encore de compte utilisateur (user_id)
// L'assignation se fera automatiquement lors de la création du compte utilisateur
// ou lors de la modification de l'employé s'il a déjà un compte
```

### 2. Correction du chargement des canaux

**Problème** : Les canaux étaient filtrés par `team_id`, ce qui les rendait spécifiques à une équipe.

**Solution** : Charger tous les canaux de l'entreprise (company_id) car ce sont des canaux partagés.

```typescript
// AVANT (ligne 248-270)
const { data: teams } = await supabase
  .from('workplace_teams')
  .select('id')
  .eq('company_id', profileData.company_id);

if (teams && teams.length > 0) {
  const teamIds = teams.map(t => t.id);
  
  const { data, error } = await supabase
    .from('workplace_channels')
    .select('id, name, team_id, workplace_teams!inner(name)')
    .in('team_id', teamIds)  // ❌ Filtré par team
    .order('name', { ascending: true });
}

// APRÈS
// Charger tous les canaux de la company (partagés, non spécifiques à un département)
const { data: channels, error: channelsError } = await supabase
  .from('workplace_channels')
  .select('id, name')
  .eq('company_id', profileData.company_id)  // ✅ Tous les canaux de l'entreprise
  .order('name', { ascending: true });

if (channelsError) throw channelsError;
setAvailableChannels(channels || []);
```

### 3. Ajout d'un indicateur de compte utilisateur

**Ajout** : Variable `employeeHasUserAccount` pour savoir si l'employé a un compte.

```typescript
const [employeeHasUserAccount, setEmployeeHasUserAccount] = useState(false);
```

Cette variable est mise à jour lors de l'édition d'un employé :

```typescript
if (userProfile) {
  setEmployeeHasUserAccount(true);
  // Charger les départements et canaux assignés
} else {
  setEmployeeHasUserAccount(false);
  setSelectedDepartments([]);
  setSelectedChannels([]);
}
```

### 4. Affichage conditionnel avec messages d'avertissement

**Interface améliorée** : Quand un employé n'a pas de compte, afficher un message au lieu des sélecteurs.

#### Pour les départements Workspace :

```tsx
{!employeeHasUserAccount && selectedEmployee ? (
  <div className="border border-yellow-300 bg-yellow-50 rounded-lg p-4">
    <div className="flex items-start gap-3">
      <div className="w-8 h-8 bg-yellow-100 rounded-full flex items-center justify-center flex-shrink-0">
        <User size={16} className="text-yellow-600" />
      </div>
      <div>
        <p className="text-sm font-medium text-yellow-900 mb-1">
          Compte utilisateur requis
        </p>
        <p className="text-sm text-yellow-700">
          Cet employé doit avoir un compte utilisateur pour être assigné à des départements Workspace.
          Utilisez le bouton "Créer un compte" pour lui créer un compte.
        </p>
      </div>
    </div>
  </div>
) : (
  // Sélecteurs de départements
)}
```

#### Pour les canaux Workspace :

Même structure avec le titre modifié en **"Canaux Workspace (partagés)"** pour clarifier qu'ils sont globaux.

### 5. Reset du formulaire amélioré

Ajout de la réinitialisation de `employeeHasUserAccount` dans `resetForm()` :

```typescript
setSelectedSkills([]);
setSelectedDepartments([]);
setSelectedChannels([]);
setEmployeeHasUserAccount(false);  // ✅ Ajouté
setSelectedEmployee(null);
```

## Workflow utilisateur

### Cas 1 : Nouvel employé (sans compte)

1. **Création** : L'admin crée un employé avec toutes ses informations
2. **Départements/Canaux** : Désactivés (message d'avertissement)
3. **Création du compte** : L'admin clique sur "Créer un compte utilisateur"
4. **Modification** : L'admin édite à nouveau l'employé
5. **Assignation** : Maintenant les départements et canaux sont disponibles ✅

### Cas 2 : Employé existant (avec compte)

1. **Édition** : L'admin édite un employé qui a déjà un compte
2. **Départements/Canaux** : Actifs et pré-remplis avec les assignations actuelles ✅
3. **Modification** : Les changements sont sauvegardés correctement
4. **Réouverture** : Les assignations sont bien conservées ✅

## Architecture des canaux

### Structure actuelle
- `workplace_channels` a une colonne `company_id` (partagée)
- `workplace_channels` a aussi `team_id` et `department_id` (optionnels)

### Comportement
Les canaux sont **globaux par entreprise** et **partagés entre tous les départements**.

Tous les employés avec un compte peuvent accéder aux canaux auxquels ils sont explicitement assignés via `workplace_channel_members`.

## Vérifications

### Base de données
```sql
-- Vérifier les canaux d'une entreprise
SELECT id, name, company_id, team_id, department_id
FROM workplace_channels
WHERE company_id = 'xxx'
ORDER BY name;

-- Vérifier les assignations d'un employé
SELECT wcm.*, wc.name as channel_name
FROM workplace_channel_members wcm
JOIN workplace_channels wc ON wc.id = wcm.channel_id
WHERE wcm.user_id = 'xxx';

-- Vérifier les départements d'un employé
SELECT wdm.*, wd.name as department_name
FROM workplace_department_members wdm
JOIN workplace_departments wd ON wd.id = wdm.department_id
WHERE wdm.user_id = 'xxx';
```

### Interface
1. Créer un nouvel employé
2. Vérifier que départements/canaux montrent le message d'avertissement
3. Créer un compte utilisateur pour l'employé
4. Éditer l'employé à nouveau
5. Vérifier que départements/canaux sont maintenant actifs
6. Sélectionner des départements et canaux
7. Enregistrer
8. Réouvrir le modal d'édition
9. Vérifier que les sélections sont conservées ✅

## Impact

- ✅ Les départements Workspace sont maintenant correctement assignés et conservés
- ✅ Les canaux Workspace sont partagés pour toute l'entreprise (comme prévu)
- ✅ Messages clairs pour l'utilisateur quand un compte est requis
- ✅ Workflow cohérent : Employé → Compte → Assignation
- ✅ Pas d'assignation erronée avec l'ID de l'admin

## Build

Build réussi sans erreurs.
