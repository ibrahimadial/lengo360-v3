/*
  # Insert Default Skills

  1. Changes
    - Insert predefined skills for all companies
    - Categories: Technique, Soft Skills, Management, Commercial, Créativité, Langues, Outils & Logiciels

  2. Notes
    - These skills will be available to all companies
    - Companies can add their own custom skills
    - Skills are organized by category for easy management
*/

-- Insert default skills for each company
-- These will be inserted with company_id from existing companies

DO $$
DECLARE
  company_record RECORD;
BEGIN
  -- Loop through all companies
  FOR company_record IN SELECT id FROM companies LOOP
    
    -- Technique
    INSERT INTO skills (company_id, name, category, description) VALUES
    (company_record.id, 'Développement Web', 'Technique', 'HTML, CSS, JavaScript, React, Vue, Angular'),
    (company_record.id, 'Développement Mobile', 'Technique', 'iOS, Android, React Native, Flutter'),
    (company_record.id, 'Développement Backend', 'Technique', 'Node.js, Python, Java, PHP, .NET'),
    (company_record.id, 'Base de données', 'Technique', 'SQL, NoSQL, PostgreSQL, MongoDB'),
    (company_record.id, 'DevOps', 'Technique', 'Docker, Kubernetes, CI/CD, AWS, Azure'),
    (company_record.id, 'Design UX/UI', 'Technique', 'Figma, Adobe XD, Sketch, Prototypage'),
    (company_record.id, 'Cybersécurité', 'Technique', 'Sécurité informatique, Pentesting'),
    (company_record.id, 'Data Science', 'Technique', 'Python, R, Machine Learning, IA'),
    
    -- Soft Skills
    (company_record.id, 'Communication', 'Soft Skills', 'Communication verbale et écrite efficace'),
    (company_record.id, 'Travail d''équipe', 'Soft Skills', 'Collaboration et coopération'),
    (company_record.id, 'Leadership', 'Soft Skills', 'Capacité à diriger et motiver'),
    (company_record.id, 'Résolution de problèmes', 'Soft Skills', 'Analyse et résolution créative'),
    (company_record.id, 'Gestion du temps', 'Soft Skills', 'Organisation et priorisation'),
    (company_record.id, 'Adaptabilité', 'Soft Skills', 'Flexibilité et agilité'),
    (company_record.id, 'Créativité', 'Soft Skills', 'Pensée créative et innovation'),
    (company_record.id, 'Intelligence émotionnelle', 'Soft Skills', 'Empathie et gestion des émotions'),
    
    -- Management
    (company_record.id, 'Gestion de Projet', 'Management', 'Scrum, Agile, Waterfall'),
    (company_record.id, 'Management d''équipe', 'Management', 'Encadrement et développement d''équipe'),
    (company_record.id, 'Gestion budgétaire', 'Management', 'Budget, coûts, rentabilité'),
    (company_record.id, 'Planification stratégique', 'Management', 'Vision, stratégie, objectifs'),
    (company_record.id, 'Gestion du changement', 'Management', 'Conduite du changement organisationnel'),
    
    -- Commercial
    (company_record.id, 'Vente', 'Commercial', 'Techniques de vente et négociation'),
    (company_record.id, 'Prospection', 'Commercial', 'Recherche et qualification de leads'),
    (company_record.id, 'Négociation', 'Commercial', 'Négociation commerciale et closing'),
    (company_record.id, 'Relation client', 'Commercial', 'Service client et fidélisation'),
    (company_record.id, 'Marketing Digital', 'Commercial', 'SEO, SEM, Social Media, Content Marketing'),
    
    -- Créativité
    (company_record.id, 'Design Graphique', 'Créativité', 'Photoshop, Illustrator, InDesign'),
    (company_record.id, 'Création de contenu', 'Créativité', 'Rédaction, storytelling, copywriting'),
    (company_record.id, 'Vidéo et Montage', 'Créativité', 'Premiere Pro, After Effects'),
    (company_record.id, 'Photographie', 'Créativité', 'Photo professionnelle et retouche'),
    
    -- Langues
    (company_record.id, 'Français', 'Langues', 'Langue française'),
    (company_record.id, 'Anglais', 'Langues', 'Langue anglaise'),
    (company_record.id, 'Espagnol', 'Langues', 'Langue espagnole'),
    (company_record.id, 'Arabe', 'Langues', 'Langue arabe'),
    (company_record.id, 'Wolof', 'Langues', 'Langue wolof'),
    
    -- Outils & Logiciels
    (company_record.id, 'Microsoft Office', 'Outils & Logiciels', 'Word, Excel, PowerPoint, Outlook'),
    (company_record.id, 'Google Workspace', 'Outils & Logiciels', 'Docs, Sheets, Slides, Drive'),
    (company_record.id, 'Comptabilité', 'Outils & Logiciels', 'Sage, Ciel, QuickBooks'),
    (company_record.id, 'CRM', 'Outils & Logiciels', 'Salesforce, HubSpot, Zoho'),
    (company_record.id, 'ERP', 'Outils & Logiciels', 'SAP, Oracle, Odoo');
    
  END LOOP;
END $$;