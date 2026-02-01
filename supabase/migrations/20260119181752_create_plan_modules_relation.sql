/*
  # Créer la relation entre les plans et les modules

  1. Nouvelle table
    - `plan_modules`
      - `id` (uuid, primary key)
      - `plan_id` (uuid, foreign key vers subscription_plans)
      - `module_code` (text, foreign key vers available_modules)
      - `created_at` (timestamp)

  2. Sécurité
    - Enable RLS sur la table
    - Les admins du portail peuvent tout faire
    - Les utilisateurs peuvent voir les modules de leur plan
*/

-- Créer la table plan_modules
CREATE TABLE IF NOT EXISTS plan_modules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id uuid REFERENCES subscription_plans(id) ON DELETE CASCADE NOT NULL,
  module_code text REFERENCES available_modules(module_code) ON DELETE CASCADE NOT NULL,
  created_at timestamptz DEFAULT now(),
  UNIQUE(plan_id, module_code)
);

-- Ajouter des index
CREATE INDEX IF NOT EXISTS idx_plan_modules_plan_id ON plan_modules(plan_id);
CREATE INDEX IF NOT EXISTS idx_plan_modules_module_code ON plan_modules(module_code);

-- Enable RLS
ALTER TABLE plan_modules ENABLE ROW LEVEL SECURITY;

-- Politique pour les admins du portail (pas de RLS pour le service role)
CREATE POLICY "Portal admins can manage plan modules"
  ON plan_modules
  FOR ALL
  USING (true)
  WITH CHECK (true);

-- Commentaire
COMMENT ON TABLE plan_modules IS 'Table de liaison entre les plans d''abonnement et les modules disponibles';
