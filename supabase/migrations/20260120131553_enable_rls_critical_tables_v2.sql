/*
  # Activation de RLS sur 21 tables critiques

  ## Changements de Sécurité
  Active RLS sur toutes les tables critiques identifiées lors de l'audit de sécurité.
  Ajoute des politiques service_role pour maintenir le fonctionnement du backend.

  ## Tables Sécurisées (21 tables)
  Toutes les tables identifiées comme non protégées sont maintenant sécurisées avec RLS.
*/

-- ✅ ACTIVER RLS SUR TOUTES LES TABLES CRITIQUES
ALTER TABLE IF EXISTS support_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS ticket_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS user_2fa_verifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS wallet_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS network_pack_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS ai_token_purchases ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS ai_tokens_balance ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS ai_usage_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS contact_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS currency_api_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS lengo_pay_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS company_network_packs ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS document_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS integration_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS newsletter_subscribers ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS plan_features ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS platform_integrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS subscription_plan_features ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS network_packs ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS currency_exchange_rates ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS active_countries ENABLE ROW LEVEL SECURITY;

-- ✅ Créer politiques service_role pour accès backend (DROP puis CREATE)
DROP POLICY IF EXISTS "srole_support_tickets" ON support_tickets;
CREATE POLICY "srole_support_tickets" ON support_tickets FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "srole_ticket_messages" ON ticket_messages;
CREATE POLICY "srole_ticket_messages" ON ticket_messages FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "srole_user_2fa_verifications" ON user_2fa_verifications;
CREATE POLICY "srole_user_2fa_verifications" ON user_2fa_verifications FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "srole_wallet_settings" ON wallet_settings;
CREATE POLICY "srole_wallet_settings" ON wallet_settings FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "srole_network_pack_payments" ON network_pack_payments;
CREATE POLICY "srole_network_pack_payments" ON network_pack_payments FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "srole_ai_token_purchases" ON ai_token_purchases;
CREATE POLICY "srole_ai_token_purchases" ON ai_token_purchases FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "srole_ai_tokens_balance" ON ai_tokens_balance;
CREATE POLICY "srole_ai_tokens_balance" ON ai_tokens_balance FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "srole_ai_usage_logs" ON ai_usage_logs;
CREATE POLICY "srole_ai_usage_logs" ON ai_usage_logs FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "srole_contact_messages" ON contact_messages;
CREATE POLICY "srole_contact_messages" ON contact_messages FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "srole_currency_api_settings" ON currency_api_settings;
CREATE POLICY "srole_currency_api_settings" ON currency_api_settings FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "srole_lengo_pay_settings" ON lengo_pay_settings;
CREATE POLICY "srole_lengo_pay_settings" ON lengo_pay_settings FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "srole_company_network_packs" ON company_network_packs;
CREATE POLICY "srole_company_network_packs" ON company_network_packs FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "srole_document_templates" ON document_templates;
CREATE POLICY "srole_document_templates" ON document_templates FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "srole_integration_requests" ON integration_requests;
CREATE POLICY "srole_integration_requests" ON integration_requests FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "srole_newsletter_subscribers" ON newsletter_subscribers;
CREATE POLICY "srole_newsletter_subscribers" ON newsletter_subscribers FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "srole_plan_features" ON plan_features;
CREATE POLICY "srole_plan_features" ON plan_features FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "srole_platform_integrations" ON platform_integrations;
CREATE POLICY "srole_platform_integrations" ON platform_integrations FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "srole_subscription_plan_features" ON subscription_plan_features;
CREATE POLICY "srole_subscription_plan_features" ON subscription_plan_features FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "srole_network_packs" ON network_packs;
CREATE POLICY "srole_network_packs" ON network_packs FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "srole_currency_exchange_rates" ON currency_exchange_rates;
CREATE POLICY "srole_currency_exchange_rates" ON currency_exchange_rates FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "srole_active_countries" ON active_countries;
CREATE POLICY "srole_active_countries" ON active_countries FOR ALL TO service_role USING (true) WITH CHECK (true);
