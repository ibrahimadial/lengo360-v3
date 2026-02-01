/*
  # Fix Workplace RLS with proper bypass

  ## Problem
  SECURITY DEFINER functions still trigger RLS, causing infinite recursion
  
  ## Solution
  Use SET LOCAL to bypass RLS within the security definer functions
  This allows the functions to query the tables without triggering policies
*/

-- Recreate helper functions with RLS bypass
CREATE OR REPLACE FUNCTION is_team_member(p_team_id uuid, p_user_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
DECLARE
  result boolean;
BEGIN
  -- Bypass RLS for this function
  SET LOCAL row_security = off;
  
  SELECT EXISTS (
    SELECT 1 
    FROM workplace_team_members 
    WHERE team_id = p_team_id 
    AND user_id = p_user_id
  ) INTO result;
  
  RETURN result;
END;
$$;

CREATE OR REPLACE FUNCTION is_team_admin(p_team_id uuid, p_user_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
DECLARE
  result boolean;
BEGIN
  -- Bypass RLS for this function
  SET LOCAL row_security = off;
  
  SELECT EXISTS (
    SELECT 1 
    FROM workplace_team_members 
    WHERE team_id = p_team_id 
    AND user_id = p_user_id
    AND role = 'admin'
  ) INTO result;
  
  RETURN result;
END;
$$;

CREATE OR REPLACE FUNCTION is_team_admin_or_moderator(p_team_id uuid, p_user_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
DECLARE
  result boolean;
BEGIN
  -- Bypass RLS for this function
  SET LOCAL row_security = off;
  
  SELECT EXISTS (
    SELECT 1 
    FROM workplace_team_members 
    WHERE team_id = p_team_id 
    AND user_id = p_user_id
    AND role IN ('admin', 'moderator')
  ) INTO result;
  
  RETURN result;
END;
$$;

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION is_team_member(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION is_team_admin(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION is_team_admin_or_moderator(uuid, uuid) TO authenticated;
