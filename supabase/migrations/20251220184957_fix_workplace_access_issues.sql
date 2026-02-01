/*
  # Fix Workplace Access Issues

  1. Changes
    - Add function to verify and fix user workplace access
    - Ensure all users have a valid company_id
    - Auto-create workplace teams for companies without teams
    - Fix orphaned users
  
  2. Security
    - Function uses SECURITY DEFINER for elevated permissions
    - Only fixes issues for authenticated users
*/

-- Function to fix user workplace access
CREATE OR REPLACE FUNCTION fix_user_workplace_access()
RETURNS json AS $$
DECLARE
  v_user_id uuid;
  v_company_id uuid;
  v_team_id uuid;
  v_company_name text;
  v_issues_fixed integer := 0;
BEGIN
  -- Get current user ID
  v_user_id := auth.uid();
  
  IF v_user_id IS NULL THEN
    RETURN json_build_object(
      'success', false,
      'error', 'not_authenticated'
    );
  END IF;
  
  -- Get user's company_id
  SELECT company_id INTO v_company_id
  FROM profiles
  WHERE id = v_user_id;
  
  -- If no company_id, return error
  IF v_company_id IS NULL THEN
    RETURN json_build_object(
      'success', false,
      'error', 'no_company_assigned',
      'message', 'Votre profil n''est pas associé à une entreprise. Contactez l''administrateur.'
    );
  END IF;
  
  -- Get company name
  SELECT name INTO v_company_name
  FROM companies
  WHERE id = v_company_id;
  
  -- Check if company has a workplace team
  SELECT id INTO v_team_id
  FROM workplace_teams
  WHERE company_id = v_company_id
  LIMIT 1;
  
  -- If no team exists, create one
  IF v_team_id IS NULL THEN
    INSERT INTO workplace_teams (
      company_id,
      name,
      description,
      type,
      created_by
    ) VALUES (
      v_company_id,
      'Équipe ' || COALESCE(v_company_name, 'Entreprise'),
      'Espace collaboratif de l''entreprise',
      'public',
      v_user_id
    )
    RETURNING id INTO v_team_id;
    
    v_issues_fixed := v_issues_fixed + 1;
    
    -- Add user as admin to the new team
    INSERT INTO workplace_team_members (
      team_id,
      user_id,
      role
    ) VALUES (
      v_team_id,
      v_user_id,
      'admin'
    )
    ON CONFLICT DO NOTHING;
    
    -- Create default channels
    INSERT INTO workplace_channels (team_id, name, description, type, is_private, created_by)
    VALUES 
      (v_team_id, 'general', 'Canal général pour toute l''équipe', 'general', false, v_user_id),
      (v_team_id, 'annonces', 'Annonces importantes de l''entreprise', 'announcements', false, v_user_id)
    ON CONFLICT DO NOTHING;
    
    v_issues_fixed := v_issues_fixed + 1;
  ELSE
    -- Check if user is a member of the team
    IF NOT EXISTS (
      SELECT 1 FROM workplace_team_members
      WHERE team_id = v_team_id AND user_id = v_user_id
    ) THEN
      -- Add user as member
      INSERT INTO workplace_team_members (
        team_id,
        user_id,
        role
      ) VALUES (
        v_team_id,
        v_user_id,
        'member'
      );
      
      v_issues_fixed := v_issues_fixed + 1;
    END IF;
  END IF;
  
  RETURN json_build_object(
    'success', true,
    'company_id', v_company_id,
    'team_id', v_team_id,
    'issues_fixed', v_issues_fixed
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION fix_user_workplace_access() TO authenticated;