/*
  # Ajout de compétences prédéfinies et départements Workplace enrichis

  1. Compétences Prédéfinies
    - Compétences techniques (Développement, Design, Infrastructure)
    - Compétences métier (Vente, Marketing, Finance, RH, Juridique)
    - Compétences transversales (Gestion de projet, Communication, Langues)
    
  2. Départements Workplace
    - Direction & Management
    - Départements opérationnels
    - Départements support
    - Départements créatifs

  3. Notes
    - Insertion conditionnelle (si la compagnie existe)
    - Compétences actives par défaut
*/

-- Fonction pour ajouter des compétences par défaut pour chaque entreprise
CREATE OR REPLACE FUNCTION add_default_skills_to_company(target_company_id uuid)
RETURNS void
LANGUAGE plpgsql
AS $$
BEGIN
  -- Compétences Techniques - Développement
  INSERT INTO skills (company_id, name, category, description, is_active)
  VALUES 
    (target_company_id, 'JavaScript', 'Développement', 'Langage de programmation web', true),
    (target_company_id, 'Python', 'Développement', 'Langage de programmation polyvalent', true),
    (target_company_id, 'Java', 'Développement', 'Langage de programmation orienté objet', true),
    (target_company_id, 'React', 'Développement', 'Framework JavaScript pour interfaces', true),
    (target_company_id, 'Node.js', 'Développement', 'Environnement JavaScript côté serveur', true),
    (target_company_id, 'SQL', 'Développement', 'Langage de requête de bases de données', true),
    (target_company_id, 'Git', 'Développement', 'Système de contrôle de version', true),
    (target_company_id, 'Docker', 'Développement', 'Containerisation d''applications', true),
    (target_company_id, 'API REST', 'Développement', 'Architecture d''API web', true),
    (target_company_id, 'PHP', 'Développement', 'Langage de programmation web', true),
    (target_company_id, 'C#', 'Développement', 'Langage Microsoft .NET', true),
    (target_company_id, 'TypeScript', 'Développement', 'JavaScript avec typage statique', true)
  ON CONFLICT DO NOTHING;

  -- Compétences Techniques - Design & Créativité
  INSERT INTO skills (company_id, name, category, description, is_active)
  VALUES 
    (target_company_id, 'Adobe Photoshop', 'Design', 'Retouche et création d''images', true),
    (target_company_id, 'Adobe Illustrator', 'Design', 'Création graphique vectorielle', true),
    (target_company_id, 'Figma', 'Design', 'Outil de design UI/UX collaboratif', true),
    (target_company_id, 'Adobe XD', 'Design', 'Design d''expérience utilisateur', true),
    (target_company_id, 'UI/UX Design', 'Design', 'Design d''interfaces utilisateur', true),
    (target_company_id, 'Canva', 'Design', 'Outil de design graphique simplifié', true),
    (target_company_id, 'After Effects', 'Design', 'Animation et effets visuels', true),
    (target_company_id, 'Premiere Pro', 'Design', 'Montage vidéo professionnel', true),
    (target_company_id, 'InDesign', 'Design', 'Mise en page et publication', true)
  ON CONFLICT DO NOTHING;

  -- Compétences Techniques - Infrastructure & Systèmes
  INSERT INTO skills (company_id, name, category, description, is_active)
  VALUES 
    (target_company_id, 'AWS', 'Infrastructure', 'Services cloud Amazon', true),
    (target_company_id, 'Azure', 'Infrastructure', 'Services cloud Microsoft', true),
    (target_company_id, 'Linux', 'Infrastructure', 'Système d''exploitation', true),
    (target_company_id, 'Windows Server', 'Infrastructure', 'Serveurs Windows', true),
    (target_company_id, 'Kubernetes', 'Infrastructure', 'Orchestration de conteneurs', true),
    (target_company_id, 'Cybersécurité', 'Infrastructure', 'Sécurité informatique', true),
    (target_company_id, 'Réseau', 'Infrastructure', 'Administration réseau', true),
    (target_company_id, 'DevOps', 'Infrastructure', 'Pratiques Dev et Ops', true)
  ON CONFLICT DO NOTHING;

  -- Compétences Métier - Vente & Commerce
  INSERT INTO skills (company_id, name, category, description, is_active)
  VALUES 
    (target_company_id, 'Prospection commerciale', 'Vente', 'Recherche de nouveaux clients', true),
    (target_company_id, 'Négociation', 'Vente', 'Techniques de négociation', true),
    (target_company_id, 'CRM', 'Vente', 'Gestion de la relation client', true),
    (target_company_id, 'Vente B2B', 'Vente', 'Vente aux entreprises', true),
    (target_company_id, 'Vente B2C', 'Vente', 'Vente aux particuliers', true),
    (target_company_id, 'E-commerce', 'Vente', 'Commerce électronique', true),
    (target_company_id, 'Closing', 'Vente', 'Finalisation de ventes', true)
  ON CONFLICT DO NOTHING;

  -- Compétences Métier - Marketing & Communication
  INSERT INTO skills (company_id, name, category, description, is_active)
  VALUES 
    (target_company_id, 'Marketing Digital', 'Marketing', 'Stratégies marketing en ligne', true),
    (target_company_id, 'SEO', 'Marketing', 'Optimisation pour moteurs de recherche', true),
    (target_company_id, 'Google Ads', 'Marketing', 'Publicité Google', true),
    (target_company_id, 'Facebook Ads', 'Marketing', 'Publicité sur réseaux sociaux', true),
    (target_company_id, 'Content Marketing', 'Marketing', 'Marketing de contenu', true),
    (target_company_id, 'Email Marketing', 'Marketing', 'Campagnes emailing', true),
    (target_company_id, 'Social Media', 'Marketing', 'Gestion réseaux sociaux', true),
    (target_company_id, 'Community Management', 'Marketing', 'Animation de communautés', true),
    (target_company_id, 'Copywriting', 'Marketing', 'Rédaction publicitaire', true),
    (target_company_id, 'Brand Management', 'Marketing', 'Gestion de marque', true)
  ON CONFLICT DO NOTHING;

  -- Compétences Métier - Finance & Comptabilité
  INSERT INTO skills (company_id, name, category, description, is_active)
  VALUES 
    (target_company_id, 'Comptabilité générale', 'Finance', 'Tenue de comptabilité', true),
    (target_company_id, 'Analyse financière', 'Finance', 'Analyse de données financières', true),
    (target_company_id, 'Contrôle de gestion', 'Finance', 'Pilotage de la performance', true),
    (target_company_id, 'Fiscalité', 'Finance', 'Gestion fiscale', true),
    (target_company_id, 'Audit', 'Finance', 'Contrôle et audit', true),
    (target_company_id, 'Budget', 'Finance', 'Gestion budgétaire', true),
    (target_company_id, 'Excel avancé', 'Finance', 'Maîtrise Excel niveau expert', true),
    (target_company_id, 'SAP', 'Finance', 'ERP SAP', true),
    (target_company_id, 'SYSCOHADA', 'Finance', 'Normes comptables africaines', true)
  ON CONFLICT DO NOTHING;

  -- Compétences Métier - Ressources Humaines
  INSERT INTO skills (company_id, name, category, description, is_active)
  VALUES 
    (target_company_id, 'Recrutement', 'RH', 'Processus de recrutement', true),
    (target_company_id, 'Formation', 'RH', 'Formation et développement', true),
    (target_company_id, 'Gestion de la paie', 'RH', 'Administration paie', true),
    (target_company_id, 'GPEC', 'RH', 'Gestion prévisionnelle des emplois', true),
    (target_company_id, 'Droit du travail', 'RH', 'Législation du travail', true),
    (target_company_id, 'Talent Management', 'RH', 'Gestion des talents', true),
    (target_company_id, 'Onboarding', 'RH', 'Intégration nouveaux employés', true)
  ON CONFLICT DO NOTHING;

  -- Compétences Métier - Juridique
  INSERT INTO skills (company_id, name, category, description, is_active)
  VALUES 
    (target_company_id, 'Droit des contrats', 'Juridique', 'Rédaction de contrats', true),
    (target_company_id, 'Droit des sociétés', 'Juridique', 'Droit commercial', true),
    (target_company_id, 'Propriété intellectuelle', 'Juridique', 'Protection PI', true),
    (target_company_id, 'Conformité', 'Juridique', 'Conformité réglementaire', true),
    (target_company_id, 'RGPD', 'Juridique', 'Protection des données', true)
  ON CONFLICT DO NOTHING;

  -- Compétences Transversales - Gestion de projet
  INSERT INTO skills (company_id, name, category, description, is_active)
  VALUES 
    (target_company_id, 'Gestion de projet', 'Transversal', 'Pilotage de projets', true),
    (target_company_id, 'Agile/Scrum', 'Transversal', 'Méthodes agiles', true),
    (target_company_id, 'JIRA', 'Transversal', 'Outil de gestion de projet', true),
    (target_company_id, 'Trello', 'Transversal', 'Organisation et planification', true),
    (target_company_id, 'Microsoft Project', 'Transversal', 'Planification de projets', true),
    (target_company_id, 'Lean Management', 'Transversal', 'Optimisation des processus', true)
  ON CONFLICT DO NOTHING;

  -- Compétences Transversales - Communication & Collaboration
  INSERT INTO skills (company_id, name, category, description, is_active)
  VALUES 
    (target_company_id, 'Communication', 'Transversal', 'Communication interpersonnelle', true),
    (target_company_id, 'Présentation', 'Transversal', 'Prise de parole en public', true),
    (target_company_id, 'Travail d''équipe', 'Transversal', 'Collaboration en équipe', true),
    (target_company_id, 'Leadership', 'Transversal', 'Direction d''équipes', true),
    (target_company_id, 'Gestion du temps', 'Transversal', 'Organisation personnelle', true),
    (target_company_id, 'Résolution de problèmes', 'Transversal', 'Analyse et résolution', true),
    (target_company_id, 'Coaching', 'Transversal', 'Accompagnement professionnel', true)
  ON CONFLICT DO NOTHING;

  -- Compétences Linguistiques
  INSERT INTO skills (company_id, name, category, description, is_active)
  VALUES 
    (target_company_id, 'Français', 'Langues', 'Langue française', true),
    (target_company_id, 'Anglais', 'Langues', 'Langue anglaise', true),
    (target_company_id, 'Espagnol', 'Langues', 'Langue espagnole', true),
    (target_company_id, 'Arabe', 'Langues', 'Langue arabe', true),
    (target_company_id, 'Chinois', 'Langues', 'Langue chinoise', true),
    (target_company_id, 'Allemand', 'Langues', 'Langue allemande', true),
    (target_company_id, 'Portugais', 'Langues', 'Langue portugaise', true)
  ON CONFLICT DO NOTHING;

  -- Compétences Bureautiques
  INSERT INTO skills (company_id, name, category, description, is_active)
  VALUES 
    (target_company_id, 'Microsoft Office', 'Bureautique', 'Suite Office Microsoft', true),
    (target_company_id, 'Excel', 'Bureautique', 'Tableur Excel', true),
    (target_company_id, 'Word', 'Bureautique', 'Traitement de texte', true),
    (target_company_id, 'PowerPoint', 'Bureautique', 'Présentations', true),
    (target_company_id, 'Google Workspace', 'Bureautique', 'Suite Google', true),
    (target_company_id, 'Slack', 'Bureautique', 'Communication d''équipe', true),
    (target_company_id, 'Zoom', 'Bureautique', 'Visioconférence', true)
  ON CONFLICT DO NOTHING;
