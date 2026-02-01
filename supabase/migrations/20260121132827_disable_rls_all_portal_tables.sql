/*
  # Désactivation complète RLS pour toutes les tables du Portal Admin
  
  1. Changements
    - Désactive RLS sur 38 tables système du portal
    - Les tables concernées sont :
      * Paramètres globaux (platform_settings, email_settings, sms_settings, etc.)
      * Gestion du contenu (blog_articles, newsletter_subscribers, tips_advice, etc.)
      * E-commerce (network_packs, ai_token_packs, subscription_plans, etc.)
      * Support (vip_tickets, portal_notifications, contact_messages, etc.)
      * Administration (platform_admins, platform_activity_logs, deleted_companies, etc.)
  
  2. Sécurité
    - Ces tables sont gérées uniquement via le portal admin
    - L'accès est contrôlé au niveau de l'application
    - Pas besoin de RLS car ce sont des tables système
*/

-- Désactiver RLS sur les tables de paramètres
ALTER TABLE active_countries DISABLE ROW LEVEL SECURITY;
ALTER TABLE ai_settings DISABLE ROW LEVEL SECURITY;
ALTER TABLE company_settings DISABLE ROW LEVEL SECURITY;
ALTER TABLE company_wallet_settings DISABLE ROW LEVEL SECURITY;
ALTER TABLE crm_integration_settings DISABLE ROW LEVEL SECURITY;
ALTER TABLE email_settings DISABLE ROW LEVEL SECURITY;
ALTER TABLE invoice_reminder_settings DISABLE ROW LEVEL SECURITY;
ALTER TABLE payment_settings DISABLE ROW LEVEL SECURITY;

-- Désactiver RLS sur les tables de contenu et communication
ALTER TABLE blog_articles DISABLE ROW LEVEL SECURITY;
ALTER TABLE blog_categories DISABLE ROW LEVEL SECURITY;
ALTER TABLE newsletter_subscribers DISABLE ROW LEVEL SECURITY;
ALTER TABLE contact_messages DISABLE ROW LEVEL SECURITY;
ALTER TABLE tips_advice DISABLE ROW LEVEL SECURITY;
ALTER TABLE document_templates DISABLE ROW LEVEL SECURITY;
ALTER TABLE partner_law_firms DISABLE ROW LEVEL SECURITY;

-- Désactiver RLS sur les tables e-commerce
ALTER TABLE network_packs DISABLE ROW LEVEL SECURITY;
ALTER TABLE network_pack_payments DISABLE ROW LEVEL SECURITY;
ALTER TABLE ai_token_packs DISABLE ROW LEVEL SECURITY;
ALTER TABLE ai_token_purchases DISABLE ROW LEVEL SECURITY;
ALTER TABLE subscription_plans DISABLE ROW LEVEL SECURITY;
ALTER TABLE subscription_plan_features DISABLE ROW LEVEL SECURITY;
ALTER TABLE available_modules DISABLE ROW LEVEL SECURITY;
ALTER TABLE document_purchases DISABLE ROW LEVEL SECURITY;

-- Désactiver RLS sur les tables de support et événements
ALTER TABLE vip_ticket_messages DISABLE ROW LEVEL SECURITY;
ALTER TABLE portal_notifications DISABLE ROW LEVEL SECURITY;
ALTER TABLE private_events DISABLE ROW LEVEL SECURITY;
ALTER TABLE private_event_registrations DISABLE ROW LEVEL SECURITY;
ALTER TABLE integration_requests DISABLE ROW LEVEL SECURITY;

-- Désactiver RLS sur les tables d'administration
ALTER TABLE platform_activity_logs DISABLE ROW LEVEL SECURITY;
ALTER TABLE platform_admin_credentials DISABLE ROW LEVEL SECURITY;
ALTER TABLE platform_campaign_recipients DISABLE ROW LEVEL SECURITY;
ALTER TABLE platform_communication_campaigns DISABLE ROW LEVEL SECURITY;
ALTER TABLE platform_expenses DISABLE ROW LEVEL SECURITY;
ALTER TABLE platform_integrations DISABLE ROW LEVEL SECURITY;
ALTER TABLE platform_invoices DISABLE ROW LEVEL SECURITY;
ALTER TABLE platform_quick_sms_history DISABLE ROW LEVEL SECURITY;
ALTER TABLE deleted_companies DISABLE ROW LEVEL SECURITY;
ALTER TABLE user_mfa_settings DISABLE ROW LEVEL SECURITY;

-- Vérifier que toutes les tables du portal ont maintenant RLS désactivé
DO $$
DECLARE
    portal_tables TEXT[] := ARRAY[
        'active_countries', 'ai_settings', 'ai_token_packs', 'ai_token_purchases',
        'available_modules', 'blog_articles', 'blog_categories', 'company_settings',
        'company_wallet_settings', 'contact_messages', 'crm_integration_settings',
        'deleted_companies', 'document_purchases', 'document_templates',
        'email_settings', 'integration_requests', 'invoice_reminder_settings',
        'network_pack_payments', 'network_packs', 'newsletter_subscribers',
        'partner_law_firms', 'payment_settings', 'platform_activity_logs',
        'platform_admin_credentials', 'platform_campaign_recipients',
        'platform_communication_campaigns', 'platform_expenses',
        'platform_integrations', 'platform_invoices', 'platform_quick_sms_history',
        'portal_notifications', 'private_event_registrations', 'private_events',
        'subscription_plan_features', 'subscription_plans', 'tips_advice',
        'user_mfa_settings', 'vip_ticket_messages'
    ];
    table_name TEXT;
    rls_enabled BOOLEAN;
BEGIN
    FOREACH table_name IN ARRAY portal_tables
    LOOP
        SELECT relrowsecurity INTO rls_enabled
        FROM pg_class
        WHERE relname = table_name;
        
        IF rls_enabled THEN
            RAISE EXCEPTION 'RLS encore activé sur la table: %', table_name;
        END IF;
    END LOOP;
    
    RAISE NOTICE 'Toutes les tables du portal ont RLS désactivé avec succès';
END $$;
