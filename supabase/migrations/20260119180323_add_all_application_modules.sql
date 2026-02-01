/*
  # Ajouter tous les modules de l'application

  1. Changes
    - Ajoute tous les modules disponibles dans l'application abonnée
    - Modules couvrant la gestion opérationnelle, finance, RH, CRM, réseau, etc.
    
  2. Modules ajoutés
    - Tableau de bord
    - Vente (Clients, Prospects, Fournisseurs, Devis, Commandes)
    - Finance (Factures, Règlements, Comptabilité)
    - CRM (Contacts, Opportunités, Interactions, etc.)
    - Communication (SMS, Email, Note Pro)
    - Projets
    - Juridique
    - Partenariats
    - Réseau
    - Workspace
    - Utilisateurs et Paramètres
*/

-- Insert all application modules
INSERT INTO available_modules (module_code, module_name, description, icon, is_active, auto_enable_for_sectors) VALUES
-- Tableau de bord
('dashboard', 'Tableau de bord', 'Vue d''ensemble de l''activité de l''entreprise', 'LayoutDashboard', true, ARRAY['all']),

-- Modules de vente
('clients', 'Gestion des Clients', 'Gestion complète des clients et relations commerciales', 'Users', true, ARRAY['all']),
('prospects', 'Gestion des Prospects', 'Suivi et conversion des prospects en clients', 'UserPlus', true, ARRAY['all']),
('suppliers', 'Gestion des Fournisseurs', 'Gestion des fournisseurs et achats', 'Truck', true, ARRAY['all']),
('quotes', 'Gestion des Devis', 'Création et suivi des devis commerciaux', 'FileText', true, ARRAY['all']),
('orders', 'Gestion des Commandes', 'Suivi des commandes clients et fournisseurs', 'ShoppingBag', true, ARRAY['all']),

-- Stock et logistique
('stock', 'Gestion de Stock', 'Gestion avancée des stocks, entrepôts et mouvements', 'Package', true, ARRAY['Commerce et Distribution', 'Hôtellerie et Restauration', 'Industrie et Production']),
('shipments', 'Gestion des Expéditions', 'Suivi des expéditions et livraisons', 'Truck', true, ARRAY['Commerce et Distribution', 'Industrie et Production']),

-- Projets
('projects', 'Gestion de Projet', 'Gestion complète des projets, tâches et calendrier', 'FolderKanban', true, ARRAY['all']),

-- CRM
('crm', 'CRM Complet', 'Gestion de la relation client avancée', 'Users', true, ARRAY['all']),
('crm_contacts', 'Contacts CRM', 'Gestion des contacts et interactions', 'Users', true, ARRAY['all']),
('crm_opportunities', 'Opportunités CRM', 'Gestion des opportunités commerciales', 'TrendingUp', true, ARRAY['all']),
('crm_emails', 'Emails CRM', 'Intégration et suivi des emails', 'Mail', true, ARRAY['all']),
('crm_whatsapp', 'WhatsApp CRM', 'Messagerie WhatsApp intégrée', 'MessageCircle', true, ARRAY['all']),
('crm_calendar', 'Calendrier CRM', 'Calendrier et planification CRM', 'Calendar', true, ARRAY['all']),
('crm_reports', 'Rapports CRM', 'Analyses et rapports CRM', 'BarChart', true, ARRAY['all']),

-- Communication
('communication', 'Communication', 'Outils de communication marketing', 'Mail', true, ARRAY['all']),
('sms_marketing', 'SMS Marketing', 'Envoi de campagnes SMS', 'MessageSquare', true, ARRAY['all']),
('emailing', 'Emailing', 'Campagnes d''emailing professionnel', 'Mail', true, ARRAY['all']),
('note_pro', 'Note Pro', 'Notes professionnelles et mémos', 'StickyNote', true, ARRAY['all']),

