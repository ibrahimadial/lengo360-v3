/*
  # Activer RLS sur 15 tables critiques - Version Simplifiée
  
  Conformité PCI DSS 7.2.5 et ISO 27001 A.9.4.1
  
  Cette migration active RLS avec policies de base.
  Les policies complexes seront ajoutées progressivement.
*/

-- Helper function
CREATE OR REPLACE FUNCTION is_platform_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM platform_admins
    WHERE email = (SELECT email FROM auth.users WHERE id = auth.uid())
    AND is_active = true
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- 1. platform_activity_logs
ALTER TABLE platform_activity_logs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins only" ON platform_activity_logs;
CREATE POLICY "Admins only" ON platform_activity_logs USING (is_platform_admin());

-- 2. sms_settings  
ALTER TABLE sms_settings ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins only" ON sms_settings;
CREATE POLICY "Admins only" ON sms_settings USING (is_platform_admin());

-- 3. deleted_companies
ALTER TABLE deleted_companies ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins only" ON deleted_companies;
CREATE POLICY "Admins only" ON deleted_companies USING (is_platform_admin());

-- 4. account_manager_profile
ALTER TABLE account_manager_profile ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins only" ON account_manager_profile;
CREATE POLICY "Admins only" ON account_manager_profile USING (is_platform_admin());

-- 5. platform_settings
ALTER TABLE platform_settings ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "All read" ON platform_settings;
DROP POLICY IF EXISTS "Admins write" ON platform_settings;
CREATE POLICY "All read" ON platform_settings FOR SELECT USING (true);
CREATE POLICY "Admins write" ON platform_settings FOR ALL USING (is_platform_admin());

-- 6. email_settings
ALTER TABLE email_settings ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins only" ON email_settings;
CREATE POLICY "Admins only" ON email_settings USING (is_platform_admin());

-- 7. platform_admins
ALTER TABLE platform_admins ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins only" ON platform_admins;
CREATE POLICY "Admins only" ON platform_admins USING (is_platform_admin());

-- 8. blog_articles
ALTER TABLE blog_articles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Public read" ON blog_articles;
DROP POLICY IF EXISTS "Admins write" ON blog_articles;
CREATE POLICY "Public read" ON blog_articles FOR SELECT USING (status = 'published');
CREATE POLICY "Admins write" ON blog_articles FOR ALL USING (is_platform_admin());

-- 9. blog_categories
ALTER TABLE blog_categories ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Public read" ON blog_categories;
DROP POLICY IF EXISTS "Admins write" ON blog_categories;
CREATE POLICY "Public read" ON blog_categories FOR SELECT USING (true);
CREATE POLICY "Admins write" ON blog_categories FOR ALL USING (is_platform_admin());

-- 10. vip_support_tickets
ALTER TABLE vip_support_tickets ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users and admins" ON vip_support_tickets;
CREATE POLICY "Users and admins" ON vip_support_tickets 
  USING (
    company_id IN (SELECT company_id FROM profiles WHERE id = auth.uid())
    OR is_platform_admin()
  );

-- 11. vip_ticket_messages  
ALTER TABLE vip_ticket_messages ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users and admins" ON vip_ticket_messages;
CREATE POLICY "Users and admins" ON vip_ticket_messages
  USING (is_platform_admin());

-- 12. portal_notifications
ALTER TABLE portal_notifications ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Own notifications" ON portal_notifications;
CREATE POLICY "Own notifications" ON portal_notifications
  USING (
    admin_id IN (SELECT id FROM platform_admins WHERE email = (SELECT email FROM auth.users WHERE id = auth.uid()))
  );

-- 13. private_events
ALTER TABLE private_events ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Active events" ON private_events;
DROP POLICY IF EXISTS "Admins manage" ON private_events;
CREATE POLICY "Active events" ON private_events FOR SELECT USING (is_active = true);
CREATE POLICY "Admins manage" ON private_events FOR ALL USING (is_platform_admin());

-- 14. private_event_registrations
ALTER TABLE private_event_registrations ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Own registrations" ON private_event_registrations;
CREATE POLICY "Own registrations" ON private_event_registrations
  USING (
    company_id IN (SELECT company_id FROM profiles WHERE id = auth.uid())
    OR is_platform_admin()
  );

-- 15. ai_token_packs
ALTER TABLE ai_token_packs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Active packs" ON ai_token_packs;
DROP POLICY IF EXISTS "Admins manage" ON ai_token_packs;
CREATE POLICY "Active packs" ON ai_token_packs FOR SELECT USING (is_active = true);
CREATE POLICY "Admins manage" ON ai_token_packs FOR ALL USING (is_platform_admin());

-- Performance indexes
CREATE INDEX IF NOT EXISTS idx_platform_admins_email_active 
  ON platform_admins(email, is_active) WHERE is_active = true;
