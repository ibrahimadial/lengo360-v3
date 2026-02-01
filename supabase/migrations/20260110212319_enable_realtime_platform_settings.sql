/*
  # Activer Realtime pour les paramètres de la plateforme

  1. Configuration Realtime
    - Active la publication realtime pour `platform_settings`
    - Configure la réplication pour permettre les mises à jour en temps réel
  
  2. Objectif
    - Permettre aux utilisateurs de voir instantanément les modifications
      des paramètres de la plateforme (maintenance, inscriptions, etc.)
    - Synchronisation en temps réel entre le portail admin et les pages publiques

  3. Tables concernées
    - `platform_settings` : Paramètres globaux de la plateforme
*/

-- Enable realtime for platform_settings table if not already enabled
DO $$ 
BEGIN
  -- Check if table is already in publication
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables 
    WHERE pubname = 'supabase_realtime' 
    AND tablename = 'platform_settings'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE platform_settings;
  END IF;
END $$;

-- Set replica identity to full to allow realtime updates
ALTER TABLE platform_settings REPLICA IDENTITY FULL;