-- Finance
('invoices', 'Factures Clients', 'Gestion des factures clients', 'FileText', true, ARRAY['all']),
('supplier_invoices', 'Factures Fournisseurs', 'Gestion des factures fournisseurs', 'FileText', true, ARRAY['all']),
('payments', 'Règlements', 'Gestion des règlements et paiements', 'DollarSign', true, ARRAY['all']),
('accounting', 'Comptabilité', 'Comptabilité complète avec plan comptable', 'Calculator', true, ARRAY['all']),
('accounting_dashboard', 'Tableau de bord Compta', 'Vue d''ensemble comptable', 'BarChart3', true, ARRAY['all']),
('chart_of_accounts', 'Plan Comptable', 'Gestion du plan comptable', 'BookOpen', true, ARRAY['all']),
('journal_entries', 'Écritures Comptables', 'Saisie des écritures comptables', 'BookText', true, ARRAY['all']),
('general_ledger', 'Grand Livre', 'Consultation du grand livre', 'Book', true, ARRAY['all']),
('trial_balance', 'Balance Comptable', 'Balance des comptes', 'Scale', true, ARRAY['all']),
('local_bank', 'Banque Locale', 'Gestion des comptes bancaires', 'Building2', true, ARRAY['all']),
('cash_register', 'Caisse Interne', 'Gestion de la caisse', 'Wallet', true, ARRAY['all']),
('vat', 'TVA', 'Gestion de la TVA', 'Receipt', true, ARRAY['all']),
('statistics', 'Statistiques', 'Statistiques et analyses avancées', 'TrendingUp', true, ARRAY['all']),

-- Juridique
('legal', 'Juridique', 'Gestion juridique complète', 'Scale', true, ARRAY['all']),
('contracts', 'Contrats', 'Gestion des contrats juridiques', 'FileText', true, ARRAY['all']),
('disputes', 'Litiges', 'Suivi des litiges et contentieux', 'AlertTriangle', true, ARRAY['all']),
('legal_fees', 'Frais Juridiques', 'Gestion des frais juridiques', 'DollarSign', true, ARRAY['all']),

-- Partenariats
('partnerships', 'Partenariats', 'Gestion des partenariats stratégiques', 'Handshake', true, ARRAY['all']),

-- Ressources
('resources', 'Ressources', 'Bibliothèque de ressources et documents', 'FileText', true, ARRAY['all']),

-- Réseau
('network', 'Réseau', 'Réseau d''affaires et mise en relation', 'Network', true, ARRAY['all']),
('network_directory', 'Annuaire Réseau', 'Annuaire des entreprises membres', 'Building', true, ARRAY['all']),
('network_premium', 'Annuaire Premium', 'Annuaire premium avec avantages', 'Star', true, ARRAY['all']),
('network_messaging', 'Messagerie Réseau', 'Messagerie inter-entreprises', 'MessageSquare', true, ARRAY['all']),
('network_opportunities', 'Opportunités d''Affaires', 'Opportunités de business', 'TrendingUp', true, ARRAY['all']),
('network_analytics', 'Business Intelligence', 'Analyses et insights réseau', 'BarChart3', true, ARRAY['all']),
('network_events', 'Événements Privés', 'Événements exclusifs réseau', 'Calendar', true, ARRAY['all']),
('network_vip_support', 'Support VIP', 'Support prioritaire VIP', 'Headphones', true, ARRAY['all']),

-- Collaboration
('workspace', 'Workspace', 'Espace collaboratif interne', 'Briefcase', true, ARRAY['all']),
('users', 'Utilisateurs', 'Gestion des utilisateurs et rôles', 'UserCog', true, ARRAY['all']),
('settings', 'Paramètres', 'Configuration de l''application', 'Settings', true, ARRAY['all']),
('support', 'Support', 'Support et assistance', 'Headphones', true, ARRAY['all']),
('ai_tokens', 'Tokens AI', 'Gestion des crédits IA', 'Sparkles', true, ARRAY['all']),
('data_import', 'Import de Données', 'Import de données en masse', 'Upload', true, ARRAY['all'])

ON CONFLICT (module_code) DO UPDATE SET
  module_name = EXCLUDED.module_name,
  description = EXCLUDED.description,
  icon = EXCLUDED.icon,
  is_active = EXCLUDED.is_active,
  auto_enable_for_sectors = EXCLUDED.auto_enable_for_sectors;
