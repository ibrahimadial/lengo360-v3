/*
  # Unification des départements - Correction
  
  Fusionne les départements en mettant à jour profiles.department_id (et non employees.department_id)
*/

-- Supprimer les anciens triggers
DROP TRIGGER IF EXISTS on_company_created_add_departments ON companies;
DROP TRIGGER IF EXISTS create_org_structure_on_company_insert ON companies;
DROP FUNCTION IF EXISTS create_default_departments_for_company(uuid);
DROP FUNCTION IF EXISTS trigger_create_default_departments();
DROP FUNCTION IF EXISTS create_default_departments(uuid);
DROP FUNCTION IF EXISTS trigger_create_default_org_structure();

-- Fonction unifiée pour les 14 départements standards
CREATE OR REPLACE FUNCTION create_unified_default_departments(company_uuid uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  INSERT INTO departments (company_id, name, description, is_default, active)
  VALUES
    (company_uuid, 'Direction Générale', 'Direction et stratégie de l''entreprise', true, true),
    (company_uuid, 'Ressources Humaines', 'Gestion du personnel et recrutement', true, true),
    (company_uuid, 'Comptabilité et Finance', 'Gestion financière et comptable', true, true),
    (company_uuid, 'Commercial et Ventes', 'Équipe commerciale et développement des ventes', true, true),
    (company_uuid, 'Marketing et Communication', 'Marketing, communication et promotion', true, true),
    (company_uuid, 'Production et Opérations', 'Production, fabrication et opérations', true, true),
    (company_uuid, 'Achats et Approvisionnement', 'Gestion des achats et approvisionnements', true, true),
    (company_uuid, 'Logistique et Distribution', 'Logistique, stockage et distribution', true, true),
    (company_uuid, 'Informatique et Systèmes', 'Système d''information et support technique', true, true),
    (company_uuid, 'Service Client', 'Service après-vente et support client', true, true),
    (company_uuid, 'Recherche et Développement', 'Innovation et développement produits', true, true),
    (company_uuid, 'Qualité et Normes', 'Contrôle qualité et conformité aux normes', true, true),
    (company_uuid, 'Administration Générale', 'Services administratifs et support', true, true),
    (company_uuid, 'Juridique et Conformité', 'Affaires juridiques et conformité réglementaire', true, true)
  ON CONFLICT (company_id, name) DO NOTHING;
END;
$$;

-- Trigger pour nouvelles entreprises
CREATE OR REPLACE FUNCTION trigger_create_unified_departments()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  PERFORM create_unified_default_departments(NEW.id);
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_company_created_create_unified_departments
  AFTER INSERT ON companies
  FOR EACH ROW
  EXECUTE FUNCTION trigger_create_unified_departments();

-- Fonction helper pour fusionner des départements (mise à jour: profiles au lieu de employees)
CREATE OR REPLACE FUNCTION merge_departments(
  p_company_id uuid,
  p_target_name text,
  p_target_desc text,
  p_source_names text[]
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_target_id uuid;
  v_source_id uuid;
BEGIN
  -- Trouver ou créer le département cible
  SELECT id INTO v_target_id
  FROM departments
  WHERE company_id = p_company_id AND name = p_target_name
  LIMIT 1;

  IF v_target_id IS NULL THEN
    -- Prendre le premier département source et le renommer
    SELECT id INTO v_target_id
    FROM departments
    WHERE company_id = p_company_id AND name = ANY(p_source_names)
    ORDER BY created_at ASC
    LIMIT 1;

    IF v_target_id IS NOT NULL THEN
      UPDATE departments
      SET name = p_target_name, description = p_target_desc
      WHERE id = v_target_id;
    END IF;
  END IF;

  -- Fusionner tous les départements sources vers la cible
  IF v_target_id IS NOT NULL THEN
    FOR v_source_id IN
      SELECT id
      FROM departments
      WHERE company_id = p_company_id
      AND name = ANY(p_source_names)
      AND id != v_target_id
    LOOP
      -- Mettre à jour profiles.department_id au lieu de employees.department_id
      UPDATE profiles
      SET department_id = v_target_id
      WHERE department_id = v_source_id AND company_id = p_company_id;

      DELETE FROM departments WHERE id = v_source_id;
    END LOOP;
  END IF;
END;
$$;

-- Appliquer les fusions pour chaque entreprise
DO $$
DECLARE
  company_rec RECORD;
BEGIN
  FOR company_rec IN SELECT id FROM companies LOOP

    -- Commercial et Ventes
    PERFORM merge_departments(
      company_rec.id,
      'Commercial et Ventes',
      'Équipe commerciale et développement des ventes',
      ARRAY['Commercial', 'Commercial / Ventes', 'Commercial/Ventes', 'Ventes', 'Développement Commercial', 'E-commerce', 'Export/Import']
    );

    -- Comptabilité et Finance
    PERFORM merge_departments(
      company_rec.id,
      'Comptabilité et Finance',
      'Gestion financière et comptable',
      ARRAY['Comptabilité / Finance', 'Comptabilité/Finance', 'Finance', 'Facturation', 'Trésorerie', 'Fiscalité', 'Contrôle de Gestion']
    );

    -- Marketing et Communication
    PERFORM merge_departments(
      company_rec.id,
      'Marketing et Communication',
      'Marketing, communication et promotion',
      ARRAY['Marketing', 'Marketing / Communication', 'Communication', 'Relations Publiques']
    );

    -- Production et Opérations
    PERFORM merge_departments(
      company_rec.id,
      'Production et Opérations',
      'Production, fabrication et opérations',
      ARRAY['Production', 'Production / Opérations', 'Méthodes', 'Maintenance', 'Planning']
    );

    -- Informatique et Systèmes
    PERFORM merge_departments(
      company_rec.id,
      'Informatique et Systèmes',
      'Système d''information et support technique',
      ARRAY['IT', 'Informatique/IT', 'IT / Système d''Information', 'Support Technique', 'Data/Analytics', 'Design/Créatif']
    );

    -- Achats et Approvisionnement
    PERFORM merge_departments(
      company_rec.id,
      'Achats et Approvisionnement',
      'Gestion des achats et approvisionnements',
      ARRAY['Achats', 'Logistique / Achats']
    );

    -- Logistique et Distribution
    PERFORM merge_departments(
      company_rec.id,
      'Logistique et Distribution',
      'Logistique, stockage et distribution',
      ARRAY['Logistique', 'Expédition', 'Réception Marchandises']
    );

    -- Administration Générale
    PERFORM merge_departments(
      company_rec.id,
      'Administration Générale',
      'Services administratifs et support',
      ARRAY['Administration', 'Réception/Accueil', 'Paie', 'Formation']
    );

    -- Juridique et Conformité
    PERFORM merge_departments(
      company_rec.id,
      'Juridique et Conformité',
      'Affaires juridiques et conformité réglementaire',
      ARRAY['Juridique', 'Conformité', 'Contentieux']
    );

    -- Qualité et Normes
    PERFORM merge_departments(
      company_rec.id,
      'Qualité et Normes',
      'Contrôle qualité et conformité aux normes',
      ARRAY['Qualité', 'HSE', 'Audit Interne', 'Sécurité']
    );

    -- Recherche et Développement
    PERFORM merge_departments(
      company_rec.id,
      'Recherche et Développement',
      'Innovation et développement produits',
      ARRAY['Recherche & Développement', 'Innovation', 'Bureau d''Études', 'Gestion de Projets']
    );

    -- Service Client
    PERFORM merge_departments(
      company_rec.id,
      'Service Client',
      'Service après-vente et support client',
      ARRAY['Service Client', 'SAV', 'Relations Clients']
    );

    -- Ajouter les départements standards manquants
    PERFORM create_unified_default_departments(company_rec.id);

  END LOOP;
END $$;
