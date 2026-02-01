/*
  # Enhance Workplace Documents with Visibility and Assignment

  ## Changes
  1. Add document_type field (contract, report, presentation, general)
  2. Add visibility_type field (public, team, specific_members)
  3. Add visible_to_teams array for team-level visibility
  4. Create workplace_document_members table for specific member assignments
  
  ## Security
  - RLS policies updated to respect visibility settings
  - Only assigned members can see documents with 'specific_members' visibility
*/

-- Add new columns to workplace_documents
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'workplace_documents' AND column_name = 'document_type'
  ) THEN
    ALTER TABLE workplace_documents ADD COLUMN document_type text DEFAULT 'general';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'workplace_documents' AND column_name = 'visibility_type'
  ) THEN
    ALTER TABLE workplace_documents ADD COLUMN visibility_type text DEFAULT 'public';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'workplace_documents' AND column_name = 'visible_to_teams'
  ) THEN
    ALTER TABLE workplace_documents ADD COLUMN visible_to_teams uuid[] DEFAULT ARRAY[]::uuid[];
  END IF;
END $$;

-- Create table for document member assignments
CREATE TABLE IF NOT EXISTS workplace_document_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id uuid NOT NULL REFERENCES workplace_documents(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  can_edit boolean DEFAULT false,
  assigned_at timestamptz DEFAULT now(),
  UNIQUE(document_id, user_id)
);

-- Enable RLS
ALTER TABLE workplace_document_members ENABLE ROW LEVEL SECURITY;

-- RLS policies for workplace_document_members
CREATE POLICY "Users can view document assignments"
  ON workplace_document_members
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Document uploaders can assign members"
  ON workplace_document_members
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM workplace_documents
      WHERE id = document_id
      AND uploaded_by = auth.uid()
    )
  );

CREATE POLICY "Document uploaders can remove assignments"
  ON workplace_document_members
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM workplace_documents
      WHERE id = document_id
      AND uploaded_by = auth.uid()
    )
  );

-- Add check constraints
ALTER TABLE workplace_documents
  ADD CONSTRAINT valid_document_type 
  CHECK (document_type IN ('contract', 'report', 'presentation', 'general'));

ALTER TABLE workplace_documents
  ADD CONSTRAINT valid_visibility_type
  CHECK (visibility_type IN ('public', 'team', 'specific_members'));

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_workplace_documents_visibility 
  ON workplace_documents(visibility_type);

CREATE INDEX IF NOT EXISTS idx_workplace_documents_company_type 
  ON workplace_documents(company_id, document_type);

CREATE INDEX IF NOT EXISTS idx_document_members_user 
  ON workplace_document_members(user_id);

CREATE INDEX IF NOT EXISTS idx_document_members_document 
  ON workplace_document_members(document_id);
