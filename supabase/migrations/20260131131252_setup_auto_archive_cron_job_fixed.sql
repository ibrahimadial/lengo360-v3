/*
  # Configuration du job automatique d'archivage

  1. Job automatique
    - Essayer d'activer l'extension pg_cron si disponible
    - Créer un job qui s'exécute quotidiennement à 2h du matin
    - Archive automatiquement les posts de plus de 30 jours

  2. Note
    - Si pg_cron n'est pas disponible dans votre environnement Supabase,
      vous pouvez appeler la fonction manuellement ou via un edge function
*/

-- Essayer d'activer pg_cron (peut échouer si non disponible, c'est ok)
DO $outer$
BEGIN
  -- Vérifier si pg_cron est déjà installé
  IF NOT EXISTS (
    SELECT 1 FROM pg_extension WHERE extname = 'pg_cron'
  ) THEN
    -- Essayer de créer l'extension (nécessite des privilèges super admin)
    BEGIN
      CREATE EXTENSION IF NOT EXISTS pg_cron;
    EXCEPTION
      WHEN OTHERS THEN
        RAISE NOTICE 'pg_cron extension is not available. Archive function can be called manually or via edge function.';
    END;
  END IF;
END $outer$;

-- Créer le job cron si pg_cron est disponible
DO $outer$
DECLARE
  job_id bigint;
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
    -- Supprimer le job s'il existe déjà
    BEGIN
      SELECT cron.unschedule('archive-old-workplace-posts') INTO job_id;
    EXCEPTION
      WHEN OTHERS THEN
        -- Le job n'existait pas, c'est ok
        NULL;
    END;
    
    -- Créer un nouveau job qui s'exécute tous les jours à 2h du matin
    SELECT cron.schedule(
      'archive-old-workplace-posts',
      '0 2 * * *',
      'SELECT archive_old_workplace_posts();'
    ) INTO job_id;
    
    RAISE NOTICE 'Cron job for archiving old workplace posts created successfully with job_id: %', job_id;
  ELSE
    RAISE NOTICE 'pg_cron not available. Please call archive_old_workplace_posts() manually or via scheduled edge function';
  END IF;
EXCEPTION
  WHEN OTHERS THEN
    RAISE NOTICE 'Could not create cron job: %. Archive function can be called manually.', SQLERRM;
END $outer$;