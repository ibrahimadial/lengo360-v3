/*
  # Correction des triggers de suppression de litiges

  1. Corrections
    - Utiliser profiles.role_id au lieu de employees.role_id
    - Corriger la fonction notify_dispute_deletion_request()
    - Corriger la fonction is_user_superadmin()

  2. Notes
    - Les rôles sont maintenant dans profiles, pas dans employees
    - Simplification de la logique de vérification des rôles
*/

-- Correction de la fonction pour vérifier si un utilisateur est superadmin
CREATE OR REPLACE FUNCTION is_user_superadmin(user_id_param uuid)
RETURNS boolean AS $$
DECLARE
  v_role_name text;
BEGIN
  SELECT r.name INTO v_role_name
  FROM profiles p
  INNER JOIN roles r ON p.role_id = r.id
  WHERE p.id = user_id_param
  LIMIT 1;
  
  RETURN v_role_name = 'Super Admin';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Correction de la fonction de notification lors de la création d'une demande
CREATE OR REPLACE FUNCTION notify_dispute_deletion_request()
RETURNS TRIGGER AS $$
DECLARE
  v_dispute_title text;
  v_notification_count integer := 0;
BEGIN
  -- Récupérer le titre du litige
  SELECT title INTO v_dispute_title FROM disputes WHERE id = NEW.dispute_id;
  
  -- Notifier tous les utilisateurs avec le rôle "Responsable juridique" ou "DG"
  INSERT INTO notifications (user_id, title, message, type, company_id, metadata)
  SELECT 
    p.id,
    'Demande de suppression de litige',
    'Une demande de suppression du litige "' || v_dispute_title || '" nécessite votre validation.',
    'warning',
    NEW.company_id,
    jsonb_build_object('dispute_deletion_request_id', NEW.id, 'dispute_id', NEW.dispute_id)
  FROM profiles p
  INNER JOIN roles r ON p.role_id = r.id
  WHERE p.company_id = NEW.company_id
    AND p.id IS NOT NULL
    AND r.name IN ('Responsable juridique', 'DG', 'Directeur Général')
    AND p.id != NEW.requested_by;
  
  GET DIAGNOSTICS v_notification_count = ROW_COUNT;
  
  -- Si aucune notification n'a été créée, logger l'information
  IF v_notification_count = 0 THEN
    RAISE NOTICE 'Aucun DG ou Responsable juridique trouvé pour la company_id: %', NEW.company_id;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;