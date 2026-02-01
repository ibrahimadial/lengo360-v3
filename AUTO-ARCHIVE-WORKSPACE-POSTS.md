# Système d'archivage automatique des posts du Workspace

## Vue d'ensemble

Les posts du fil d'actualité du Workspace sont automatiquement archivés après 30 jours pour maintenir la pertinence du contenu et améliorer les performances.

## Fonctionnalités

### 1. Archivage automatique
- **Période**: Les posts de plus de 30 jours sont automatiquement archivés
- **Fréquence**: Le processus d'archivage s'exécute quotidiennement à 2h du matin (si pg_cron est disponible)
- **Alternative**: Edge Function `archive-old-posts` disponible pour l'archivage manuel ou programmé

### 2. Affichage des posts

#### Posts actifs (par défaut)
- Tous les utilisateurs voient uniquement les posts des 30 derniers jours
- Affichage optimisé et rapide
- Aucun indicateur visuel spécial

#### Posts archivés (optionnel)
- Bouton "Voir archives" dans l'en-tête du fil d'actualité
- Badge "Archivé" sur chaque post
- Date d'archivage affichée
- Possibilité de revenir aux posts actifs avec "Posts archivés"

### 3. Indicateurs visuels

Les posts archivés affichent :
- Un badge gris "Archivé" à côté du nom de l'auteur
- La date de création ET la date d'archivage
- Interface légèrement différente pour distinction claire

## Architecture technique

### Base de données

**Table**: `workplace_posts`

Nouvelles colonnes ajoutées :
```sql
archived boolean DEFAULT false
archived_at timestamptz
```

**Index** pour optimisation :
- `idx_workplace_posts_archived` sur (archived, created_at)
- `idx_workplace_posts_not_archived` sur archived WHERE archived = false

### Fonctions disponibles

#### 1. `archive_old_workplace_posts()`
Archive automatiquement tous les posts de plus de 30 jours.

```sql
SELECT archive_old_workplace_posts();
```

#### 2. `unarchive_workplace_post(post_id)`
Désarchive un post spécifique si nécessaire.

```sql
SELECT unarchive_workplace_post('uuid-du-post');
```

### Edge Function

**Endpoint**: `/archive-old-posts`

Permet d'appeler l'archivage via HTTP :
```bash
curl -X POST https://votre-projet.supabase.co/functions/v1/archive-old-posts
```

Réponse :
```json
{
  "success": true,
  "message": "Posts archivés avec succès",
  "timestamp": "2026-01-31T..."
}
```

### Job automatique (pg_cron)

Si l'extension pg_cron est disponible :
- **Nom du job**: `archive-old-workplace-posts`
- **Fréquence**: Tous les jours à 2h00
- **Action**: Exécute `archive_old_workplace_posts()`

Pour vérifier le job :
```sql
SELECT * FROM cron.job WHERE jobname = 'archive-old-workplace-posts';
```

## Impact sur les composants

Les composants suivants filtrent automatiquement les posts archivés :

1. **PostsFeed** (`src/components/workspace/PostsFeed.tsx`)
   - Filtre les posts archivés par défaut
   - Bouton pour basculer vers les archives

2. **WorkspaceStats** (`src/components/workspace/WorkspaceStats.tsx`)
   - Compte uniquement les posts actifs

3. **PollsManager** (`src/components/workspace/PollsManager.tsx`)
   - Affiche uniquement les sondages actifs

## Migration

Les posts existants de plus de 30 jours ont été automatiquement archivés lors de la première exécution de la migration.

## Performance

**Avant l'archivage** :
- Toutes les requêtes parcourent tous les posts, même anciens
- Performance dégradée avec le temps

**Après l'archivage** :
- Index optimisé sur `archived = false`
- Requêtes beaucoup plus rapides
- Pagination plus efficace

## Maintenance

### Archivage manuel
Si vous devez archiver manuellement :
```sql
SELECT archive_old_workplace_posts();
```

### Désarchivage
Pour réactiver un post :
```sql
SELECT unarchive_workplace_post('uuid-du-post');
```

### Modification de la période
Pour changer la période de 30 jours, modifiez la fonction :
```sql
CREATE OR REPLACE FUNCTION archive_old_workplace_posts()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE workplace_posts
  SET
    archived = true,
    archived_at = now()
  WHERE
    archived = false
    AND created_at < (now() - interval '45 days'); -- Changer ici
END;
$$;
```

## Considérations

### Données archivées
- Les posts archivés ne sont PAS supprimés
- Ils restent dans la base de données
- Accessibles via le bouton "Voir archives"
- Peuvent être désarchivés si nécessaire

### Commentaires et réactions
- Les commentaires et réactions sur les posts archivés sont conservés
- Ils restent accessibles quand on consulte les archives

### Permissions
- Les mêmes permissions RLS s'appliquent aux posts archivés
- Seuls les membres de l'équipe peuvent voir les archives

## Support

Pour toute question ou personnalisation du système d'archivage, contactez l'équipe technique.
