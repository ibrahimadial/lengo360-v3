/*
  # Create alias delete functions

  1. New Functions
    - `delete_company_cascade`: Alias for delete_company_with_archive
    - `admin_delete_user`: Alias for admin_delete_auth_user
    - These functions are called from portal-admin-companies Edge Function

  2. Security
    - Functions are SECURITY DEFINER to access auth schema
    - Ensures email_verifications are deleted when users/companies are deleted
*/

-- Create alias for delete_company_with_archive
CREATE OR REPLACE FUNCTION delete_company_cascade(
  p_company_id uuid,
  p_admin_id text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_result jsonb;
BEGIN
  -- Call the actual function with archive
  SELECT delete_company_with_archive(
    p_company_id,
    NULL,  -- deleted_by (uuid)
    'Deleted by platform admin',  -- deletion_reason
    p_admin_id  -- platform_admin_id
  ) INTO v_result;
  
  -- Check if deletion was successful
  IF v_result->>'success' = 'false' THEN
    RAISE EXCEPTION '%', v_result->>'error';
  END IF;
END;
$$;

-- Create alias for admin_delete_auth_user
CREATE OR REPLACE FUNCTION admin_delete_user(
  p_user_id uuid
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_success boolean;
BEGIN
  -- Delete email verifications first
  DELETE FROM email_verifications WHERE user_id = p_user_id;
  
  -- Call auth.admin.deleteUser equivalent
  DELETE FROM auth.users WHERE id = p_user_id;
END;
$$;

GRANT EXECUTE ON FUNCTION delete_company_cascade(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION admin_delete_user(uuid) TO authenticated;