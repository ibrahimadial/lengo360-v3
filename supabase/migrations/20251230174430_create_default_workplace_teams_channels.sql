/*
  # Création d'équipes et canaux Workplace par défaut

  1. Équipes par défaut
    - Équipe Générale (pour toute l'entreprise)
    - Équipes par départements clés

  2. Canaux par défaut
    - Canaux généraux (Annonces, Général, Random)
    - Canaux spécifiques par équipe

  3. Notes
    - S'applique à toutes les entreprises existantes
    - Trigger pour nouvelles entreprises
*/

-- Fonction pour créer équipes et canaux Workplace par défaut
CREATE OR REPLACE FUNCTION add_default_workplace_teams_channels(target_company_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  general_team_id uuid;
  hr_team_id uuid;
  sales_team_id uuid;
  it_team_id uuid;
BEGIN
  -- Créer l'équipe Générale
  INSERT INTO workplace_teams (company_id, name, description, is_default, created_by)
  VALUES (target_company_id, 'Équipe Générale', 'Équipe principale de l''entreprise', true, NULL)
  ON CONFLICT DO NOTHING
  RETURNING id INTO general_team_id;

  -- Si l'équipe existe déjà, récupérer son ID
  IF general_team_id IS NULL THEN
    SELECT id INTO general_team_id
    FROM workplace_teams
    WHERE company_id = target_company_id AND name = 'Équipe Générale'
    LIMIT 1;
  END IF;

  -- Créer des canaux pour l'équipe générale
  IF general_team_id IS NOT NULL THEN
    INSERT INTO workplace_channels (company_id, team_id, name, description, channel_type, created_by)
    VALUES
      (target_company_id, general_team_id, 'Annonces', 'Annonces importantes de l''entreprise', 'public', NULL),
      (target_company_id, general_team_id, 'Général', 'Discussions générales', 'public', NULL),
      (target_company_id, general_team_id, 'Random', 'Discussions informelles', 'public', NULL),
      (target_company_id, general_team_id, 'Aide & Support', 'Questions et assistance', 'public', NULL)
    ON CONFLICT DO NOTHING;
  END IF;

  -- Créer l'équipe RH
  INSERT INTO workplace_teams (company_id, name, description, is_default, created_by)
  VALUES (target_company_id, 'Ressources Humaines', 'Équipe RH', false, NULL)
  ON CONFLICT DO NOTHING
  RETURNING id INTO hr_team_id;

  IF hr_team_id IS NULL THEN
    SELECT id INTO hr_team_id
    FROM workplace_teams
    WHERE company_id = target_company_id AND name = 'Ressources Humaines'
    LIMIT 1;
  END IF;

  IF hr_team_id IS NOT NULL THEN
    INSERT INTO workplace_channels (company_id, team_id, name, description, channel_type, created_by)
    VALUES
      (target_company_id, hr_team_id, 'Recrutement', 'Processus de recrutement', 'public', NULL),
      (target_company_id, hr_team_id, 'Formation', 'Formations et développement', 'public', NULL),
      (target_company_id, hr_team_id, 'Congés', 'Gestion des congés', 'public', NULL)
    ON CONFLICT DO NOTHING;
  END IF;

  -- Créer l'équipe Commercial
  INSERT INTO workplace_teams (company_id, name, description, is_default, created_by)
  VALUES (target_company_id, 'Commercial & Ventes', 'Équipe commerciale', false, NULL)
  ON CONFLICT DO NOTHING
  RETURNING id INTO sales_team_id;

  IF sales_team_id IS NULL THEN
    SELECT id INTO sales_team_id
    FROM workplace_teams
    WHERE company_id = target_company_id AND name = 'Commercial & Ventes'
    LIMIT 1;
  END IF;

  IF sales_team_id IS NOT NULL THEN
    INSERT INTO workplace_channels (company_id, team_id, name, description, channel_type, created_by)
    VALUES
      (target_company_id, sales_team_id, 'Opportunités', 'Nouvelles opportunités commerciales', 'public', NULL),
      (target_company_id, sales_team_id, 'Clients', 'Suivi clients', 'public', NULL),
      (target_company_id, sales_team_id, 'Objectifs', 'Objectifs et résultats', 'public', NULL)
    ON CONFLICT DO NOTHING;
  END IF;

  -- Créer l'équipe IT
  INSERT INTO workplace_teams (company_id, name, description, is_default, created_by)
  VALUES (target_company_id, 'Informatique', 'Équipe IT', false, NULL)
  ON CONFLICT DO NOTHING
  RETURNING id INTO it_team_id;

  IF it_team_id IS NULL THEN
    SELECT id INTO it_team_id
    FROM workplace_teams
    WHERE company_id = target_company_id AND name = 'Informatique'
    LIMIT 1;
  END IF;

  IF it_team_id IS NOT NULL THEN
    INSERT INTO workplace_channels (company_id, team_id, name, description, channel_type, created_by)
    VALUES
      (target_company_id, it_team_id, 'Support Technique', 'Demandes de support IT', 'public', NULL),
      (target_company_id, it_team_id, 'Projets IT', 'Projets informatiques', 'public', NULL),
      (target_company_id, it_team_id, 'Incidents', 'Gestion des incidents', 'public', NULL)
    ON CONFLICT DO NOTHING;
  END IF;

END;
$$;

-- Appliquer aux entreprises existantes
DO $$
DECLARE
  company_record RECORD;
BEGIN
  FOR company_record IN SELECT id FROM companies
  LOOP
    -- Vérifier si l'entreprise a déjà des équipes
    IF NOT EXISTS (
      SELECT 1 FROM workplace_teams WHERE company_id = company_record.id LIMIT 1
    ) THEN
      PERFORM add_default_workplace_teams_channels(company_record.id);
    END IF;
  END LOOP;
END $$;

-- Mettre à jour le trigger existant pour inclure équipes et canaux
CREATE OR REPLACE FUNCTION add_defaults_to_new_company()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Ajouter les compétences par défaut
  PERFORM add_default_skills_to_company(NEW.id);

  -- Ajouter les départements par défaut
  PERFORM add_default_departments_to_company(NEW.id);

  -- Ajouter les équipes et canaux Workplace par défaut
  PERFORM add_default_workplace_teams_channels(NEW.id);

  RETURN NEW;
END;
$$;