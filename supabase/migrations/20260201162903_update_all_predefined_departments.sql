/*
  # Mettre à jour avec tous les départements prédéfinis (40 départements)

  1. Départements de base (14)
    - Direction Générale, RH, Comptabilité/Finance, Commercial/Ventes
    - Marketing, Production, Achats, Logistique
    - Informatique/IT, Service Client, R&D, Qualité
    - Administration, Juridique

  2. Départements supplémentaires (26)
    - Communication, Relations Publiques, Sécurité, Maintenance
    - Audit Interne, Contrôle de Gestion, Formation, HSE
    - Export/Import, Gestion de Projets, Innovation, Support Technique
    - Relations Clients, Développement Commercial, E-commerce
    - Data/Analytics, Design/Créatif, Conformité, Trésorerie
    - Fiscalité, Réception/Accueil, Méthodes, Planning
    - Bureau d'Études, SAV, Expédition, Réception Marchandises
    - Paie, Facturation, Contentieux

  3. Notes
    - Mise à jour de la fonction existante
    - Application automatique pour toutes les entreprises
*/

-- Mettre à jour la fonction avec tous les départements
CREATE OR REPLACE FUNCTION create_default_departments_for_company(company_uuid uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Insérer tous les départements prédéfinis (40 départements)
  INSERT INTO departments (company_id, name, description, is_default, active)
  VALUES
    -- Départements de base (14)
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
    (company_uuid, 'Juridique', 'Affaires juridiques et conformité', true, true),
    
    -- Départements supplémentaires (26)
    (company_uuid, 'Communication', 'Communication interne et externe', true, true),
    (company_uuid, 'Relations Publiques', 'Gestion des relations publiques et médias', true, true),
    (company_uuid, 'Sécurité', 'Sécurité des biens et des personnes', true, true),
    (company_uuid, 'Maintenance', 'Maintenance des équipements et infrastructures', true, true),
    (company_uuid, 'Audit Interne', 'Audit et contrôle interne', true, true),
    (company_uuid, 'Contrôle de Gestion', 'Analyse et pilotage de la performance', true, true),
    (company_uuid, 'Formation', 'Formation et développement des compétences', true, true),
    (company_uuid, 'HSE', 'Hygiène, Sécurité et Environnement', true, true),
    (company_uuid, 'Export/Import', 'Commerce international', true, true),
    (company_uuid, 'Gestion de Projets', 'Coordination et gestion de projets', true, true),
    (company_uuid, 'Innovation', 'Innovation et transformation digitale', true, true),
    (company_uuid, 'Support Technique', 'Support et assistance technique', true, true),
    (company_uuid, 'Relations Clients', 'Gestion de la relation client (CRM)', true, true),
    (company_uuid, 'Développement Commercial', 'Développement business et partenariats', true, true),
    (company_uuid, 'E-commerce', 'Ventes en ligne et marketing digital', true, true),
    (company_uuid, 'Data/Analytics', 'Analyse de données et business intelligence', true, true),
    (company_uuid, 'Design/Créatif', 'Design graphique et création', true, true),
    (company_uuid, 'Conformité', 'Conformité réglementaire et normes', true, true),
    (company_uuid, 'Trésorerie', 'Gestion de trésorerie et flux financiers', true, true),
    (company_uuid, 'Fiscalité', 'Gestion fiscale et optimisation', true, true),
    (company_uuid, 'Réception/Accueil', 'Accueil et standard téléphonique', true, true),
    (company_uuid, 'Méthodes', 'Méthodes et amélioration continue', true, true),
    (company_uuid, 'Planning', 'Planification et ordonnancement', true, true),
    (company_uuid, 'Bureau d''Études', 'Conception et études techniques', true, true),
    (company_uuid, 'SAV', 'Service après-vente', true, true),
    (company_uuid, 'Expédition', 'Expédition et livraison', true, true),
    (company_uuid, 'Réception Marchandises', 'Réception et contrôle des marchandises', true, true),
    (company_uuid, 'Paie', 'Gestion de la paie', true, true),
    (company_uuid, 'Facturation', 'Facturation et recouvrement', true, true),
    (company_uuid, 'Contentieux', 'Gestion des litiges et contentieux', true, true)
  ON CONFLICT (company_id, name) DO NOTHING;
END;
$$;

-- Appliquer les nouveaux départements à toutes les entreprises existantes
DO $$
DECLARE
  company_record RECORD;
BEGIN
  FOR company_record IN SELECT id FROM companies LOOP
    PERFORM create_default_departments_for_company(company_record.id);
  END LOOP;
END $$;
