/*
  # Ajouter Politiques RLS pour Subscription History (Corrigé)
  
  ## Table
  - subscription_history (id, subscription_id, action, old_status, new_status, old_plan_id, new_plan_id, price, notes, created_by, created_at)
  
  ## Structure Relationnelle
  - profiles.company_id -> companies.id
  - company_subscriptions.company_id -> companies.id
  - subscription_history.subscription_id -> company_subscriptions.id
  
  ## Politiques
  - Portal admins peuvent tout voir et modifier
  - Companies peuvent voir leur propre historique via profiles.company_id
  - Service role peut créer des entrées
*/

-- Supprimer les politiques existantes si elles existent
DO $$ 
BEGIN
  DROP POLICY IF EXISTS "Portal admins can view all subscription history" ON subscription_history;
  DROP POLICY IF EXISTS "Service role can create subscription history" ON subscription_history;
  DROP POLICY IF EXISTS "Companies can view their own subscription history" ON subscription_history;
  DROP POLICY IF EXISTS "Portal admins can update subscription history" ON subscription_history;
  DROP POLICY IF EXISTS "Super admins can delete subscription history" ON subscription_history;
END $$;

-- Portal admins peuvent voir tout l'historique
CREATE POLICY "Portal admins can view all subscription history"
  ON subscription_history FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE platform_admins.id = auth.uid()
    )
  );

-- Service role peut créer des entrées d'historique
CREATE POLICY "Service role can create subscription history"
  ON subscription_history FOR INSERT
  TO service_role
  WITH CHECK (true);

-- Les entreprises peuvent voir leur propre historique via profiles.company_id
CREATE POLICY "Companies can view their own subscription history"
  ON subscription_history FOR SELECT
  TO authenticated
  USING (
    subscription_id IN (
      SELECT cs.id FROM company_subscriptions cs
      INNER JOIN profiles p ON p.company_id = cs.company_id
      WHERE p.id = auth.uid()
    )
  );

-- Portal admins peuvent mettre à jour l'historique
CREATE POLICY "Portal admins can update subscription history"
  ON subscription_history FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE platform_admins.id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE platform_admins.id = auth.uid()
    )
  );

-- Seuls les super admins peuvent supprimer l'historique
CREATE POLICY "Super admins can delete subscription history"
  ON subscription_history FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE platform_admins.id = auth.uid()
        AND platform_admins.role = 'super_admin'
    )
  );