END;
$$;

-- Fonction pour ajouter des départements Workplace par défaut
CREATE OR REPLACE FUNCTION add_default_departments_to_company(target_company_id uuid)
RETURNS void
LANGUAGE plpgsql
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

-- Appliquer les compétences et départements aux entreprises existantes
DO $$
DECLARE
  company_record RECORD;
BEGIN
  FOR company_record IN SELECT id FROM companies
  LOOP
    -- Vérifier si l'entreprise a déjà des compétences
    IF NOT EXISTS (
      SELECT 1 FROM skills WHERE company_id = company_record.id LIMIT 1
    ) THEN
      PERFORM add_default_skills_to_company(company_record.id);
    END IF;

    -- Vérifier si l'entreprise a déjà des départements
    IF NOT EXISTS (
      SELECT 1 FROM workplace_departments WHERE company_id = company_record.id LIMIT 1
    ) THEN
      PERFORM add_default_departments_to_company(company_record.id);
    END IF;
  END LOOP;
END $$;

-- Créer un trigger pour ajouter automatiquement les compétences et départements aux nouvelles entreprises
CREATE OR REPLACE FUNCTION add_defaults_to_new_company()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Ajouter les compétences par défaut
  PERFORM add_default_skills_to_company(NEW.id);
  
  -- Ajouter les départements par défaut
  PERFORM add_default_departments_to_company(NEW.id);
  
  RETURN NEW;
END;
$$;

-- Supprimer le trigger s'il existe déjà
DROP TRIGGER IF EXISTS trigger_add_defaults_to_new_company ON companies;

-- Créer le trigger
CREATE TRIGGER trigger_add_defaults_to_new_company
  AFTER INSERT ON companies
  FOR EACH ROW
  EXECUTE FUNCTION add_defaults_to_new_company();
