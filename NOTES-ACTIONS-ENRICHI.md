# Notes & Actions - Fonctionnalité enrichie

## Vue d'ensemble

Le menu **"Notes & Actions"** a été complètement enrichi pour offrir une gestion professionnelle distinguant clairement deux types d'éléments:

### Notes
Prises de notes liées au travail - Pour documenter, archiver et retrouver facilement vos informations professionnelles.

### Actions
Tâches à réaliser, suivies et clôturées - Pour gérer votre charge de travail quotidienne avec un système de suivi complet.

---

## Nouvelles fonctionnalités

### 1. Système à deux onglets

#### Onglet "Actions"
- Vue en tableau Kanban (À faire, En cours, Terminées)
- Suivi de l'avancement avec statuts
- Gestion des priorités (Urgente, Haute, Moyenne, Basse)
- Dates d'échéance et détection automatique des retards
- Périodes de récurrence (Quotidienne, Hebdomadaire, Mensuelle)
- Statistiques en temps réel:
  - Total des actions
  - Actions à faire
  - Actions en cours
  - Actions terminées
  - Actions en retard

#### Onglet "Notes"
- Vue en grille (cartes type post-it)
- Système de tags pour catégoriser
- Fonction d'archivage
- Recherche full-text
- Filtre par tags
- Statistiques:
  - Notes actives
  - Notes archivées
  - Nombre de tags utilisés

### 2. Système de tags pour les notes

Les notes peuvent être taguées pour faciliter l'organisation:
- Ajout de tags multiples
- Filtrage par tag
- Comptage automatique des tags utilisés
- Interface intuitive pour gérer les tags

### 3. Archivage intelligent

- Archivez les notes/actions terminées pour garder un historique
- Basculez facilement entre vue active et vue archivée
- Les éléments archivés restent accessibles mais n'encombrent pas la vue principale

### 4. Recherche et filtres avancés

#### Barre de recherche
- Recherche dans les titres et descriptions
- Mise à jour en temps réel

#### Filtres pour Actions
- Par priorité (Urgente, Haute, Moyenne, Basse)
- Par statut (via le tableau Kanban)

#### Filtres pour Notes
- Par tag
- Actives vs Archivées

### 5. Formulaires adaptatifs

Le formulaire s'adapte automatiquement selon le type:

**Pour une Note:**
- Titre
- Description
- Tags
- Priorité

**Pour une Action:**
- Titre
- Description
- Date d'échéance (obligatoire)
- Période (Quotidienne, Hebdomadaire, Mensuelle)
- Priorité
- Statut (À faire, En cours, Terminée)

### 6. Indicateurs visuels

#### Pour les Actions:
- Couleur de bordure selon la priorité
- Icônes de statut claires
- Badge de retard pour les actions dépassées
- Affichage de la date d'échéance formatée

#### Pour les Notes:
- Badge de priorité
- Tags colorés et cliquables
- Date de création affichée
- Indicateur d'archivage

### 7. Actions rapides

Chaque élément dispose de boutons d'action rapide:
- **Archiver/Désarchiver** - Gérer le cycle de vie
- **Modifier** - Éditer les détails
- **Supprimer** - Retirer définitivement

Pour les Actions spécifiquement:
- **Toggle de statut** - Cliquer sur l'icône pour faire progresser (À faire → En cours → Terminée)

---

## Modifications techniques

### Base de données

Une migration a été appliquée pour ajouter:
- Colonne `type` : 'note' ou 'action'
- Colonne `tags` : Array de strings pour les tags
- Colonne `is_archived` : Boolean pour l'archivage
- Index de performance sur `type` et `is_archived`

### Interface utilisateur

Le composant `PersonalTasksManager` a été complètement réécrit:
- Interface à onglets claire
- Formulaires conditionnels selon le type
- Statistiques séparées par type
- Cartes spécialisées (ActionCard et NoteCard)
- Filtres et recherche intelligents

### Accessibilité

Le menu reste accessible à tous les employés sans restriction de permissions.

---

## Guide d'utilisation

### Créer une Note

1. Cliquez sur "Notes & Actions" dans le menu
2. Sélectionnez l'onglet "Notes"
3. Cliquez sur "Nouvelle Note"
4. Remplissez:
   - Titre de votre note
   - Description détaillée
   - Ajoutez des tags pour catégoriser
   - Sélectionnez une priorité
5. Cliquez sur "Créer"

### Créer une Action

1. Cliquez sur "Notes & Actions" dans le menu
2. Restez sur l'onglet "Actions" (par défaut)
3. Cliquez sur "Nouvelle Action"
4. Remplissez:
   - Titre de l'action
   - Description
   - Date d'échéance
   - Période (quotidienne, hebdomadaire, mensuelle)
   - Priorité
   - Statut initial
5. Cliquez sur "Créer"

### Faire progresser une Action

1. Cliquez sur l'icône de statut de l'action
2. L'action progresse automatiquement:
   - ⭕ À faire → 🕐 En cours → ✅ Terminée
3. Une fois terminée, la date de complétion est enregistrée

### Organiser avec les Tags

1. Créez des tags comme "Réunion", "Client", "Urgent", "Idée"
2. Ajoutez plusieurs tags à une note si nécessaire
3. Utilisez le filtre par tag pour retrouver rapidement vos notes

### Archiver les anciens éléments

1. Cliquez sur l'icône d'archivage (📦)
2. L'élément est déplacé dans les archives
3. Cliquez sur "Voir archivées" pour consulter les archives
4. Cliquez à nouveau sur l'icône pour désarchiver

### Rechercher

Utilisez la barre de recherche pour trouver rapidement:
- Des mots-clés dans les titres
- Des termes dans les descriptions
- Fonctionne sur les notes ET les actions

---

## Cas d'usage

### Scénario 1: Compte-rendu de réunion
**Type:** Note
- Créez une note avec le titre "CR Réunion Client XYZ - 31/01/2026"
- Ajoutez les détails dans la description
- Taguez avec "Réunion", "Client", "XYZ"
- Archivez après quelques semaines

### Scénario 2: Tâche récurrente
**Type:** Action
- Créez une action "Rapport hebdomadaire"
- Définissez la période comme "Hebdomadaire"
- Priorité: Moyenne
- Vous recevrez un rappel chaque semaine

### Scénario 3: Urgence
**Type:** Action
- Créez une action "Corriger bug production"
- Priorité: Urgente
- Date d'échéance: Aujourd'hui
- L'action apparaîtra en rouge si dépassée

### Scénario 4: Base de connaissances personnelle
**Type:** Note
- Créez des notes avec vos procédures
- Taguez par domaine: "Technique", "Process", "Formation"
- Gardez-les actives pour consultation rapide

---

## Avantages

### Pour l'Organisation
- Meilleure traçabilité des actions
- Historique complet via l'archivage
- Statistiques de productivité

### Pour l'Employé
- Clarté entre notes et actions
- Gestion du temps améliorée
- Recherche rapide et efficace
- Organisation personnalisée avec tags

### Pour la Productivité
- Réduction du temps de recherche
- Priorisation claire des tâches
- Détection automatique des retards
- Archivage pour éviter la surcharge d'information

---

## Sécurité et confidentialité

- Chaque utilisateur ne voit que ses propres notes et actions
- Les RLS (Row Level Security) de Supabase garantissent l'isolation
- Aucun accès croisé possible entre employés
- Données chiffrées en base de données

---

## Support et questions

Pour toute question ou suggestion d'amélioration sur les Notes & Actions, contactez l'équipe technique ou votre responsable.
