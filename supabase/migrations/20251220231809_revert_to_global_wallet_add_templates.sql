/*
  # Revenir aux certificats globaux et ajouter des templates de design

  1. Suppression
    - Drop table `company_wallet_settings` (pas nécessaire, les entreprises utilisent les certificats de la plateforme)

  2. Nouvelle table `card_design_templates`
    - `id` (uuid, clé primaire)
    - `name` (text) - Nom du template
    - `description` (text) - Description
    - `preview_url` (text) - URL de l'aperçu
    - `design_config` (jsonb) - Configuration du design
    - `is_active` (boolean) - Template actif
    - `display_order` (int) - Ordre d'affichage
    - `created_at` (timestamptz)

  3. Templates prédéfinis
    - 4 templates magnifiques insérés par défaut

  4. Sécurité
    - RLS sur `card_design_templates`
    - Tout le monde peut voir les templates actifs
*/

-- Supprimer la table company_wallet_settings (pas nécessaire)
DROP TABLE IF EXISTS company_wallet_settings CASCADE;

-- Créer la table des templates de design
CREATE TABLE IF NOT EXISTS card_design_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  preview_url text,
  design_config jsonb NOT NULL,
  is_active boolean DEFAULT true,
  display_order int DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

-- Index
CREATE INDEX IF NOT EXISTS idx_card_design_templates_active 
  ON card_design_templates(is_active, display_order);

-- Enable RLS
ALTER TABLE card_design_templates ENABLE ROW LEVEL SECURITY;

-- Politique : Tout le monde peut voir les templates actifs
CREATE POLICY "Anyone can view active templates"
  ON card_design_templates
  FOR SELECT
  TO authenticated
  USING (is_active = true);

-- Portal admins peuvent tout gérer
CREATE POLICY "Portal admins can manage templates"
  ON card_design_templates
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM platform_admins WHERE user_id = auth.uid()
    )
  );

-- Insérer les 4 templates prédéfinis
INSERT INTO card_design_templates (name, description, design_config, display_order) VALUES
(
  'Professionnel Classique',
  'Design élégant et sobre, parfait pour les cadres et dirigeants',
  '{
    "primaryColor": "#1e3a8a",
    "secondaryColor": "#3b82f6",
    "textColor": "#ffffff",
    "backgroundPattern": "gradient",
    "borderRadius": "medium",
    "fontStyle": "classic"
  }'::jsonb,
  1
),
(
  'Moderne & Dynamique',
  'Design contemporain avec des couleurs vives pour startups et créatifs',
  '{
    "primaryColor": "#0891b2",
    "secondaryColor": "#06b6d4",
    "textColor": "#ffffff",
    "backgroundPattern": "gradient",
    "borderRadius": "large",
    "fontStyle": "modern"
  }'::jsonb,
  2
),
(
  'Élégant & Luxe',
  'Style sophistiqué avec des touches d''or pour les services premium',
  '{
    "primaryColor": "#1f2937",
    "secondaryColor": "#d97706",
    "textColor": "#f3f4f6",
    "backgroundPattern": "gradient",
    "borderRadius": "small",
    "fontStyle": "elegant"
  }'::jsonb,
  3
),
(
  'Minimaliste & Clean',
  'Design épuré et moderne, idéal pour les architectes et designers',
  '{
    "primaryColor": "#475569",
    "secondaryColor": "#cbd5e1",
    "textColor": "#ffffff",
    "backgroundPattern": "solid",
    "borderRadius": "none",
    "fontStyle": "modern"
  }'::jsonb,
  4
);
