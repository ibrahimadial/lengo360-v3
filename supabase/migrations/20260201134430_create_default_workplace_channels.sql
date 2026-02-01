/*
  # Création automatique des canaux par défaut pour les workspaces
  
  1. Fonction
    - Crée automatiquement 4 canaux par défaut lors de la création d'une équipe
    - Canaux: Annonces, Général, Random, Aide & Support
    - Le canal "Annonces" est de type announcements
    
  2. Trigger
    - S'exécute après l'insertion d'une nouvelle équipe dans workplace_teams
    - Crée les canaux automatiquement
*/

-- Fonction pour créer les canaux par défaut
CREATE OR REPLACE FUNCTION create_default_workplace_channels()
RETURNS TRIGGER
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
BEGIN
  -- Canal Annonces (type announcements)
  INSERT INTO workplace_channels (company_id, team_id, name, description, channel_type, created_by)
  VALUES (
    NEW.company_id,
    NEW.id,
    'annonces',
    'Annonces importantes de l''équipe',
    'announcements',
    NEW.created_by
  );

  -- Canal Général
  INSERT INTO workplace_channels (company_id, team_id, name, description, channel_type, created_by)
  VALUES (
    NEW.company_id,
    NEW.id,
    'général',
    'Discussions générales de l''équipe',
    'general',
    NEW.created_by
  );

  -- Canal Random
  INSERT INTO workplace_channels (company_id, team_id, name, description, channel_type, created_by)
  VALUES (
    NEW.company_id,
    NEW.id,
    'random',
    'Discussions informelles et détente',
    'general',
    NEW.created_by
  );

  -- Canal Aide & Support
  INSERT INTO workplace_channels (company_id, team_id, name, description, channel_type, created_by)
  VALUES (
    NEW.company_id,
    NEW.id,
    'aide-support',
    'Questions et support technique',
    'general',
    NEW.created_by
  );

  RETURN NEW;
END;
$$;

-- Supprimer le trigger s'il existe déjà
DROP TRIGGER IF EXISTS trigger_create_default_channels ON workplace_teams;

-- Créer le trigger
CREATE TRIGGER trigger_create_default_channels
  AFTER INSERT ON workplace_teams
  FOR EACH ROW
  EXECUTE FUNCTION create_default_workplace_channels();

-- Créer les canaux par défaut pour les équipes existantes qui n'en ont pas
DO $$
DECLARE
  team_record RECORD;
  channel_count INTEGER;
BEGIN
  FOR team_record IN 
    SELECT id, company_id, created_by FROM workplace_teams
  LOOP
    -- Vérifier si cette équipe a déjà des canaux
    SELECT COUNT(*) INTO channel_count
    FROM workplace_channels
    WHERE team_id = team_record.id;
    
    -- Si aucun canal n'existe, créer les canaux par défaut
    IF channel_count = 0 THEN
      -- Canal Annonces
      INSERT INTO workplace_channels (company_id, team_id, name, description, channel_type, created_by)
      VALUES (
        team_record.company_id,
        team_record.id,
        'annonces',
        'Annonces importantes de l''équipe',
        'announcements',
        team_record.created_by
      );

      -- Canal Général
      INSERT INTO workplace_channels (company_id, team_id, name, description, channel_type, created_by)
      VALUES (
        team_record.company_id,
        team_record.id,
        'général',
        'Discussions générales de l''équipe',
        'general',
        team_record.created_by
      );

      -- Canal Random
      INSERT INTO workplace_channels (company_id, team_id, name, description, channel_type, created_by)
      VALUES (
        team_record.company_id,
        team_record.id,
        'random',
        'Discussions informelles et détente',
        'general',
        team_record.created_by
      );

      -- Canal Aide & Support
      INSERT INTO workplace_channels (company_id, team_id, name, description, channel_type, created_by)
      VALUES (
        team_record.company_id,
        team_record.id,
        'aide-support',
        'Questions et support technique',
        'general',
        team_record.created_by
      );
    END IF;
  END LOOP;
END $$;