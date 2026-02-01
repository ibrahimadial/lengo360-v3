/*
  # Assignation des posts aux départements

  1. Migration
    - Assigne les posts existants aux départements via leurs canaux
    - Met à jour department_id pour tous les posts

  2. Logique
    - Pour chaque post, récupérer le department_id du canal
    - Assigner ce department_id au post
*/

-- Mettre à jour les posts existants avec le department_id du canal
UPDATE workplace_posts wp
SET department_id = wc.department_id
FROM workplace_channels wc
WHERE wp.channel_id = wc.id
  AND wp.department_id IS NULL
  AND wc.department_id IS NOT NULL;

-- Créer un trigger pour assigner automatiquement le department_id aux nouveaux posts
CREATE OR REPLACE FUNCTION assign_post_department()
RETURNS TRIGGER
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
DECLARE
  channel_dept_id uuid;
BEGIN
  -- Récupérer le department_id du canal
  SELECT department_id INTO channel_dept_id
  FROM workplace_channels
  WHERE id = NEW.channel_id;

  -- Assigner le department_id au post
  NEW.department_id := channel_dept_id;

  RETURN NEW;
END;
$$;

-- Supprimer le trigger s'il existe déjà
DROP TRIGGER IF EXISTS trigger_assign_post_department ON workplace_posts;

-- Créer le trigger
CREATE TRIGGER trigger_assign_post_department
  BEFORE INSERT ON workplace_posts
  FOR EACH ROW
  EXECUTE FUNCTION assign_post_department();
