/*
  # Correction de l'assignation des compétences aux entreprises (schéma correct)

  1. Recrée la fonction add_default_skills_to_company avec le bon schéma
  2. Supprime les compétences sans company_id
  3. Crée les compétences pour toutes les entreprises existantes
*/

-- Fonction pour ajouter des compétences par défaut pour chaque entreprise
CREATE OR REPLACE FUNCTION add_default_skills_to_company(target_company_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Compétences Techniques - Développement
  INSERT INTO skills (company_id, name, category, description, is_global)
  VALUES 
    (target_company_id, 'JavaScript', 'Développement', 'Langage de programmation web', false),
    (target_company_id, 'Python', 'Développement', 'Langage de programmation polyvalent', false),
    (target_company_id, 'React', 'Développement', 'Framework JavaScript pour interfaces', false),
    (target_company_id, 'Node.js', 'Développement', 'Environnement JavaScript côté serveur', false),
    (target_company_id, 'SQL', 'Développement', 'Langage de requête de bases de données', false),
    (target_company_id, 'Git', 'Développement', 'Système de contrôle de version', false)
  ON CONFLICT DO NOTHING;

  -- Compétences Métier - Vente & Commerce
  INSERT INTO skills (company_id, name, category, description, is_global)
  VALUES 
    (target_company_id, 'Prospection commerciale', 'Vente', 'Recherche de nouveaux clients', false),
    (target_company_id, 'Négociation', 'Vente', 'Techniques de négociation', false),
    (target_company_id, 'CRM', 'Vente', 'Gestion de la relation client', false),
    (target_company_id, 'Vente B2B', 'Vente', 'Vente aux entreprises', false),
    (target_company_id, 'E-commerce', 'Vente', 'Commerce électronique', false)
  ON CONFLICT DO NOTHING;

  -- Compétences Métier - Marketing & Communication
  INSERT INTO skills (company_id, name, category, description, is_global)
  VALUES 
    (target_company_id, 'Marketing Digital', 'Marketing', 'Stratégies marketing en ligne', false),
    (target_company_id, 'SEO', 'Marketing', 'Optimisation pour moteurs de recherche', false),
    (target_company_id, 'Social Media', 'Marketing', 'Gestion réseaux sociaux', false),
    (target_company_id, 'Content Marketing', 'Marketing', 'Marketing de contenu', false),
    (target_company_id, 'Email Marketing', 'Marketing', 'Campagnes emailing', false)
  ON CONFLICT DO NOTHING;

  -- Compétences Métier - Finance & Comptabilité
  INSERT INTO skills (company_id, name, category, description, is_global)
  VALUES 
    (target_company_id, 'Comptabilité générale', 'Finance', 'Tenue de comptabilité', false),
    (target_company_id, 'Analyse financière', 'Finance', 'Analyse de données financières', false),
    (target_company_id, 'Contrôle de gestion', 'Finance', 'Pilotage de la performance', false),
    (target_company_id, 'Fiscalité', 'Finance', 'Gestion fiscale', false),
    (target_company_id, 'Budget', 'Finance', 'Gestion budgétaire', false),
    (target_company_id, 'Excel avancé', 'Finance', 'Maîtrise Excel niveau expert', false)
  ON CONFLICT DO NOTHING;

  -- Compétences Métier - Ressources Humaines
  INSERT INTO skills (company_id, name, category, description, is_global)
  VALUES 
    (target_company_id, 'Recrutement', 'RH', 'Processus de recrutement', false),
    (target_company_id, 'Formation', 'RH', 'Formation et développement', false),
    (target_company_id, 'Gestion de la paie', 'RH', 'Administration paie', false),
    (target_company_id, 'Droit du travail', 'RH', 'Législation du travail', false)
  ON CONFLICT DO NOTHING;

  -- Compétences Transversales
  INSERT INTO skills (company_id, name, category, description, is_global)
  VALUES 
    (target_company_id, 'Gestion de projet', 'Transversal', 'Pilotage de projets', false),
    (target_company_id, 'Communication', 'Transversal', 'Communication interpersonnelle', false),
    (target_company_id, 'Leadership', 'Transversal', 'Direction d''équipes', false),
    (target_company_id, 'Travail d''équipe', 'Transversal', 'Collaboration en équipe', false)
  ON CONFLICT DO NOTHING;

  -- Compétences Linguistiques
  INSERT INTO skills (company_id, name, category, description, is_global)
  VALUES 
    (target_company_id, 'Français', 'Langues', 'Langue française', false),
    (target_company_id, 'Anglais', 'Langues', 'Langue anglaise', false),
    (target_company_id, 'Espagnol', 'Langues', 'Langue espagnole', false),
    (target_company_id, 'Arabe', 'Langues', 'Langue arabe', false)
  ON CONFLICT DO NOTHING;

  -- Compétences Bureautiques
  INSERT INTO skills (company_id, name, category, description, is_global)
  VALUES 
    (target_company_id, 'Microsoft Office', 'Bureautique', 'Suite Office Microsoft', false),
    (target_company_id, 'Excel', 'Bureautique', 'Tableur Excel', false),
    (target_company_id, 'Word', 'Bureautique', 'Traitement de texte', false),
    (target_company_id, 'PowerPoint', 'Bureautique', 'Présentations', false),
    (target_company_id, 'Google Workspace', 'Bureautique', 'Suite Google', false)
  ON CONFLICT DO NOTHING;
END;
$$;

-- Supprimer les compétences avec company_id null
DELETE FROM skills WHERE company_id IS NULL;

-- Appliquer aux entreprises existantes
DO $$
DECLARE
  company_record RECORD;
BEGIN
  FOR company_record IN SELECT id FROM companies WHERE id != '00000000-0000-0000-0000-000000000000'::uuid
  LOOP
    -- Vérifier si l'entreprise a déjà des compétences
    IF NOT EXISTS (
      SELECT 1 FROM skills WHERE company_id = company_record.id LIMIT 1
    ) THEN
      PERFORM add_default_skills_to_company(company_record.id);
    END IF;
  END LOOP;
END $$;