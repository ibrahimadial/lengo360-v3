/*
  # Update Subscription Plans for Lengo 360

  1. Changes
    - Clear existing plans
    - Insert new Lengo 360 plans:
      - Découverte (50 000 GNF/mois)
      - Connect (150 000 GNF/mois) 
      - Business (350 000 GNF/mois)
      - Premium (750 000 GNF/mois)
    
  2. Features
    - Découverte: Limited access, no messaging/connections
    - Connect: Full messaging + connections
    - Business: Enhanced visibility + analytics
    - Premium: Full suite + dedicated support
*/

DELETE FROM subscription_plans;

INSERT INTO subscription_plans (name, description, price_monthly, price_yearly, features, max_users, max_projects, max_storage_gb, active)
VALUES
  (
    'Découverte',
    'Idéal pour découvrir le réseau',
    50000,
    500000,
    '["Consultation de l''annuaire des entreprises", "Accès limité aux fiches publiques", "Publication d''une opportunité par mois", "Notifications basiques (nouveaux inscrits, nouvelles offres)", "🚫 Pas d''accès à la messagerie ni à la mise en relation directe"]'::jsonb,
    5,
    10,
    5,
    true
  ),
  (
    'Connect',
    'Pour échanger et créer des relations ciblées',
    150000,
    1500000,
    '["Mise en relation illimitée avec d''autres entreprises", "Messagerie directe et sécurisée", "Profil vérifié avec badge \"Membre Connect\"", "Accès complet aux coordonnées des entreprises", "3 publications d''opportunités par mois", "Assistance par e-mail prioritaire"]'::jsonb,
    10,
    50,
    25,
    true
  ),
  (
    'Business',
    'Pour les entreprises qui veulent accroître leur visibilité et générer des affaires',
    350000,
    3500000,
    '["Toutes les fonctionnalités du plan Connect", "Priorisation de votre profil dans l''annuaire", "Visibilité accrue auprès des opportunités", "Notifications en temps réel sur les demandes et offres", "Tableau de bord des performances (contacts, opportunités, stats)", "Support via WhatsApp professionnel"]'::jsonb,
    50,
    -1,
    100,
    true
  ),
  (
    'Premium',
    'Pour les acteurs stratégiques et les grands comptes',
    750000,
    7500000,
    '["Toutes les fonctionnalités du plan Business", "Mise en avant sur la page d''accueil du réseau", "Accès anticipé aux opportunités exclusives", "Espace entreprise personnalisé (bannière + vitrine)", "Gestion multi-comptes (équipe commerciale)", "Gestionnaire de compte dédié", "Intégration API (connexion aux outils internes)"]'::jsonb,
    -1,
    -1,
    500,
    true
  );
