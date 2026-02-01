/*
  # Fix Platform Admin Policies for Subscription Plans
  
  1. Changes
    - Add policy for platform admins to view all subscription plans (active and inactive)
    - Add policy for platform admins to insert new subscription plans
    - Add policy for platform admins to update subscription plans
    - Add policy for platform admins to delete subscription plans
  
  2. Security
    - Only platform administrators can manage subscription plans
    - Regular authenticated users can only view active plans (existing policy)
*/

-- Drop existing restrictive policies if needed
DROP POLICY IF EXISTS "Platform admins can view all subscription plans" ON subscription_plans;
DROP POLICY IF EXISTS "Platform admins can insert subscription plans" ON subscription_plans;
DROP POLICY IF EXISTS "Platform admins can update subscription plans" ON subscription_plans;
DROP POLICY IF EXISTS "Platform admins can delete subscription plans" ON subscription_plans;

-- Platform admins can view all subscription plans (active and inactive)
CREATE POLICY "Platform admins can view all subscription plans"
  ON subscription_plans FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE platform_admins.user_id = auth.uid()
      AND platform_admins.is_active = true
    )
  );

-- Platform admins can insert subscription plans
CREATE POLICY "Platform admins can insert subscription plans"
  ON subscription_plans FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE platform_admins.user_id = auth.uid()
      AND platform_admins.is_active = true
    )
  );

-- Platform admins can update subscription plans
CREATE POLICY "Platform admins can update subscription plans"
  ON subscription_plans FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE platform_admins.user_id = auth.uid()
      AND platform_admins.is_active = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE platform_admins.user_id = auth.uid()
      AND platform_admins.is_active = true
    )
  );

-- Platform admins can delete subscription plans
CREATE POLICY "Platform admins can delete subscription plans"
  ON subscription_plans FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE platform_admins.user_id = auth.uid()
      AND platform_admins.is_active = true
    )
  );