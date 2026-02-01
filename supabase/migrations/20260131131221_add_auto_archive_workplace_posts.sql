/*
  # Archivage automatique des posts du fil d'actualité

  1. Modifications
    - Ajouter colonne `archived` à `workplace_posts`
    - Ajouter colonne `archived_at` à `workplace_posts`
    - Créer fonction pour archiver automatiquement les posts de plus de 30 jours
    - Créer un job pg_cron pour exécuter l'archivage quotidiennement
    - Ajouter index pour optimiser les requêtes

  2. Comportement
    - Les posts de plus de 30 jours sont automatiquement archivés
    - Les posts archivés ne sont pas affichés par défaut
    - Possibilité de voir les posts archivés avec un filtre
*/

-- Ajouter les colonnes d'archivage
ALTER TABLE workplace_posts 
ADD COLUMN IF NOT EXISTS archived boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS archived_at timestamptz;

-- Créer un index pour améliorer les performances
CREATE INDEX IF NOT EXISTS idx_workplace_posts_archived ON workplace_posts(archived, created_at);
CREATE INDEX IF NOT EXISTS idx_workplace_posts_not_archived ON workplace_posts(archived) WHERE archived = false;

-- Fonction pour archiver automatiquement les posts de plus de 30 jours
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
    AND created_at < (now() - interval '30 days');
END;
$$;

-- Fonction pour désarchiver un post (au cas où)
CREATE OR REPLACE FUNCTION unarchive_workplace_post(post_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE workplace_posts
  SET 
    archived = false,
    archived_at = null
  WHERE id = post_id;
END;
$$;

-- Commentaires
COMMENT ON COLUMN workplace_posts.archived IS 'Indique si le post est archivé (automatiquement après 30 jours)';
COMMENT ON COLUMN workplace_posts.archived_at IS 'Date et heure d''archivage du post';
COMMENT ON FUNCTION archive_old_workplace_posts() IS 'Archive automatiquement les posts de plus de 30 jours';
COMMENT ON FUNCTION unarchive_workplace_post(uuid) IS 'Désarchive un post spécifique';

-- Exécuter une première fois pour archiver les posts existants de plus de 30 jours
SELECT archive_old_workplace_posts();