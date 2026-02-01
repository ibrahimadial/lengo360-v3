/*
  # Système de suppression de litiges avec double validation

  1. Nouvelle Table
    - `dispute_deletion_requests`
      - `id` (uuid, primary key)
      - `dispute_id` (uuid, référence vers disputes)
      - `company_id` (uuid, référence vers companies)
      - `requested_by` (uuid, référence vers profiles)
      - `legal_manager_approved` (boolean, validation du responsable juridique)
      - `legal_manager_approved_by` (uuid, référence vers profiles)
      - `legal_manager_approved_at` (timestamptz)
      - `dg_approved` (boolean, validation du DG)
      - `dg_approved_by` (uuid, référence vers profiles)
      - `dg_approved_at` (timestamptz)
      - `status` (text: pending, approved, rejected)
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  2. Sécurité
    - Enable RLS on `dispute_deletion_requests` table
    - Add policies for company members to view and manage deletion requests
*/

-- Create dispute_deletion_requests table
CREATE TABLE IF NOT EXISTS dispute_deletion_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  dispute_id uuid NOT NULL REFERENCES disputes(id) ON DELETE CASCADE,
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  requested_by uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  legal_manager_approved boolean DEFAULT false,
  legal_manager_approved_by uuid REFERENCES profiles(id),
  legal_manager_approved_at timestamptz,
  dg_approved boolean DEFAULT false,
  dg_approved_by uuid REFERENCES profiles(id),
  dg_approved_at timestamptz,
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE dispute_deletion_requests ENABLE ROW LEVEL SECURITY;

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_dispute_deletion_requests_dispute ON dispute_deletion_requests(dispute_id);
CREATE INDEX IF NOT EXISTS idx_dispute_deletion_requests_company ON dispute_deletion_requests(company_id);
CREATE INDEX IF NOT EXISTS idx_dispute_deletion_requests_status ON dispute_deletion_requests(status);

-- Policies for dispute_deletion_requests
CREATE POLICY "Users can view deletion requests from their company"
  ON dispute_deletion_requests FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can create deletion requests"
  ON dispute_deletion_requests FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
    AND requested_by = auth.uid()
  );

CREATE POLICY "Users can update deletion requests from their company"
  ON dispute_deletion_requests FOR UPDATE
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

-- Function to auto-delete dispute when both approvals are received
CREATE OR REPLACE FUNCTION check_dispute_deletion_approval()
RETURNS TRIGGER AS $$
BEGIN
  -- Si les deux validations sont faites, marquer comme approuvé
  IF NEW.legal_manager_approved = true AND NEW.dg_approved = true THEN
    NEW.status = 'approved';
    
    -- Supprimer le litige
    DELETE FROM disputes WHERE id = NEW.dispute_id;
    
    -- Notifier les responsables
    INSERT INTO notifications (user_id, title, message, type, company_id)
    SELECT 
      NEW.legal_manager_approved_by,
      'Litige supprimé',
      'Le litige a été supprimé suite à votre validation.',
      'dispute_deleted',
      NEW.company_id
    WHERE NEW.legal_manager_approved_by IS NOT NULL;
    
    INSERT INTO notifications (user_id, title, message, type, company_id)
    SELECT 
      NEW.dg_approved_by,
      'Litige supprimé',
      'Le litige a été supprimé suite à votre validation.',
      'dispute_deleted',
      NEW.company_id
    WHERE NEW.dg_approved_by IS NOT NULL;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger for auto-deletion
CREATE TRIGGER check_deletion_approval_trigger
  BEFORE UPDATE ON dispute_deletion_requests
  FOR EACH ROW
  EXECUTE FUNCTION check_dispute_deletion_approval();

-- Function to notify when deletion request is created
CREATE OR REPLACE FUNCTION notify_dispute_deletion_request()
RETURNS TRIGGER AS $$
DECLARE
  v_dispute_title text;
  v_role_id uuid;
BEGIN
  -- Récupérer le titre du litige
  SELECT title INTO v_dispute_title FROM disputes WHERE id = NEW.dispute_id;
  
  -- Notifier tous les utilisateurs avec le rôle "Responsable juridique" ou "DG"
  INSERT INTO notifications (user_id, title, message, type, company_id, metadata)
  SELECT 
    e.user_id,
    'Demande de suppression de litige',
    'Une demande de suppression du litige "' || v_dispute_title || '" nécessite votre validation.',
    'dispute_deletion_request',
    NEW.company_id,
    jsonb_build_object('dispute_deletion_request_id', NEW.id, 'dispute_id', NEW.dispute_id)
  FROM employees e
  INNER JOIN roles r ON e.role_id = r.id
  WHERE e.company_id = NEW.company_id
    AND e.user_id IS NOT NULL
    AND r.name IN ('Responsable juridique', 'DG', 'Directeur Général')
    AND e.user_id != NEW.requested_by;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger for notification on deletion request
CREATE TRIGGER notify_deletion_request_trigger
  AFTER INSERT ON dispute_deletion_requests
  FOR EACH ROW
  EXECUTE FUNCTION notify_dispute_deletion_request();