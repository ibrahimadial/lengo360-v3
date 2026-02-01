/*
  # Correction de l'architecture des canaux Workspace

  1. Architecture corrigée
    - 4 canaux par company (partagés entre tous les départements)
    - Les posts sont filtrés par department_id
    - Les documents sont filtrés par department_id
    
  2. Modifications
    - Supprimer les triggers qui créaient des canaux par département
    - Garder uniquement le trigger qui crée 4 canaux par team
    - Les canaux n'ont plus de department_id (NULL = partagé)
*/

-- Supprimer les triggers incorrects
DROP TRIGGER IF EXISTS trigger_create_default_channels_for_department ON workplace_departments;
DROP FUNCTION IF EXISTS create_default_workplace_channels_for_department();

-- Supprimer le trigger qui assignait department_id aux posts (on le garde car c'est correct)
-- Le trigger assign_post_department() est correct et doit être gardé

-- Nettoyer les canaux en trop (garder seulement 4 par company)
DO $$
DECLARE
  company_rec RECORD;
  channel_count INTEGER;
BEGIN
  FOR company_rec IN 
    SELECT c.id as company_id
    FROM companies c
  LOOP
    -- Compter les canaux de cette company
    SELECT COUNT(*) INTO channel_count
    FROM workplace_channels
    WHERE company_id = company_rec.company_id;
    
    -- Si plus de 4 canaux, nettoyer
    IF channel_count > 4 THEN
      -- Garder seulement les 4 premiers canaux créés
      DELETE FROM workplace_channels
      WHERE company_id = company_rec.company_id
        AND id NOT IN (
          SELECT id FROM workplace_channels
          WHERE company_id = company_rec.company_id
          ORDER BY created_at ASC
          LIMIT 4
        );
    END IF;
    
    -- S'assurer que department_id est NULL pour les canaux restants
    UPDATE workplace_channels
    SET department_id = NULL
    WHERE company_id = company_rec.company_id;
  END LOOP;
END $$;

-- Vérifier que chaque company a exactement 4 canaux
DO $$
DECLARE
  company_rec RECORD;
  channel_count INTEGER;
BEGIN
  FOR company_rec IN 
    SELECT c.id as company_id, wt.id as team_id, wt.created_by
    FROM companies c
    INNER JOIN workplace_teams wt ON wt.company_id = c.id
  LOOP
    -- Compter les canaux
    SELECT COUNT(*) INTO channel_count
    FROM workplace_channels
    WHERE company_id = company_rec.company_id;
    
    -- Si moins de 4 canaux, créer ceux qui manquent
    IF channel_count < 4 THEN
      -- Supprimer tous les canaux et recréer les 4 de base
      DELETE FROM workplace_channels WHERE company_id = company_rec.company_id;
      
      -- Annonces
      INSERT INTO workplace_channels (company_id, team_id, name, description, channel_type, created_by)
      VALUES (company_rec.company_id, company_rec.team_id, 'annonces', 'Annonces importantes', 'public', company_rec.created_by);
      
      -- Général
      INSERT INTO workplace_channels (company_id, team_id, name, description, channel_type, created_by)
      VALUES (company_rec.company_id, company_rec.team_id, 'général', 'Discussions générales', 'public', company_rec.created_by);
      
      -- Random
      INSERT INTO workplace_channels (company_id, team_id, name, description, channel_type, created_by)
      VALUES (company_rec.company_id, company_rec.team_id, 'random', 'Discussions informelles', 'public', company_rec.created_by);
      
      -- Aide & Support
      INSERT INTO workplace_channels (company_id, team_id, name, description, channel_type, created_by)
      VALUES (company_rec.company_id, company_rec.team_id, 'aide-support', 'Questions et support', 'public', company_rec.created_by);
    END IF;
  END LOOP;
END $$;
