/*
  # Create function to delete company and all associated data

  This function safely deletes a company and all its related data in the correct order:
  1. Delete company subscriptions
  2. Delete storage usage records
  3. Delete workplace data (posts, channels, teams)
  4. Delete profiles (which are linked to auth users)
  5. Delete the company itself
  
  Note: Auth users must be deleted separately via the auth.admin API
*/

CREATE OR REPLACE FUNCTION delete_company_cascade(p_company_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_user_ids uuid[];
  v_result jsonb;
BEGIN
  -- Get all user IDs for this company
  SELECT ARRAY_AGG(id) INTO v_user_ids
  FROM profiles
  WHERE company_id = p_company_id;

  -- Delete company subscriptions
  DELETE FROM company_subscriptions WHERE company_id = p_company_id;
  
  -- Delete storage usage
  DELETE FROM storage_usage WHERE company_id = p_company_id;
  
  -- Delete workplace posts
  DELETE FROM workplace_posts WHERE company_id = p_company_id;
  
  -- Delete workplace channels
  DELETE FROM workplace_channels WHERE company_id = p_company_id;
  
  -- Delete workplace teams
  DELETE FROM workplace_teams WHERE company_id = p_company_id;
  
  -- Delete profiles
  DELETE FROM profiles WHERE company_id = p_company_id;
  
  -- Delete the company
  DELETE FROM companies WHERE id = p_company_id;
  
  -- Return user IDs that need to be deleted from auth
  v_result := jsonb_build_object(
    'success', true,
    'user_ids', to_jsonb(COALESCE(v_user_ids, ARRAY[]::uuid[]))
  );
  
  RETURN v_result;
EXCEPTION
  WHEN OTHERS THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', SQLERRM
    );
END;
$$;
