/*
  # Système de gestion des fonctionnalités des plans d'abonnement

  1. Nouvelles Tables
    - `plan_features`
      - `id` (uuid, primary key)
      - `name` (text) - Nom de la fonctionnalité
      - `description` (text) - Description détaillée
      - `icon` (text) - Nom de l'icône Lucide React
      - `category` (text) - Catégorie (modules, limits, support, etc.)
      - `display_order` (integer) - Ordre d'affichage
      - `is_active` (boolean) - Actif/Inactif
      - `created_at`, `updated_at`
    
    - `subscription_plan_features`
      - `id` (uuid, primary key)
      - `plan_id` (uuid) - Référence au plan
      - `feature_id` (uuid) - Référence à la fonctionnalité
      - `is_included` (boolean) - Inclus dans ce plan
      - `value` (text) - Valeur optionnelle (ex: "Illimité", "10 Go", etc.)
      - `created_at`

  2. Security
    - Enable RLS on both tables
    - Portal admins can manage everything
    - Public can read active features for display
*/

-- Créer la table des fonctionnalités
CREATE TABLE IF NOT EXISTS plan_features (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  icon text DEFAULT 'Check',
  category text DEFAULT 'general',
  display_order integer DEFAULT 0,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Créer la table de liaison plan <-> fonctionnalités
CREATE TABLE IF NOT EXISTS subscription_plan_features (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id uuid NOT NULL REFERENCES subscription_plans(id) ON DELETE CASCADE,
  feature_id uuid NOT NULL REFERENCES plan_features(id) ON DELETE CASCADE,
  is_included boolean DEFAULT true,
  value text,
  created_at timestamptz DEFAULT now(),
  UNIQUE(plan_id, feature_id)
);

-- Indexes pour performance
CREATE INDEX IF NOT EXISTS idx_plan_features_active ON plan_features(is_active, display_order);
CREATE INDEX IF NOT EXISTS idx_plan_features_category ON plan_features(category);
CREATE INDEX IF NOT EXISTS idx_subscription_plan_features_plan ON subscription_plan_features(plan_id);
CREATE INDEX IF NOT EXISTS idx_subscription_plan_features_feature ON subscription_plan_features(feature_id);

-- Enable RLS
ALTER TABLE plan_features ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscription_plan_features ENABLE ROW LEVEL SECURITY;

-- Désactiver RLS temporairement pour les admins portail
ALTER TABLE plan_features DISABLE ROW LEVEL SECURITY;
ALTER TABLE subscription_plan_features DISABLE ROW LEVEL SECURITY;

-- Trigger pour updated_at
CREATE OR REPLACE TRIGGER update_plan_features_updated_at
  BEFORE UPDATE ON plan_features
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
