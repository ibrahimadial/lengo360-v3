# Tableau de Bord Employé Personnalisé

## Vue d'ensemble

Les employés qui n'ont pas accès au tableau de bord complet de l'entreprise sont automatiquement redirigés vers un tableau de bord personnalisé adapté à leur rôle et leurs permissions.

## Fonctionnement

### Redirection Automatique

Lorsqu'un employé se connecte à l'application :

1. **Si l'employé a accès au module "Dashboard"** → Affichage du tableau de bord complet de l'entreprise
2. **Si l'employé n'a PAS accès au module "Dashboard"** → Redirection automatique vers le tableau de bord employé personnalisé

Cette redirection est **transparente** et **automatique** - aucune action de l'utilisateur n'est requise.

## Contenu du Tableau de Bord Employé

### 1. Indicateurs Personnels (Widgets)

#### Mes Tâches
- **Total** : Nombre total de tâches assignées
- **Complétées** : Tâches terminées
- **En cours** : Tâches en attente
- **En retard** : Alerte si des tâches ont dépassé leur échéance

#### Mes Projets
- **Projets Actifs** : Nombre de projets auxquels l'employé participe
- **Projets Terminés** : Historique des projets complétés

#### Congés
- **Jours Restants** : Solde de congés disponibles
- **Demandes en Attente** : Nombre de demandes de congés en attente d'approbation
- **Demandes Approuvées** : Congés validés

#### Temps de Travail
- **Aujourd'hui** : Heures travaillées aujourd'hui
- **Cette Semaine** : Cumul hebdomadaire
- **Ce Mois** : Cumul mensuel

### 2. Accès Rapides

Des raccourcis vers les modules disponibles selon les permissions de l'employé :

- **Mes Tâches** (si accès au module Projects)
- **Workspace** (toujours accessible)
- **Mes Congés** (si accès au module HR)
- **Mes Temps** (si accès au module HR)
- **Documents** (si accès au module Resources)
- **Mon Profil** (toujours accessible)

Les accès rapides s'adaptent automatiquement selon les droits de l'employé.

### 3. Tâches Récentes

Liste des 5 dernières tâches assignées à l'employé avec :
- **Titre de la tâche**
- **Projet associé**
- **Date d'échéance**
- **Statut** (À faire / En cours / Terminée)
- **Indicateur visuel** pour les tâches en retard

Bouton "Voir tout" disponible si l'employé a accès au module Projects.

### 4. Indicateurs de Performance

#### Taux de Complétion
Barre de progression montrant le pourcentage de tâches complétées par rapport au total.

#### Heures Cette Semaine
Progression des heures travaillées par rapport à l'objectif hebdomadaire (40h par défaut).

#### Résumé
- Nombre de projets actifs
- Nombre de tâches complétées
- Liste des compétences de l'employé

### 5. Alertes et Notifications

#### Tâches en Retard
Si l'employé a des tâches en retard, un bandeau d'alerte rouge s'affiche en haut du tableau de bord avec :
- Le nombre de tâches en retard
- Un message d'action

#### Accès au Dashboard Complet
Si l'employé a également accès au dashboard complet, un bandeau bleu lui permet d'y accéder rapidement.

## Données Affichées

### Sources de Données

Les informations proviennent de plusieurs tables :

1. **Tâches** (`tasks`)
   - Tâches assignées à l'employé
   - Statuts et échéances
   - Projets associés

2. **Projets** (`projects`)
   - Projets où l'employé est membre
   - Statuts des projets

3. **Congés** (`leave_requests`)
   - Demandes de congés de l'employé
   - Solde de congés disponible

4. **Temps de Travail** (`time_entries`)
   - Heures enregistrées par l'employé
   - Cumuls journaliers, hebdomadaires, mensuels

5. **Profil** (`profiles` et `employees`)
   - Informations personnelles
   - Poste et compétences
   - Rôle et permissions

### Calculs Automatiques

#### Tâches en Retard
Une tâche est considérée en retard si :
- Elle n'est pas complétée (`status !== 'completed'`)
- Sa date d'échéance (`due_date`) est dépassée

#### Périodes de Temps
- **Aujourd'hui** : Depuis minuit (00:00)
- **Cette Semaine** : Depuis le début de la semaine (dimanche)
- **Ce Mois** : Depuis le 1er du mois

