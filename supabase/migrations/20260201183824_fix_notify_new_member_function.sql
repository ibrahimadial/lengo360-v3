/*
  # Correction de la fonction notify_new_member
  
  1. Modifications
    - Remplacer p.full_name par p.first_name || ' ' || p.last_name
    - La table profiles n'a pas de colonne full_name
  
  2. Impact
    - Correction de l'erreur 400 lors de l'assignation aux départements
*/

CREATE OR REPLACE FUNCTION public.notify_new_member()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
DECLARE
  v_member_name text;
  v_department_name text;
BEGIN
  -- Récupérer le nom du nouveau membre
  SELECT COALESCE(
    e.first_name || ' ' || e.last_name, 
    p.first_name || ' ' || p.last_name, 
    'Un nouveau membre'
  )
  INTO v_member_name
  FROM employees e
  LEFT JOIN profiles p ON e.user_id = p.id
  WHERE e.user_id = NEW.user_id;

  -- Récupérer le nom du département
  SELECT name INTO v_department_name
  FROM workplace_departments
  WHERE id = NEW.department_id;

  -- Créer les notifications pour tous les membres du département (sauf le nouveau membre)
  PERFORM notify_department_members(
    NEW.department_id,
    (SELECT company_id FROM workplace_departments WHERE id = NEW.department_id),
    'new_member',
    'Nouveau membre',
    v_member_name || ' a rejoint le département ' || COALESCE(v_department_name, ''),
    NEW.id,
    NEW.user_id,
    v_member_name,
    NULL,
    NEW.user_id
  );

  RETURN NEW;
END;
$function$;
