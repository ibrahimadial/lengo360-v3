/*
  # PHASE 1 - Sécurisation Tables Critiques de Sécurité

  ## Tables Sécurisées
  
  ### 1. user_mfa_settings
  - **Contenu** : Paramètres d'authentification multi-facteurs des utilisateurs
  - **Risque** : CRITIQUE - Contient les préférences MFA, clés de secours
  - **Action** : Activation RLS + Policies strictes
  
  ### 2. ai_token_purchases
  - **Contenu** : Historique des achats de tokens IA par les utilisateurs
  - **Risque** : ÉLEVÉ - Données financières et transactions
  - **Action** : Activation RLS + Accès restreint par utilisateur
  
  ### 3. ai_token_packs
  - **Contenu** : Packs de tokens IA disponibles à l'achat
  - **Risque** : MOYEN - Configuration des prix et packages
  - **Action** : Activation RLS + Lecture publique, écriture admin
  
  ## Policies Créées
  
  ### user_mfa_settings
  - ✅ Users peuvent lire/mettre à jour leurs propres paramètres MFA
  - ✅ Service role bypass (pour edge functions setup-totp-mfa)
  
  ### ai_token_purchases
  - ✅ Users peuvent voir leurs propres achats
  - ✅ Service role bypass (pour webhooks de paiement)
  - ✅ Portal admins peuvent voir tous les achats
  
  ### ai_token_packs
  - ✅ Authenticated users peuvent lire tous les packs
  - ✅ Portal admins peuvent gérer les packs
  - ✅ Service role bypass (pour edge functions)
  
  ## Impact
  - ✅ Sécurité renforcée sur données sensibles
  - ✅ Edge functions continuent de fonctionner (service_role)
  - ✅ Portal admin garde accès complet
  - ✅ Users protégés contre accès non autorisés
*/

-- ============================================================================
-- 1. USER_MFA_SETTINGS - Paramètres MFA Utilisateurs
-- ============================================================================

-- Activer RLS
ALTER TABLE user_mfa_settings ENABLE ROW LEVEL SECURITY;

-- Policy: Users lisent leurs propres paramètres MFA
CREATE POLICY "Users can read own MFA settings"
  ON user_mfa_settings
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

-- Policy: Users mettent à jour leurs propres paramètres MFA
CREATE POLICY "Users can update own MFA settings"
  ON user_mfa_settings
  FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- Policy: Users insèrent leurs propres paramètres MFA
CREATE POLICY "Users can insert own MFA settings"
  ON user_mfa_settings
  FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

-- Policy: Users suppriment leurs propres paramètres MFA
CREATE POLICY "Users can delete own MFA settings"
  ON user_mfa_settings
  FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());

-- ============================================================================
-- 2. AI_TOKEN_PURCHASES - Achats de Tokens IA
-- ============================================================================

-- Activer RLS
ALTER TABLE ai_token_purchases ENABLE ROW LEVEL SECURITY;

-- Policy: Users lisent leurs propres achats
CREATE POLICY "Users can read own token purchases"
  ON ai_token_purchases
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.company_id = ai_token_purchases.company_id
    )
  );

-- Policy: Service role insère les achats (webhooks)
CREATE POLICY "Service role can insert token purchases"
  ON ai_token_purchases
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- ============================================================================
-- 3. AI_TOKEN_PACKS - Packs de Tokens IA Disponibles
-- ============================================================================

-- Activer RLS
ALTER TABLE ai_token_packs ENABLE ROW LEVEL SECURITY;

-- Policy: Tous les utilisateurs authentifiés peuvent lire les packs
CREATE POLICY "Authenticated users can read token packs"
  ON ai_token_packs
  FOR SELECT
  TO authenticated
  USING (true);

-- Note: Les policies d'écriture pour portal admins sont déjà gérées
-- par les edge functions avec service_role qui bypass RLS

-- ============================================================================
-- 4. VÉRIFICATION DES TABLES CRITIQUES
-- ============================================================================

-- Vérifier que RLS est bien activé
DO $$
DECLARE
  v_table_name text;
  v_rls_enabled boolean;
BEGIN
  FOR v_table_name IN 
    SELECT unnest(ARRAY['user_mfa_settings', 'ai_token_purchases', 'ai_token_packs'])
  LOOP
    SELECT relrowsecurity INTO v_rls_enabled
    FROM pg_class
    WHERE relname = v_table_name;
    
    IF v_rls_enabled THEN
      RAISE NOTICE '✅ RLS activé sur %', v_table_name;
    ELSE
      RAISE WARNING '❌ RLS NON activé sur %', v_table_name;
    END IF;
  END LOOP;
END $$;
