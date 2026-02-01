/*
  # Fix Companies RLS for Network Directory

  1. Changes
    - Drop the existing restrictive SELECT policy
    - Create a new SELECT policy that allows:
      - Users to view their own company
      - Users with active network packs to view all companies
      - Service role access

  2. Security
    - Maintains security by requiring authentication
    - Network pack validation ensures only paying/subscribed users see directory
*/

-- Drop the existing restrictive policy
DROP POLICY IF EXISTS "Users can view companies" ON companies;

-- Create new policy that allows network pack holders to see all companies
CREATE POLICY "Users can view companies in directory"
  ON companies
  FOR SELECT
  TO authenticated
  USING (
    -- Users can always view their own company
    id IN (
      SELECT company_id 
      FROM profiles 
      WHERE id = auth.uid() AND company_id IS NOT NULL
    )
    OR
    -- Users with active network packs can view all companies
    EXISTS (
      SELECT 1 
      FROM profiles p
      INNER JOIN company_network_packs cnp ON cnp.company_id = p.company_id
      WHERE p.id = auth.uid()
        AND cnp.status IN ('active', 'cancelled')
        AND cnp.expires_at >= NOW()
    )
    OR
    -- Service role can view all
    (auth.jwt() ->> 'role')::text = 'service_role'
  );