## Permissions et Sécurité

### Accès aux Données

- L'employé ne voit **QUE ses propres données**
- Filtrage automatique par `user_id` ou `employee_id`
- Filtrage par `company_id` pour isolation multi-tenant

### Contrôle d'Accès

Les accès rapides et fonctionnalités s'affichent selon les permissions RLS :

```typescript
// Exemple de vérification de permission
if (permissions.includes('projects')) {
  // Afficher l'accès rapide "Mes Tâches"
}
```

### RLS (Row Level Security)

Toutes les requêtes respectent les politiques RLS de Supabase :
- Les données ne peuvent être lues que par leur propriétaire
- Ou par les administrateurs avec les permissions appropriées

## Personnalisation par Rôle

Le tableau de bord s'adapte automatiquement selon :

### 1. Le Rôle de l'Employé

Les permissions du rôle déterminent :
- Quels modules sont accessibles
- Quels accès rapides sont affichés
- Quelles données sont visibles

### 2. Le Poste de l'Employé

Affiché dans l'en-tête du tableau de bord :
```
Bonjour, Jean Dupont !
Développeur Senior • Date du jour
```

### 3. Les Compétences

Si l'employé a des compétences enregistrées, elles sont affichées sous forme de badges dans la section "Indicateurs de Performance".

## Expérience Utilisateur

### Chargement

Pendant le chargement des données :
```
[Spinner animé]
```

### Aucune Donnée

Si l'employé n'a pas encore de données :
```
[Icône]
Aucune tâche récente
```

### Navigation

- **Clics sur les accès rapides** → Redirection vers le module correspondant
- **Bouton "Voir tout"** → Redirection vers la liste complète
- **Bouton "Dashboard Entreprise"** → Accès au tableau de bord complet (si permission)

## Avantages

### Pour les Employés

1. **Vue personnalisée** de leur activité
2. **Accès direct** à leurs informations
3. **Suivi de performance** en temps réel
4. **Alertes proactives** pour les tâches en retard
5. **Interface simplifiée** et intuitive

### Pour les Entreprises

1. **Autonomie des employés** - moins de demandes d'information
2. **Productivité améliorée** - visibilité sur les tâches
3. **Transparence** - chacun voit ses objectifs
4. **Engagement** - sentiment d'appartenance
5. **Sécurité** - données isolées par employé

## Architecture Technique

### Composant Principal

**Fichier** : `src/components/dashboard/EmployeeDashboard.tsx`

**Hooks utilisés** :
- `useAuth()` - Authentification
- `useNavigate()` - Navigation
- `useState()` - État local
- `useEffect()` - Chargement des données

### Intégration

**Fichier** : `src/pages/DashboardApp.tsx`

```typescript
import EmployeeDashboard from '../components/dashboard/EmployeeDashboard';

// Dans le rendu principal
{!canAccessModule('dashboard') ? (
  <EmployeeDashboard />
) : (
  // Dashboard complet
)}
```

### Requêtes Principales

1. **Profil de l'employé**
```typescript
await supabase
  .from('profiles')
  .select('*, roles(name, permissions(...))')
  .eq('id', user.id)
  .single();
```

2. **Tâches assignées**
```typescript
await supabase
  .from('tasks')
  .select('*')
  .eq('assigned_to', employee_id)
  .eq('company_id', company_id);
```

3. **Heures de travail**
```typescript
await supabase
  .from('time_entries')
  .select('hours_worked')
  .eq('employee_id', employee_id);
```

## Maintenance

### Ajout de Nouveaux Widgets

Pour ajouter un nouveau widget :

1. **Récupérer les données** dans `fetchDashboardData()`
2. **Ajouter au state** `DashboardStats`
3. **Créer le widget** dans le JSX
4. **Styliser** avec Tailwind CSS

### Modification des Accès Rapides

Pour ajouter/modifier un accès rapide :

```typescript
const quickActions = [
  {
    name: 'Nom de l'action',
    icon: IconComponent,
    path: '/app/module',
    color: 'blue',
    available: permissions.includes('module_name')
  }
];
```

## Support

Pour toute question ou amélioration du tableau de bord employé, contactez l'équipe de développement.

---

**Version** : 1.0
**Dernière mise à jour** : Janvier 2026
