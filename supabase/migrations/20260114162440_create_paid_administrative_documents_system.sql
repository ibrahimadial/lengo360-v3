/*
  # Create Paid Administrative Documents System

  1. Changes to document_templates
    - Add `price` column for paid documents (nullable, only for public admin documents)
    - Add `currency` column (default 'GNF')
    - Add `file_url` column for uploaded documents
    - Add `file_size` column to track file size
    - Add `is_admin_document` to distinguish admin documents from user templates
    - Add `download_count` to track popularity

  2. New Tables
    - `document_purchases`
      - Tracks all purchases of paid documents
      - Links to companies and documents
      - Records payment details
    
    - `document_access`
      - Manages access to purchased documents
      - Tracks download history

  3. Security
    - Enable RLS on new tables
    - Add policies for document access control
    - Portal admins can manage all documents
*/

-- Add new columns to document_templates
ALTER TABLE document_templates 
ADD COLUMN IF NOT EXISTS price numeric(15,2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS currency text DEFAULT 'GNF',
ADD COLUMN IF NOT EXISTS file_url text,
ADD COLUMN IF NOT EXISTS file_size bigint,
ADD COLUMN IF NOT EXISTS is_admin_document boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS download_count integer DEFAULT 0;

-- Create document_purchases table
CREATE TABLE IF NOT EXISTS document_purchases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id uuid NOT NULL REFERENCES document_templates(id) ON DELETE CASCADE,
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  purchased_by uuid NOT NULL REFERENCES auth.users(id),
  amount numeric(15,2) NOT NULL,
  currency text NOT NULL,
  payment_method text,
  payment_reference text,
  payment_status text DEFAULT 'pending' CHECK (payment_status IN ('pending', 'completed', 'failed', 'refunded')),
  purchased_at timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE document_purchases ENABLE ROW LEVEL SECURITY;

-- Create document_access table
CREATE TABLE IF NOT EXISTS document_access (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id uuid NOT NULL REFERENCES document_templates(id) ON DELETE CASCADE,
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  granted_by uuid REFERENCES auth.users(id),
  access_type text DEFAULT 'purchased' CHECK (access_type IN ('purchased', 'free', 'trial', 'admin_granted')),
  download_count integer DEFAULT 0,
  last_downloaded_at timestamptz,
  granted_at timestamptz DEFAULT now(),
  expires_at timestamptz,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE document_access ENABLE ROW LEVEL SECURITY;

-- RLS Policies for document_purchases
CREATE POLICY "Company members can view own purchases"
  ON document_purchases FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can create purchases"
  ON document_purchases FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

-- RLS Policies for document_access
CREATE POLICY "Company members can view own access"
  ON document_access FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can be granted access"
  ON document_access FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Track document downloads"
  ON document_access FOR UPDATE
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

-- Update document_templates policies for admin documents
CREATE POLICY "Portal admins can manage all admin documents"
  ON document_templates FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM platform_admins 
      WHERE id = auth.uid()
    )
  );

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_document_purchases_company ON document_purchases(company_id);
CREATE INDEX IF NOT EXISTS idx_document_purchases_document ON document_purchases(document_id);
CREATE INDEX IF NOT EXISTS idx_document_purchases_status ON document_purchases(payment_status);
CREATE INDEX IF NOT EXISTS idx_document_access_company ON document_access(company_id);
CREATE INDEX IF NOT EXISTS idx_document_access_document ON document_access(document_id);
CREATE INDEX IF NOT EXISTS idx_document_templates_admin ON document_templates(is_admin_document);
CREATE INDEX IF NOT EXISTS idx_document_templates_price ON document_templates(price);

-- Function to check if a company has access to a document
CREATE OR REPLACE FUNCTION has_document_access(p_document_id uuid, p_company_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Check if document is free (price = 0 or null)
  IF EXISTS (
    SELECT 1 FROM document_templates 
    WHERE id = p_document_id 
    AND (price = 0 OR price IS NULL)
  ) THEN
    RETURN true;
  END IF;

  -- Check if company has purchased and payment is completed
  IF EXISTS (
    SELECT 1 FROM document_purchases
    WHERE document_id = p_document_id
    AND company_id = p_company_id
    AND payment_status = 'completed'
  ) THEN
    RETURN true;
  END IF;

  -- Check if company has been granted access
  IF EXISTS (
    SELECT 1 FROM document_access
    WHERE document_id = p_document_id
    AND company_id = p_company_id
    AND (expires_at IS NULL OR expires_at > now())
  ) THEN
    RETURN true;
  END IF;

  RETURN false;
END;
$$;

-- Function to grant access after successful payment
CREATE OR REPLACE FUNCTION grant_document_access_after_payment()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Only grant access if payment is completed
  IF NEW.payment_status = 'completed' AND OLD.payment_status != 'completed' THEN
    INSERT INTO document_access (
      document_id,
      company_id,
      granted_by,
      access_type
    ) VALUES (
      NEW.document_id,
      NEW.company_id,
      NEW.purchased_by,
      'purchased'
    )
    ON CONFLICT DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$;

-- Create trigger for automatic access granting
DROP TRIGGER IF EXISTS trigger_grant_document_access ON document_purchases;
CREATE TRIGGER trigger_grant_document_access
  AFTER UPDATE ON document_purchases
  FOR EACH ROW
  EXECUTE FUNCTION grant_document_access_after_payment();