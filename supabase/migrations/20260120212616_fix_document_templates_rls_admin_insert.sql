/*
  # Fix Document Templates RLS for Admin Insert

  1. Problem
    - Portal admins cannot insert admin documents because the INSERT policy requires company_id
    - Admin documents (is_admin_document = true) should not require company_id
    - Current policy: company_id IN (SELECT company_id FROM profiles WHERE id = auth.uid())
    - This fails for platform admins who don't have profiles

  2. Solution
    - Update INSERT policy to allow admin documents without company_id check
    - If is_admin_document = true and user is platform admin, allow insert
    - If is_admin_document = false, check company_id as before

  3. Security
    - Only platform admins can create admin documents
    - Regular users can only create documents for their own company
    - Maintains existing security model
*/

-- Drop existing INSERT policy
DROP POLICY IF EXISTS "Users and admins can insert documents" ON document_templates;

-- Create new INSERT policy with admin document support
CREATE POLICY "Users and admins can insert documents"
  ON document_templates FOR INSERT
  TO authenticated
  WITH CHECK (
    -- Platform admins can insert any document (admin or company-specific)
    EXISTS (
      SELECT 1 FROM platform_admins 
      WHERE id = auth.uid()
    )
    OR
    -- Regular users can only insert documents for their company
    (
      is_admin_document = false 
      AND company_id IN (
        SELECT company_id FROM profiles WHERE id = auth.uid()
      )
    )
  );

-- Also update the UPDATE policy to handle admin documents correctly
DROP POLICY IF EXISTS "Users and admins can update documents" ON document_templates;

CREATE POLICY "Users and admins can update documents"
  ON document_templates FOR UPDATE
  TO authenticated
  USING (
    -- Platform admins can update any document
    EXISTS (
      SELECT 1 FROM platform_admins 
      WHERE id = auth.uid()
    )
    OR
    -- Regular users can update their company's documents only
    (
      is_admin_document = false 
      AND company_id IN (
        SELECT company_id FROM profiles WHERE id = auth.uid()
      )
    )
  )
  WITH CHECK (
    -- Platform admins can update any document
    EXISTS (
      SELECT 1 FROM platform_admins 
      WHERE id = auth.uid()
    )
    OR
    -- Regular users can update their company's documents only
    (
      is_admin_document = false 
      AND company_id IN (
        SELECT company_id FROM profiles WHERE id = auth.uid()
      )
    )
  );
