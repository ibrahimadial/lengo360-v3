/*
  # Assignation des canaux aux départements

  1. Migration
    - Assigne les canaux existants aux départements
    - Les canaux d'une équipe sont dupliqués pour chaque département de la company

  2. Logique
    - Pour chaque canal sans department_id
    - Créer une copie pour chaque département de la company
*/

-- Fonction pour assigner les canaux aux départements
DO $$
DECLARE
  channel_record RECORD;
  dept_record RECORD;
  existing_count INTEGER;
BEGIN
  -- Pour chaque canal qui n'a pas de department_id
  FOR channel_record IN
    SELECT * FROM workplace_channels WHERE department_id IS NULL
  LOOP
    -- Récupérer tous les départements de la company
    FOR dept_record IN
      SELECT id FROM workplace_departments WHERE company_id = channel_record.company_id
    LOOP
      -- Vérifier si un canal avec le même nom existe déjà pour ce département
      SELECT COUNT(*) INTO existing_count
      FROM workplace_channels
      WHERE name = channel_record.name
        AND department_id = dept_record.id
        AND company_id = channel_record.company_id;

      -- Si le canal n'existe pas pour ce département, le créer
      IF existing_count = 0 THEN
        INSERT INTO workplace_channels (
          company_id,
          team_id,
          department_id,
          name,
          description,
          channel_type,
          created_by
        )
        VALUES (
          channel_record.company_id,
          channel_record.team_id,
          dept_record.id,
          channel_record.name,
          channel_record.description,
          channel_record.channel_type,
          channel_record.created_by
        );
      END IF;
    END LOOP;

    -- Supprimer l'ancien canal (celui sans department_id)
    DELETE FROM workplace_channels WHERE id = channel_record.id;
  END LOOP;
END $$;

-- Modifier le trigger pour créer les canaux par département
CREATE OR REPLACE FUNCTION create_default_workplace_channels_for_department()
RETURNS TRIGGER
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
DECLARE
  company_team_id uuid;
  company_creator uuid;
BEGIN
  -- Récupérer l'équipe et le créateur de la company
  SELECT wt.id, wt.created_by INTO company_team_id, company_creator
  FROM workplace_teams wt
  WHERE wt.company_id = NEW.company_id
  LIMIT 1;

  -- Si pas d'équipe trouvée, utiliser les valeurs par défaut
  IF company_team_id IS NULL THEN
    company_creator := NEW.created_by;
  END IF;

  -- Canal Annonces (type announcements)
  INSERT INTO workplace_channels (company_id, team_id, department_id, name, description, channel_type, created_by)
  VALUES (
    NEW.company_id,
    company_team_id,
    NEW.id,
    'annonces',
    'Annonces importantes du département',
    'announcements',
    company_creator
  );

  -- Canal Général
  INSERT INTO workplace_channels (company_id, team_id, department_id, name, description, channel_type, created_by)
  VALUES (
    NEW.company_id,
    company_team_id,
    NEW.id,
    'général',
    'Discussions générales du département',
    'general',
    company_creator
  );

  -- Canal Random
  INSERT INTO workplace_channels (company_id, team_id, department_id, name, description, channel_type, created_by)
  VALUES (
    NEW.company_id,
    company_team_id,
    NEW.id,
    'random',
    'Discussions informelles et détente',
    'general',
    company_creator
  );

  -- Canal Aide & Support
  INSERT INTO workplace_channels (company_id, team_id, department_id, name, description, channel_type, created_by)
  VALUES (
    NEW.company_id,
    company_team_id,
    NEW.id,
    'aide-support',
    'Questions et support technique',
    'general',
    company_creator
  );

  RETURN NEW;
END;
$$;

-- Supprimer le trigger s'il existe déjà
DROP TRIGGER IF EXISTS trigger_create_default_channels_for_department ON workplace_departments;

-- Créer le trigger pour les nouveaux départements
CREATE TRIGGER trigger_create_default_channels_for_department
  AFTER INSERT ON workplace_departments
  FOR EACH ROW
  EXECUTE FUNCTION create_default_workplace_channels_for_department();
