/*
  # Amélioration du système de suppression de litiges

  1. Modifications
    - Si l'utilisateur est superadmin → suppression directe sans approbation
    - Sinon → double validation avec notifications push pour DG et Responsable juridique
    - Ajout de notifications lors des demandes et approbations

  2. Fonctions
    - Mise à jour de check_dispute_deletion_approval() pour gérer les notifications
    - Mise à jour de notify_dispute_deletion_request() pour notifier DG et Responsable juridique
    - Ajout de fonction pour vérifier si un utilisateur est superadmin
*/

-- Fonction pour vérifier si un utilisateur est superadmin
CREATE OR REPLACE FUNCTION is_user_superadmin(user_id_param uuid)
RETURNS boolean AS $$
DECLARE
  v_role_name text;
BEGIN
  SELECT r.name INTO v_role_name
  FROM employees e
  INNER JOIN roles r ON e.role_id = r.id
  WHERE e.user_id = user_id_param
  LIMIT 1;
  
  RETURN v_role_name = 'Super Admin';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Fonction pour supprimer directement un litige (pour superadmin)
CREATE OR REPLACE FUNCTION delete_dispute_as_superadmin(dispute_id_param uuid)
RETURNS jsonb AS $$
DECLARE
  v_company_id uuid;
  v_result jsonb;
BEGIN
  -- Vérifier si l'utilisateur est superadmin
  IF NOT is_user_superadmin(auth.uid()) THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Seuls les super admins peuvent supprimer directement un litige'
    );
  END IF;
  
  -- Récupérer le company_id
  SELECT company_id INTO v_company_id FROM disputes WHERE id = dispute_id_param;
  
  IF v_company_id IS NULL THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Litige non trouvé'
    );
  END IF;
  
  -- Supprimer le litige
  DELETE FROM disputes WHERE id = dispute_id_param;
  
  RETURN jsonb_build_object(
    'success', true,
    'message', 'Litige supprimé avec succès'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Mise à jour de la fonction de vérification d'approbation avec notifications
CREATE OR REPLACE FUNCTION check_dispute_deletion_approval()
RETURNS TRIGGER AS $$
DECLARE
  v_dispute_title text;
BEGIN
  -- Si les deux validations sont faites, marquer comme approuvé
  IF NEW.legal_manager_approved = true AND NEW.dg_approved = true THEN
    NEW.status = 'approved';
    
    -- Récupérer le titre du litige
    SELECT title INTO v_dispute_title FROM disputes WHERE id = NEW.dispute_id;
    
    -- Supprimer le litige
    DELETE FROM disputes WHERE id = NEW.dispute_id;
    
    -- Notifier le responsable juridique
    IF NEW.legal_manager_approved_by IS NOT NULL THEN
      INSERT INTO notifications (user_id, title, message, type, company_id, metadata)
      VALUES (
        NEW.legal_manager_approved_by,
        'Litige supprimé',
        'Le litige "' || v_dispute_title || '" a été supprimé suite aux validations.',
        'success',
        NEW.company_id,
        jsonb_build_object('dispute_deletion_request_id', NEW.id, 'dispute_id', NEW.dispute_id)
      );
    END IF;
    
    -- Notifier le DG
    IF NEW.dg_approved_by IS NOT NULL AND NEW.dg_approved_by != NEW.legal_manager_approved_by THEN
      INSERT INTO notifications (user_id, title, message, type, company_id, metadata)
      VALUES (
        NEW.dg_approved_by,
        'Litige supprimé',
        'Le litige "' || v_dispute_title || '" a été supprimé suite aux validations.',
        'success',
        NEW.company_id,
        jsonb_build_object('dispute_deletion_request_id', NEW.id, 'dispute_id', NEW.dispute_id)
      );
    END IF;
    
    -- Notifier le demandeur
    IF NEW.requested_by IS NOT NULL THEN
      INSERT INTO notifications (user_id, title, message, type, company_id, metadata)
      VALUES (
        NEW.requested_by,
        'Litige supprimé',
        'Votre demande de suppression du litige "' || v_dispute_title || '" a été approuvée.',
        'success',
        NEW.company_id,
        jsonb_build_object('dispute_deletion_request_id', NEW.id, 'dispute_id', NEW.dispute_id)
      );
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Mise à jour de la fonction de notification lors de la création d'une demande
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
    e.user_id,
    'Demande de suppression de litige',
    'Une demande de suppression du litige "' || v_dispute_title || '" nécessite votre validation.',
    'warning',
    NEW.company_id,
    jsonb_build_object('dispute_deletion_request_id', NEW.id, 'dispute_id', NEW.dispute_id)
  FROM employees e
  INNER JOIN roles r ON e.role_id = r.id
  WHERE e.company_id = NEW.company_id
    AND e.user_id IS NOT NULL
    AND r.name IN ('Responsable juridique', 'DG', 'Directeur Général')
    AND e.user_id != NEW.requested_by;
  
  GET DIAGNOSTICS v_notification_count = ROW_COUNT;
  
  -- Si aucune notification n'a été créée, logger l'information
  IF v_notification_count = 0 THEN
    RAISE NOTICE 'Aucun DG ou Responsable juridique trouvé pour la company_id: %', NEW.company_id;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;