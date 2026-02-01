/*
  # Insérer les départements prédéfinis pour toutes les entreprises

  1. Départements ajoutés (si pas déjà existants)
    - Direction Générale
    - Ressources Humaines
    - Comptabilité/Finance
    - Commercial/Ventes
    - Marketing
    - Production
    - Achats
    - Logistique
    - Informatique/IT
    - Service Client
    - Recherche & Développement
    - Qualité
    - Administration
    - Juridique

  2. Notes
    - Les départements sont créés pour toutes les entreprises existantes
    - Marqués comme départements par défaut (is_default = true)
    - Tous actifs par défaut (active = true)
    - Utilisation de ON CONFLICT DO NOTHING pour éviter les doublons
*/

-- Fonction pour créer les départements par défaut pour une entreprise
CREATE OR REPLACE FUNCTION create_default_departments_for_company(company_uuid uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Insérer les départements prédéfinis s'ils n'existent pas déjà
  INSERT INTO departments (company_id, name, description, is_default, active)
  VALUES
    (company_uuid, 'Direction Générale', 'Direction et stratégie de l''entreprise', true, true),
    (company_uuid, 'Ressources Humaines', 'Gestion du personnel et recrutement', true, true),
    (company_uuid, 'Comptabilité/Finance', 'Gestion financière et comptable', true, true),
    (company_uuid, 'Commercial/Ventes', 'Équipe commerciale et ventes', true, true),
    (company_uuid, 'Marketing', 'Marketing et communication', true, true),
    (company_uuid, 'Production', 'Production et fabrication', true, true),
    (company_uuid, 'Achats', 'Gestion des achats et approvisionnements', true, true),
    (company_uuid, 'Logistique', 'Logistique et gestion des stocks', true, true),
    (company_uuid, 'Informatique/IT', 'Système d''information et support technique', true, true),
    (company_uuid, 'Service Client', 'Service après-vente et support client', true, true),
    (company_uuid, 'Recherche & Développement', 'Innovation et développement produits', true, true),
    (company_uuid, 'Qualité', 'Contrôle qualité et normes', true, true),
    (company_uuid, 'Administration', 'Services administratifs généraux', true, true),
    (company_uuid, 'Juridique', 'Affaires juridiques et conformité', true, true)
  ON CONFLICT (company_id, name) DO NOTHING;
END;
$$;

-- Créer les départements pour toutes les entreprises existantes
DO $$
DECLARE
  company_record RECORD;
BEGIN
  FOR company_record IN SELECT id FROM companies LOOP
    PERFORM create_default_departments_for_company(company_record.id);
  END LOOP;
END $$;

-- Créer un trigger pour ajouter automatiquement les départements lors de la création d'une nouvelle entreprise
CREATE OR REPLACE FUNCTION trigger_create_default_departments()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  PERFORM create_default_departments_for_company(NEW.id);
  RETURN NEW;
END;
$$;

-- Supprimer le trigger s'il existe déjà
DROP TRIGGER IF EXISTS on_company_created_add_departments ON companies;

-- Créer le trigger
CREATE TRIGGER on_company_created_add_departments
  AFTER INSERT ON companies
  FOR EACH ROW
  EXECUTE FUNCTION trigger_create_default_departments();
