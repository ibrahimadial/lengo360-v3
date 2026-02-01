/*
  # Fix Document Templates RLS - Use Existing Function

  1. Problem
    - is_platform_admin() function already exists and is used by many policies
    - Current policies for document_templates are not working correctly

  2. Solution
    - Keep existing is_platform_admin() function
    - Only recreate the policies for document_templates
    - Ensure policies use the function correctly

  3. Changes
    - Drop and recreate all document_templates policies
    - Use existing is_platform_admin() function
*/

-- Drop existing document_templates policies only
DROP POLICY IF EXISTS "Users and admins can view documents" ON document_templates;
DROP POLICY IF EXISTS "Users and admins can insert documents" ON document_templates;
DROP POLICY IF EXISTS "Users and admins can update documents" ON document_templates;
DROP POLICY IF EXISTS "Users and admins can delete documents" ON document_templates;
DROP POLICY IF EXISTS "Platform admins and users can view documents" ON document_templates;
DROP POLICY IF EXISTS "Platform admins and users can insert documents" ON document_templates;
DROP POLICY IF EXISTS "Platform admins and users can update documents" ON document_templates;
DROP POLICY IF EXISTS "Platform admins and users can delete documents" ON document_templates;
DROP POLICY IF EXISTS "Service role full access" ON document_templates;

-- Ensure RLS is enabled
ALTER TABLE document_templates ENABLE ROW LEVEL SECURITY;

-- Service role bypass (for backend operations)
CREATE POLICY "Service role full access"
  ON document_templates
  TO service_role
  USING (true)
  WITH CHECK (true);

-- SELECT: Platform admins see all, users see public + company docs
CREATE POLICY "Platform admins and users can view documents"
  ON document_templates FOR SELECT
  TO authenticated
  USING (
    is_platform_admin()
    OR is_public = true
    OR (
      is_admin_document = false 
      AND company_id IN (SELECT company_id FROM profiles WHERE id = auth.uid())
    )
  );

-- INSERT: Platform admins can insert any, users only company docs
CREATE POLICY "Platform admins and users can insert documents"
  ON document_templates FOR INSERT
  TO authenticated
  WITH CHECK (
    is_platform_admin()
    OR (
      is_admin_document = false 
      AND company_id IN (SELECT company_id FROM profiles WHERE id = auth.uid())
    )
  );

-- UPDATE: Platform admins can update any, users only company docs
CREATE POLICY "Platform admins and users can update documents"
  ON document_templates FOR UPDATE
  TO authenticated
  USING (
    is_platform_admin()
    OR (
      is_admin_document = false 
      AND company_id IN (SELECT company_id FROM profiles WHERE id = auth.uid())
    )
  )
  WITH CHECK (
    is_platform_admin()
    OR (
      is_admin_document = false 
      AND company_id IN (SELECT company_id FROM profiles WHERE id = auth.uid())
    )
  );

-- DELETE: Platform admins can delete any, users only company docs
CREATE POLICY "Platform admins and users can delete documents"
  ON document_templates FOR DELETE
  TO authenticated
  USING (
    is_platform_admin()
    OR (
      is_admin_document = false 
      AND company_id IN (SELECT company_id FROM profiles WHERE id = auth.uid())
    )
  );
