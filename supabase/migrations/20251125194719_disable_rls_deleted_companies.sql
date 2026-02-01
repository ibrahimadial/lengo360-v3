/*
  # Disable RLS for deleted_companies table

  1. Changes
    - Disable RLS on deleted_companies table
    - Platform admin functions use SECURITY DEFINER so RLS not needed
*/

ALTER TABLE deleted_companies DISABLE ROW LEVEL SECURITY;

-- Drop existing policies since RLS is disabled
DROP POLICY IF EXISTS "Platform admins can view deleted companies" ON deleted_companies;
DROP POLICY IF EXISTS "Platform admins can insert deleted companies" ON deleted_companies;
DROP POLICY IF EXISTS "Platform admins can update deleted companies" ON deleted_companies;
