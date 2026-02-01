/*
  # Création de la table pour les niveaux de compétences configurables

  1. Nouvelle Table
    - `skill_levels`
      - `id` (uuid, primary key)
      - `company_id` (uuid, référence companies)
      - `code` (text, unique par entreprise) - Code technique (beginner, intermediate, etc.)
      - `label` (text) - Libellé affiché
      - `color_class` (text) - Classes CSS pour la couleur
      - `order_index` (integer) - Ordre d'affichage
      - `is_default` (boolean) - Indique si c'est un niveau par défaut
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  2. Sécurité
    - RLS activé
    - Politiques pour les utilisateurs authentifiés de l'entreprise

  3. Données par défaut
    - Insertion des 4 niveaux standards pour chaque entreprise
*/

-- Créer la table des niveaux de compétences
CREATE TABLE IF NOT EXISTS skill_levels (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE NOT NULL,
  code text NOT NULL,
  label text NOT NULL,
  color_class text NOT NULL,
  order_index integer NOT NULL DEFAULT 0,
  is_default boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(company_id, code)
);

-- Index pour les requêtes
CREATE INDEX IF NOT EXISTS idx_skill_levels_company ON skill_levels(company_id);
CREATE INDEX IF NOT EXISTS idx_skill_levels_order ON skill_levels(company_id, order_index);

-- Activer RLS
ALTER TABLE skill_levels ENABLE ROW LEVEL SECURITY;

-- Politiques RLS
CREATE POLICY "Users can view skill levels of their company"
  ON skill_levels FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can insert skill levels for their company"
  ON skill_levels FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can update skill levels of their company"
  ON skill_levels FOR UPDATE
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  )
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can delete skill levels of their company"
  ON skill_levels FOR DELETE
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

-- Fonction pour insérer les niveaux par défaut pour une entreprise
CREATE OR REPLACE FUNCTION create_default_skill_levels(p_company_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  INSERT INTO skill_levels (company_id, code, label, color_class, order_index, is_default)
  VALUES
    (p_company_id, 'beginner', 'Débutant', 'bg-gray-100 text-gray-800', 1, true),
    (p_company_id, 'intermediate', 'Intermédiaire', 'bg-yellow-100 text-yellow-800', 2, true),
    (p_company_id, 'advanced', 'Avancé', 'bg-blue-100 text-blue-800', 3, true),
    (p_company_id, 'expert', 'Expert', 'bg-green-100 text-green-800', 4, true)
  ON CONFLICT (company_id, code) DO NOTHING;
END;
$$;

-- Insérer les niveaux par défaut pour toutes les entreprises existantes
DO $$
DECLARE
  company_record RECORD;
BEGIN
  FOR company_record IN SELECT id FROM companies
  LOOP
    PERFORM create_default_skill_levels(company_record.id);
  END LOOP;
END $$;

-- Trigger pour créer les niveaux par défaut lors de la création d'une entreprise
CREATE OR REPLACE FUNCTION trigger_create_skill_levels()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  PERFORM create_default_skill_levels(NEW.id);
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_company_created_skill_levels
  AFTER INSERT ON companies
  FOR EACH ROW
  EXECUTE FUNCTION trigger_create_skill_levels();
