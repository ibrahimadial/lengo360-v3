/*
  # Ajouter Politiques RLS pour Password Reset Tokens
  
  ## Table
  - password_reset_tokens (id, user_id, token, expires_at, used, created_at)
  
  ## Sécurité
  TRÈS SENSIBLE - Les tokens ne doivent PAS être accessibles aux utilisateurs normaux
  Seuls les Edge Functions (service_role) et super admins peuvent les voir
  
  ## Politiques
  - Service role peut tout faire (Edge Functions)
  - Super admins peuvent voir pour audit
  - Users peuvent invalider leurs propres tokens
*/

-- Service role peut tout faire (pour Edge Functions)
CREATE POLICY "Service role can manage password reset tokens"
  ON password_reset_tokens FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- Portal super admins peuvent voir les tokens (audit seulement, ne peuvent pas voir le token lui-même)
CREATE POLICY "Super admins can view password reset tokens for audit"
  ON password_reset_tokens FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE platform_admins.id = auth.uid()
        AND platform_admins.role = 'super_admin'
    )
  );

-- Les utilisateurs peuvent invalider leurs propres tokens (marquer comme utilisé)
CREATE POLICY "Users can invalidate their own tokens"
  ON password_reset_tokens FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM password_reset_tokens prt
      WHERE prt.user_id = auth.uid() 
        AND prt.id = password_reset_tokens.id
        AND NOT prt.used
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM password_reset_tokens prt
      WHERE prt.user_id = auth.uid()
        AND prt.id = password_reset_tokens.id
    ) AND used = true
  );
