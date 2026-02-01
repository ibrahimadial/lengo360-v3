/*
  # Création du système de packs réseau

  1. Nouvelles Tables
    - `network_packs`
      - `id` (uuid, clé primaire)
      - `name` (text) - Nom du pack (Pack Kô Tolî, Pack Batè)
      - `slug` (text) - Identifiant unique
      - `description` (text) - Description du pack
      - `features` (jsonb) - Liste des fonctionnalités
      - `price_monthly` (numeric) - Prix mensuel
      - `price_yearly` (numeric) - Prix annuel
      - `active` (boolean) - Pack actif ou non
      - `display_order` (integer) - Ordre d'affichage
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

    - `company_network_packs`
      - `id` (uuid, clé primaire)
      - `company_id` (uuid) - Référence à companies
      - `pack_id` (uuid) - Référence à network_packs
      - `status` (text) - active, expired, cancelled
      - `billing_cycle` (text) - monthly, yearly
      - `started_at` (timestamptz)
      - `expires_at` (timestamptz)
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  2. Sécurité
    - RLS activé sur toutes les tables
    - Politiques pour les entreprises et administrateurs
*/

-- Création de la table des packs réseau
CREATE TABLE IF NOT EXISTS network_packs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text UNIQUE NOT NULL,
  description text,
  features jsonb DEFAULT '[]'::jsonb,
  price_monthly numeric(10,2) NOT NULL DEFAULT 0,
  price_yearly numeric(10,2) NOT NULL DEFAULT 0,
  active boolean DEFAULT true,
  display_order integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Création de la table des packs souscrits par les entreprises
CREATE TABLE IF NOT EXISTS company_network_packs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE,
  pack_id uuid REFERENCES network_packs(id) ON DELETE RESTRICT,
  status text DEFAULT 'active' CHECK (status IN ('active', 'expired', 'cancelled')),
  billing_cycle text DEFAULT 'monthly' CHECK (billing_cycle IN ('monthly', 'yearly')),
  started_at timestamptz DEFAULT now(),
  expires_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Index pour optimiser les requêtes
CREATE INDEX IF NOT EXISTS idx_network_packs_slug ON network_packs(slug);
CREATE INDEX IF NOT EXISTS idx_network_packs_active ON network_packs(active);
CREATE INDEX IF NOT EXISTS idx_company_network_packs_company ON company_network_packs(company_id);
CREATE INDEX IF NOT EXISTS idx_company_network_packs_status ON company_network_packs(status);

-- Activation de RLS
ALTER TABLE network_packs ENABLE ROW LEVEL SECURITY;
ALTER TABLE company_network_packs ENABLE ROW LEVEL SECURITY;

-- Politiques pour network_packs (lecture publique pour les packs actifs)
CREATE POLICY "Anyone can view active network packs"
  ON network_packs FOR SELECT
  USING (active = true);

-- Politiques pour company_network_packs
CREATE POLICY "Companies can view their own network packs"
  ON company_network_packs FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Companies can insert their own network packs"
  ON company_network_packs FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Companies can update their own network packs"
  ON company_network_packs FOR UPDATE
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

-- Insertion des packs par défaut
INSERT INTO network_packs (name, slug, description, features, price_monthly, price_yearly, display_order) VALUES
(
  'Pack Kô Tolî',
  'ko-toli',
  'Accès de base au réseau d''entreprises',
  '[
    "Consultation de l''annuaire des entreprises",
    "Accès limité aux fiches publiques",
    "Publication d''une opportunité par mois",
    "Notifications basiques (nouveaux inscrits, nouvelles offres)",
    "🚫 Pas d''accès à la messagerie ni à la mise en relation directe"
  ]'::jsonb,
  0,
  0,
  1
),
(
  'Pack Batè',
  'bate',
  'Pack complet pour le networking professionnel',
  '[
    "Mise en relation illimitée avec d''autres entreprises",
    "Messagerie directe et sécurisée",
    "Profil vérifié avec badge \"Membre Connect\"",
    "Accès complet aux coordonnées des entreprises",
    "5 publications d''opportunités par mois",
    "Assistance par e-mail prioritaire"
  ]'::jsonb,
  15000,
  150000,
  2
);
