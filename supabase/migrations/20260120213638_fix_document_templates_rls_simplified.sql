/*
  # Fix Document Templates RLS - Simplified Policy

  1. Problem
    - Previous policy had ::text cast in wrong place
    - Policy: platform_admins.email = ((SELECT email FROM auth.users)::text)
    - This casts the entire subquery result, not just the email field

  2. Solution
    - Remove the ::text cast entirely - both fields are already text
    - Simplify the policy for better performance
    - Use direct comparison without unnecessary casting

  3. Changes
    - Drop and recreate all policies with correct syntax
    - Remove ::text cast that was causing issues
*/

-- Drop all existing policies
DROP POLICY IF EXISTS "Users and admins can view documents" ON document_templates;
DROP POLICY IF EXISTS "Users and admins can insert documents" ON document_templates;
DROP POLICY IF EXISTS "Users and admins can update documents" ON document_templates;
DROP POLICY IF EXISTS "Users and admins can delete documents" ON document_templates;

-- SELECT: Platform admins see all, users see public + company docs
CREATE POLICY "Users and admins can view documents"
  ON document_templates FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM platform_admins 
      WHERE platform_admins.email = (
        SELECT email FROM auth.users WHERE id = auth.uid()
      )
    )
    OR is_public = true
    OR (
      is_admin_document = false 
      AND company_id IN (SELECT company_id FROM profiles WHERE id = auth.uid())
    )
  );

-- INSERT: Platform admins can insert any, users only company docs
CREATE POLICY "Users and admins can insert documents"
  ON document_templates FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM platform_admins 
      WHERE platform_admins.email = (
        SELECT email FROM auth.users WHERE id = auth.uid()
      )
    )
    OR (
      is_admin_document = false 
      AND company_id IN (SELECT company_id FROM profiles WHERE id = auth.uid())
    )
  );

-- UPDATE: Platform admins can update any, users only company docs
CREATE POLICY "Users and admins can update documents"
  ON document_templates FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM platform_admins 
      WHERE platform_admins.email = (
        SELECT email FROM auth.users WHERE id = auth.uid()
      )
    )
    OR (
      is_admin_document = false 
      AND company_id IN (SELECT company_id FROM profiles WHERE id = auth.uid())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM platform_admins 
      WHERE platform_admins.email = (
        SELECT email FROM auth.users WHERE id = auth.uid()
      )
    )
    OR (
      is_admin_document = false 
      AND company_id IN (SELECT company_id FROM profiles WHERE id = auth.uid())
    )
  );

-- DELETE: Platform admins can delete any, users only company docs
CREATE POLICY "Users and admins can delete documents"
  ON document_templates FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM platform_admins 
      WHERE platform_admins.email = (
        SELECT email FROM auth.users WHERE id = auth.uid()
      )
    )
    OR (
      is_admin_document = false 
      AND company_id IN (SELECT company_id FROM profiles WHERE id = auth.uid())
    )
  );
