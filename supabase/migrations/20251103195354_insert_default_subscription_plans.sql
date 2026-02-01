/*
  # Insert Default Subscription Plans

  1. Inserts
    - Free Plan
    - Basic Plan
    - Pro Plan
    - Enterprise Plan
*/

INSERT INTO subscription_plans (name, description, price_monthly, price_yearly, features, max_users, max_projects, max_storage_gb)
VALUES
  (
    'Free',
    'Plan gratuit pour démarrer',
    0,
    0,
    '["Gestion basique des clients", "5 utilisateurs max", "10 projets max", "Support communautaire"]'::jsonb,
    5,
    10,
    5
  ),
  (
    'Basic',
    'Plan de base pour petites entreprises',
    50000,
    500000,
    '["Toutes les fonctionnalités Free", "20 utilisateurs", "50 projets", "Support email", "Rapports basiques"]'::jsonb,
    20,
    50,
    25
  ),
  (
    'Pro',
    'Plan professionnel pour entreprises en croissance',
    150000,
    1500000,
    '["Toutes les fonctionnalités Basic", "Utilisateurs illimités", "Projets illimités", "Support prioritaire", "Rapports avancés", "API access"]'::jsonb,
    -1,
    -1,
    100
  ),
  (
    'Enterprise',
    'Solution complète pour grandes entreprises',
    500000,
    5000000,
    '["Toutes les fonctionnalités Pro", "Support dédié 24/7", "Formations personnalisées", "Intégrations personnalisées", "SLA garanti"]'::jsonb,
    -1,
    -1,
    500
  )
ON CONFLICT (name) DO NOTHING;
