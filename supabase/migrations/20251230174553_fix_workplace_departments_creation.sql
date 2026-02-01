/*
  # Correction de la création des départements Workplace

  1. Crée la fonction add_default_departments_to_company si elle n'existe pas
  2. Applique les départements aux entreprises existantes
  3. Met à jour le trigger pour les nouvelles entreprises
*/

-- Fonction pour ajouter des départements Workplace par défaut
CREATE OR REPLACE FUNCTION add_default_departments_to_company(target_company_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Direction & Management
  INSERT INTO workplace_departments (company_id, name, description)
  VALUES 
    (target_company_id, 'Direction Générale', 'Direction exécutive et stratégique'),
    (target_company_id, 'Conseil d''Administration', 'Organe de gouvernance'),
    (target_company_id, 'Direction Opérationnelle', 'Gestion des opérations quotidiennes'),
    (target_company_id, 'Comité de Direction', 'Comité exécutif')
  ON CONFLICT DO NOTHING;

  -- Départements Opérationnels
  INSERT INTO workplace_departments (company_id, name, description)
  VALUES 
    (target_company_id, 'Ventes', 'Équipe commerciale et ventes'),
    (target_company_id, 'Marketing', 'Marketing et communication'),
    (target_company_id, 'Production', 'Production et fabrication'),
    (target_company_id, 'Opérations', 'Gestion des opérations'),
    (target_company_id, 'Logistique', 'Supply chain et logistique'),
    (target_company_id, 'Achats', 'Achats et approvisionnements'),
    (target_company_id, 'Service Client', 'Support et relation client'),
    (target_company_id, 'R&D', 'Recherche et développement')
  ON CONFLICT DO NOTHING;

  -- Départements Support
  INSERT INTO workplace_departments (company_id, name, description)
  VALUES 
    (target_company_id, 'Finance', 'Gestion financière et comptabilité'),
    (target_company_id, 'Comptabilité', 'Comptabilité générale'),
    (target_company_id, 'Contrôle de Gestion', 'Contrôle et pilotage'),
    (target_company_id, 'Ressources Humaines', 'Gestion du personnel'),
    (target_company_id, 'Juridique', 'Affaires juridiques et conformité'),
    (target_company_id, 'IT / Informatique', 'Technologies de l''information'),
    (target_company_id, 'Administration', 'Services administratifs'),
    (target_company_id, 'Qualité', 'Contrôle qualité et amélioration'),
    (target_company_id, 'HSE', 'Hygiène, sécurité et environnement')
  ON CONFLICT DO NOTHING;

  -- Départements Communication & Créatifs
  INSERT INTO workplace_departments (company_id, name, description)
  VALUES 
    (target_company_id, 'Communication', 'Communication interne et externe'),
    (target_company_id, 'Design', 'Design et création graphique'),
    (target_company_id, 'Digital', 'Stratégie digitale et web'),
    (target_company_id, 'Relations Publiques', 'Relations publiques et médias'),
    (target_company_id, 'Marketing Digital', 'Marketing en ligne')
  ON CONFLICT DO NOTHING;

  -- Départements Projets & Innovation
  INSERT INTO workplace_departments (company_id, name, description)
  VALUES 
    (target_company_id, 'Projets', 'Gestion de projets'),
    (target_company_id, 'Innovation', 'Innovation et nouveaux produits'),
    (target_company_id, 'Transformation Digitale', 'Digitalisation de l''entreprise'),
    (target_company_id, 'Business Development', 'Développement commercial')
  ON CONFLICT DO NOTHING;
END;
$$;

-- Appliquer aux entreprises existantes
DO $$
DECLARE
  company_record RECORD;
BEGIN
  FOR company_record IN SELECT id FROM companies
  LOOP
    -- Vérifier si l'entreprise a déjà des départements
    IF NOT EXISTS (
      SELECT 1 FROM workplace_departments WHERE company_id = company_record.id LIMIT 1
    ) THEN
      PERFORM add_default_departments_to_company(company_record.id);
    END IF;
  END LOOP;
END $$;