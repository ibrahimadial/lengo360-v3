# Guide du Système de Notifications Workspace

## Vue d'ensemble

Un système de notifications en temps réel a été ajouté au Workspace, similaire au système de Support VIP. Les utilisateurs reçoivent maintenant des notifications instantanées pour :

- **Nouveaux posts** dans les canaux de leur département
- **Nouveaux documents** partagés dans leur département
- **Nouveaux membres** qui rejoignent leur département
- **Réactions** sur leurs posts (prévu)
- **Commentaires** sur leurs posts (prévu)

## Fonctionnalités

### 1. Bell de notification (en haut du Workspace)

- **Badge rouge** avec le nombre de notifications non lues (max 9+)
- **Clic** pour ouvrir le panneau des notifications
- **Temps réel** : Les notifications apparaissent instantanément

### 2. Panneau des notifications

- Liste de toutes les notifications récentes (50 max)
- Icônes contextuelles :
  - 💬 Nouveau post
  - 📄 Nouveau document
  - 👤 Nouveau membre
  - ❤️ Réaction (à venir)
  - 💭 Commentaire (à venir)

- Actions disponibles :
  - **Marquer comme lu** (une notification)
  - **Tout marquer comme lu** (toutes les notifications)
  - **Supprimer** une notification (bouton X)

### 3. Badges sur les départements (Sidebar)

- Chaque département affiche un **badge rouge** avec le nombre de notifications non lues
- Exemple : `Ventes (2)` avec un badge rouge "2"
- Aide à identifier rapidement où il y a de l'activité

## Comportement

### Exclusions automatiques

- L'auteur d'un post **ne reçoit PAS** de notification pour son propre post
- L'uploader d'un document **ne reçoit PAS** de notification pour son propre upload
- Un nouveau membre **ne reçoit PAS** de notification pour sa propre adhésion

### Ciblage des notifications

Les notifications sont envoyées uniquement aux **membres du département concerné**.

Par exemple :
- Un post dans le canal "Ventes" → Tous les membres du département "Ventes" sont notifiés
- Un document partagé dans "Marketing" → Tous les membres du département "Marketing" sont notifiés

## Architecture technique

### Table : `workspace_notifications`

```sql
- id: UUID
- user_id: Référence à auth.users
- company_id: Référence à companies
- department_id: Référence à workplace_departments
- channel_id: Référence à workplace_channels (optionnel)
- type: 'new_post' | 'new_document' | 'new_member' | 'post_reaction' | 'post_comment'
- title: Titre de la notification
- message: Message descriptif
- related_id: ID de l'objet lié (post, document, etc.)
- related_user_id: ID de l'utilisateur qui a déclenché la notification
- related_user_name: Nom de l'utilisateur pour affichage
- is_read: boolean
- created_at: timestamp
```

### Triggers automatiques

1. **trigger_notify_new_post** : Déclenché à l'insertion d'un post
2. **trigger_notify_new_document** : Déclenché à l'insertion d'un document
3. **trigger_notify_new_member** : Déclenché à l'ajout d'un membre

### Fonctions RPC

- `mark_workspace_notification_read(notification_id)` : Marque une notification comme lue
- `mark_all_workspace_notifications_read(company_id)` : Marque toutes les notifications comme lues

### Temps réel (Realtime)

La table `workspace_notifications` est activée pour le realtime Supabase :
- Les INSERT/UPDATE sont écoutés en temps réel
- Le badge et la liste se mettent à jour automatiquement sans rechargement

## Composants

### WorkspaceNotificationBell

- Affiche le bell icon avec le badge
- Gère l'ouverture/fermeture du panneau
- Écoute les changements en temps réel

### TeamSidebar (modifié)

- Affiche les badges de notification par département
- Met à jour les compteurs en temps réel

## RLS (Row Level Security)

Toutes les politiques sont strictement définies :

- Les utilisateurs peuvent **voir uniquement leurs propres notifications**
- Les utilisateurs peuvent **mettre à jour uniquement leurs propres notifications** (marquer comme lu)
- Les utilisateurs peuvent **supprimer uniquement leurs propres notifications**

## Test et vérification

### Scénario de test 1 : Nouveau post

1. Utilisateur A crée un post dans le canal "Général" du département "Ventes"
2. Tous les membres de "Ventes" (sauf A) reçoivent une notification
3. Le badge rouge apparaît sur le bell et sur le département "Ventes"
4. Clic sur le bell → La notification apparaît : "John Doe a publié un nouveau post"

### Scénario de test 2 : Nouveau document

1. Utilisateur B partage un document dans le département "Marketing"
2. Tous les membres de "Marketing" (sauf B) reçoivent une notification
3. Le badge rouge apparaît
4. Message : "Jane Smith a partagé un document : Rapport Q1.pdf"

### Scénario de test 3 : Nouveau membre

1. L'admin ajoute un nouveau membre dans le département "Support"
2. Tous les membres existants de "Support" reçoivent une notification
3. Message : "Alice Johnson a rejoint le département Support"

## Prochaines améliorations possibles

- [ ] Notifications pour les réactions aux posts
- [ ] Notifications pour les commentaires
- [ ] Notifications pour les mentions (@user)
- [ ] Filtres de notifications (par type)
- [ ] Notifications par email (résumé quotidien/hebdomadaire)
- [ ] Préférences de notification par utilisateur
- [ ] Notifications push (navigateur)
- [ ] Historique des notifications (plus de 50)
- [ ] Recherche dans les notifications

## Support

En cas de problème :
1. Vérifier que RLS est bien activé sur `workspace_notifications`
2. Vérifier que realtime est activé : `ALTER PUBLICATION supabase_realtime ADD TABLE workspace_notifications;`
3. Vérifier les triggers dans la base de données
4. Consulter les logs de la console navigateur pour les erreurs de subscription
