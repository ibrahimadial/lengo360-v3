/*
  # Fix dispute deletion request notifications

  1. Corrections
    - Remove notifications table references from dispute deletion triggers
    - Keep the deletion logic but remove notification inserts
  
  2. Changes
    - Update check_dispute_deletion_approval() function
    - Update notify_dispute_deletion_request() function
*/

-- Fix the auto-delete function to remove notification inserts
CREATE OR REPLACE FUNCTION check_dispute_deletion_approval()
RETURNS TRIGGER AS $$
BEGIN
  -- Si les deux validations sont faites, marquer comme approuvé
  IF NEW.legal_manager_approved = true AND NEW.dg_approved = true THEN
    NEW.status = 'approved';
    
    -- Supprimer le litige
    DELETE FROM disputes WHERE id = NEW.dispute_id;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Fix the notification function to remove notification inserts
CREATE OR REPLACE FUNCTION notify_dispute_deletion_request()
RETURNS TRIGGER AS $$
DECLARE
  v_dispute_title text;
BEGIN
  -- Récupérer le titre du litige (pour logs futurs si besoin)
  SELECT title INTO v_dispute_title FROM disputes WHERE id = NEW.dispute_id;
  
  -- Note: Les notifications seront implémentées dans une future version
  -- Pour l'instant, le système fonctionne sans notifications
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;