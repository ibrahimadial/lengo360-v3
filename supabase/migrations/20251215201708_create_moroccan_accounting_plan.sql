/*
  # Plan Comptable Général Marocain (PCGM)
  
  Ce système implémente la comptabilité conforme au Plan Comptable Général Marocain.
  
  ## 1. Nouvelle fonction
  
  ### `insert_moroccan_accounts` - Insère le plan comptable marocain
  - Contient tous les comptes principaux du PCGM
  - Organisé en 8 classes selon le référentiel marocain :
    * Classe 1 : Comptes de financement permanent
    * Classe 2 : Comptes d'actif immobilisé
    * Classe 3 : Comptes d'actif circulant (hors trésorerie)
    * Classe 4 : Comptes de passif circulant (hors trésorerie)
    * Classe 5 : Comptes de trésorerie
    * Classe 6 : Comptes de charges
    * Classe 7 : Comptes de produits
    * Classe 8 : Comptes de résultats
  
  ### `insert_accounting_plan_by_country` - Fonction wrapper intelligente
  - Détecte le pays de l'entreprise
  - Appelle la fonction appropriée selon le pays
  - Maroc → Plan comptable marocain
  - Autres pays → SYSCOHADA
  
  ## 2. Utilisation
  - Lors de l'initialisation de la comptabilité, appeler `insert_accounting_plan_by_country`
  - La fonction choisira automatiquement le bon plan comptable
*/

-- Fonction d'insertion du plan comptable marocain
CREATE OR REPLACE FUNCTION insert_moroccan_accounts(p_company_id uuid)
RETURNS void AS $$
BEGIN
  -- CLASSE 1 : COMPTES DE FINANCEMENT PERMANENT
  INSERT INTO accounting_plan (company_id, account_number, account_name, account_class, account_type, is_system) VALUES
  (p_company_id, '11', 'CAPITAUX PROPRES', 1, 'equity', true),
  (p_company_id, '111', 'Capital social ou personnel', 1, 'equity', true),
  (p_company_id, '1111', 'Capital social', 1, 'equity', true),
  (p_company_id, '1112', 'Fonds de dotation', 1, 'equity', true),
  (p_company_id, '112', 'Primes d''émission, de fusion et d''apport', 1, 'equity', true),
  (p_company_id, '113', 'Écarts de réévaluation', 1, 'equity', true),
  (p_company_id, '114', 'Réserve légale', 1, 'equity', true),
  (p_company_id, '115', 'Autres réserves', 1, 'equity', true),
  (p_company_id, '116', 'Report à nouveau (solde créditeur)', 1, 'equity', true),
  (p_company_id, '119', 'Report à nouveau (solde débiteur)', 1, 'equity', true),
  (p_company_id, '12', 'RÉSULTAT NET DE L''EXERCICE', 1, 'equity', true),
  (p_company_id, '120', 'Résultat net de l''exercice (bénéfice)', 1, 'equity', true),
  (p_company_id, '129', 'Résultat net de l''exercice (perte)', 1, 'equity', true),
  (p_company_id, '13', 'CAPITAUX PROPRES ASSIMILÉS', 1, 'equity', true),
  (p_company_id, '131', 'Subventions d''investissement', 1, 'equity', true),
  (p_company_id, '135', 'Provisions réglementées', 1, 'equity', true),
  (p_company_id, '14', 'DETTES DE FINANCEMENT', 1, 'liability', true),
  (p_company_id, '141', 'Emprunts obligataires', 1, 'liability', true),
  (p_company_id, '148', 'Autres dettes de financement', 1, 'liability', true),
  (p_company_id, '15', 'PROVISIONS DURABLES POUR RISQUES ET CHARGES', 1, 'liability', true),
  (p_company_id, '151', 'Provisions pour risques', 1, 'liability', true),
  (p_company_id, '155', 'Provisions pour charges', 1, 'liability', true),
  (p_company_id, '16', 'COMPTES DE LIAISON DES ÉTABLISSEMENTS', 1, 'liability', true),
  (p_company_id, '17', 'ÉCARTS DE CONVERSION - PASSIF', 1, 'liability', true),
  
  -- CLASSE 2 : COMPTES D'ACTIF IMMOBILISÉ
  (p_company_id, '21', 'IMMOBILISATIONS EN NON VALEURS', 2, 'asset', true),
  (p_company_id, '211', 'Frais préliminaires', 2, 'asset', true),
  (p_company_id, '212', 'Charges à répartir sur plusieurs exercices', 2, 'asset', true),
  (p_company_id, '22', 'IMMOBILISATIONS INCORPORELLES', 2, 'asset', true),
  (p_company_id, '221', 'Immobilisations en recherche et développement', 2, 'asset', true),
  (p_company_id, '222', 'Brevets, marques, droits et valeurs similaires', 2, 'asset', true),
  (p_company_id, '223', 'Fonds commercial', 2, 'asset', true),
  (p_company_id, '228', 'Autres immobilisations incorporelles', 2, 'asset', true),
  (p_company_id, '23', 'IMMOBILISATIONS CORPORELLES', 2, 'asset', true),
  (p_company_id, '231', 'Terrains', 2, 'asset', true),
  (p_company_id, '232', 'Constructions', 2, 'asset', true),
  (p_company_id, '233', 'Installations techniques, matériel et outillage', 2, 'asset', true),
  (p_company_id, '234', 'Matériel de transport', 2, 'asset', true),
  (p_company_id, '235', 'Mobilier, matériel de bureau et aménagements divers', 2, 'asset', true),
  (p_company_id, '238', 'Autres immobilisations corporelles', 2, 'asset', true),
  (p_company_id, '239', 'Immobilisations corporelles en cours', 2, 'asset', true),
  (p_company_id, '24', 'IMMOBILISATIONS FINANCIÈRES', 2, 'asset', true),
  (p_company_id, '241', 'Prêts immobilisés', 2, 'asset', true),
  (p_company_id, '248', 'Autres créances financières', 2, 'asset', true),
  (p_company_id, '251', 'Titres de participation', 2, 'asset', true),
  (p_company_id, '28', 'AMORTISSEMENTS DES IMMOBILISATIONS', 2, 'asset', true),
  (p_company_id, '281', 'Amortissements des immobilisations en non valeurs', 2, 'asset', true),
  (p_company_id, '282', 'Amortissements des immobilisations incorporelles', 2, 'asset', true),
  (p_company_id, '283', 'Amortissements des immobilisations corporelles', 2, 'asset', true),
  (p_company_id, '29', 'PROVISIONS POUR DÉPRÉCIATION DES IMMOBILISATIONS', 2, 'asset', true),
  
  -- CLASSE 3 : COMPTES D'ACTIF CIRCULANT (HORS TRÉSORERIE)
  (p_company_id, '31', 'STOCKS', 3, 'asset', true),
  (p_company_id, '311', 'Marchandises', 3, 'asset', true),
  (p_company_id, '312', 'Matières et fournitures consommables', 3, 'asset', true),
  (p_company_id, '313', 'Produits en cours', 3, 'asset', true),
  (p_company_id, '314', 'Produits intermédiaires et produits résiduels', 3, 'asset', true),
  (p_company_id, '315', 'Produits finis', 3, 'asset', true),
  (p_company_id, '34', 'CRÉANCES DE L''ACTIF CIRCULANT', 3, 'asset', true),
  (p_company_id, '341', 'Fournisseurs débiteurs, avances et acomptes', 3, 'asset', true),
  (p_company_id, '342', 'Clients et comptes rattachés', 3, 'asset', true),
  (p_company_id, '3421', 'Clients', 3, 'asset', true),
  (p_company_id, '3424', 'Clients douteux ou litigieux', 3, 'asset', true),
  (p_company_id, '343', 'Personnel - débiteur', 3, 'asset', true),
  (p_company_id, '345', 'État - débiteur', 3, 'asset', true),
  (p_company_id, '3453', 'Acomptes sur impôts sur les résultats', 3, 'asset', true),
  (p_company_id, '3455', 'TVA récupérable', 3, 'asset', true),
  (p_company_id, '346', 'Comptes d''associés - débiteurs', 3, 'asset', true),
  (p_company_id, '348', 'Autres débiteurs', 3, 'asset', true),
  (p_company_id, '349', 'Comptes de régularisation - actif', 3, 'asset', true),
  (p_company_id, '37', 'ÉCARTS DE CONVERSION - ACTIF', 3, 'asset', true),
  (p_company_id, '39', 'PROVISIONS POUR DÉPRÉCIATION DES COMPTES D''ACTIF CIRCULANT', 3, 'asset', true),
  
  -- CLASSE 4 : COMPTES DE PASSIF CIRCULANT (HORS TRÉSORERIE)
  (p_company_id, '44', 'DETTES DU PASSIF CIRCULANT', 4, 'liability', true),
  (p_company_id, '441', 'Fournisseurs et comptes rattachés', 4, 'liability', true),
  (p_company_id, '4411', 'Fournisseurs', 4, 'liability', true),
  (p_company_id, '4415', 'Fournisseurs - Effets à payer', 4, 'liability', true),
  (p_company_id, '442', 'Clients créditeurs, avances et acomptes', 4, 'liability', true),
  (p_company_id, '443', 'Personnel - créditeur', 4, 'liability', true),
  (p_company_id, '4432', 'Rémunérations dues au personnel', 4, 'liability', true),
  (p_company_id, '4434', 'Oppositions sur salaires', 4, 'liability', true),
  (p_company_id, '444', 'Organismes sociaux', 4, 'liability', true),
  (p_company_id, '4441', 'CNSS', 4, 'liability', true),
  (p_company_id, '4443', 'Caisses de retraite', 4, 'liability', true),
  (p_company_id, '445', 'État - créditeur', 4, 'liability', true),
  (p_company_id, '4452', 'État, impôts, taxes et assimilés', 4, 'liability', true),
  (p_company_id, '4453', 'État, impôts sur les résultats', 4, 'liability', true),
  (p_company_id, '4455', 'État, TVA facturée', 4, 'liability', true),
  (p_company_id, '4456', 'État, TVA due', 4, 'liability', true),
  (p_company_id, '446', 'Comptes d''associés - créditeurs', 4, 'liability', true),
  (p_company_id, '448', 'Autres créanciers', 4, 'liability', true),
  (p_company_id, '449', 'Comptes de régularisation - passif', 4, 'liability', true),
  (p_company_id, '45', 'AUTRES PROVISIONS POUR RISQUES ET CHARGES', 4, 'liability', true),
  (p_company_id, '47', 'ÉCARTS DE CONVERSION - PASSIF', 4, 'liability', true),
  
  -- CLASSE 5 : COMPTES DE TRÉSORERIE
  (p_company_id, '51', 'TRÉSORERIE - ACTIF', 5, 'asset', true),
  (p_company_id, '511', 'Chèques et valeurs à encaisser', 5, 'asset', true),
  (p_company_id, '514', 'Banques, TG et CP (soldes débiteurs)', 5, 'asset', true),
  (p_company_id, '516', 'Caisses, régies d''avances et accréditifs', 5, 'asset', true),
  (p_company_id, '55', 'TRÉSORERIE - PASSIF', 5, 'liability', true),
  (p_company_id, '552', 'Crédits d''escompte', 5, 'liability', true),
  (p_company_id, '553', 'Crédits de trésorerie', 5, 'liability', true),
  (p_company_id, '554', 'Banques (soldes créditeurs)', 5, 'liability', true),
  (p_company_id, '59', 'PROVISIONS POUR DÉPRÉCIATION DES COMPTES DE TRÉSORERIE', 5, 'asset', true),
  
  -- CLASSE 6 : COMPTES DE CHARGES
  (p_company_id, '61', 'CHARGES D''EXPLOITATION', 6, 'expense', true),
  (p_company_id, '611', 'Achats revendus de marchandises', 6, 'expense', true),
  (p_company_id, '612', 'Achats consommés de matières et fournitures', 6, 'expense', true),
  (p_company_id, '613', 'Autres charges externes', 6, 'expense', true),
  (p_company_id, '6131', 'Locations et charges locatives', 6, 'expense', true),
  (p_company_id, '6132', 'Redevances de crédit-bail', 6, 'expense', true),
  (p_company_id, '6133', 'Entretien et réparations', 6, 'expense', true),
  (p_company_id, '6134', 'Primes d''assurances', 6, 'expense', true),
  (p_company_id, '6136', 'Rémunérations d''intermédiaires et honoraires', 6, 'expense', true),
  (p_company_id, '614', 'Charges de personnel', 6, 'expense', true),
  (p_company_id, '6141', 'Rémunérations du personnel', 6, 'expense', true),
  (p_company_id, '6144', 'Charges sociales', 6, 'expense', true),
  (p_company_id, '616', 'Impôts et taxes', 6, 'expense', true),
  (p_company_id, '6161', 'Impôts et taxes directs', 6, 'expense', true),
  (p_company_id, '6165', 'Impôts et taxes indirects', 6, 'expense', true),
  (p_company_id, '618', 'Autres charges d''exploitation', 6, 'expense', true),
  (p_company_id, '619', 'Dotations d''exploitation', 6, 'expense', true),
  (p_company_id, '63', 'CHARGES FINANCIÈRES', 6, 'expense', true),
  (p_company_id, '631', 'Charges d''intérêts', 6, 'expense', true),
  (p_company_id, '633', 'Pertes de change', 6, 'expense', true),
  (p_company_id, '638', 'Autres charges financières', 6, 'expense', true),
  (p_company_id, '639', 'Dotations financières', 6, 'expense', true),
  (p_company_id, '65', 'CHARGES NON COURANTES', 6, 'expense', true),
  (p_company_id, '651', 'Valeurs nettes d''amortissements des immobilisations cédées', 6, 'expense', true),
  (p_company_id, '656', 'Subventions accordées', 6, 'expense', true),
  (p_company_id, '658', 'Autres charges non courantes', 6, 'expense', true),
  (p_company_id, '659', 'Dotations non courantes', 6, 'expense', true),
  (p_company_id, '67', 'IMPÔTS SUR LES RÉSULTATS', 6, 'expense', true),
  (p_company_id, '670', 'Impôts sur les résultats', 6, 'expense', true),
  
  -- CLASSE 7 : COMPTES DE PRODUITS
  (p_company_id, '71', 'PRODUITS D''EXPLOITATION', 7, 'revenue', true),
  (p_company_id, '711', 'Ventes de marchandises', 7, 'revenue', true),
  (p_company_id, '712', 'Ventes de biens et services produits', 7, 'revenue', true),
  (p_company_id, '7121', 'Ventes de produits finis', 7, 'revenue', true),
  (p_company_id, '7124', 'Ventes de produits accessoires', 7, 'revenue', true),
  (p_company_id, '7125', 'Produits annexes', 7, 'revenue', true),
  (p_company_id, '7126', 'Ventes de services', 7, 'revenue', true),
  (p_company_id, '713', 'Variation des stocks de produits', 7, 'revenue', true),
  (p_company_id, '714', 'Immobilisations produites par l''entreprise pour elle-même', 7, 'revenue', true),
  (p_company_id, '716', 'Subventions d''exploitation', 7, 'revenue', true),
  (p_company_id, '718', 'Autres produits d''exploitation', 7, 'revenue', true),
  (p_company_id, '719', 'Reprises d''exploitation; transferts de charges', 7, 'revenue', true),
  (p_company_id, '73', 'PRODUITS FINANCIERS', 7, 'revenue', true),
  (p_company_id, '732', 'Produits des titres de participation', 7, 'revenue', true),
  (p_company_id, '733', 'Gains de change', 7, 'revenue', true),
  (p_company_id, '738', 'Intérêts et autres produits financiers', 7, 'revenue', true),
  (p_company_id, '739', 'Reprises financières; transferts de charges', 7, 'revenue', true),
  (p_company_id, '75', 'PRODUITS NON COURANTS', 7, 'revenue', true),
  (p_company_id, '751', 'Produits des cessions d''immobilisations', 7, 'revenue', true),
  (p_company_id, '756', 'Subventions d''équilibre', 7, 'revenue', true),
  (p_company_id, '757', 'Reprises sur subventions d''investissement', 7, 'revenue', true),
  (p_company_id, '758', 'Autres produits non courants', 7, 'revenue', true),
  (p_company_id, '759', 'Reprises non courantes; transferts de charges', 7, 'revenue', true),
  
  -- CLASSE 8 : COMPTES DE RÉSULTATS
  (p_company_id, '81', 'RÉSULTAT D''EXPLOITATION', 8, 'equity', true),
  (p_company_id, '810', 'Résultat d''exploitation', 8, 'equity', true),
  (p_company_id, '83', 'RÉSULTAT FINANCIER', 8, 'equity', true),
  (p_company_id, '830', 'Résultat financier', 8, 'equity', true),
  (p_company_id, '84', 'RÉSULTAT COURANT', 8, 'equity', true),
  (p_company_id, '840', 'Résultat courant', 8, 'equity', true),
  (p_company_id, '85', 'RÉSULTAT NON COURANT', 8, 'equity', true),
  (p_company_id, '850', 'Résultat non courant', 8, 'equity', true),
  (p_company_id, '86', 'RÉSULTAT AVANT IMPÔTS', 8, 'equity', true),
  (p_company_id, '860', 'Résultat avant impôts', 8, 'equity', true),
  (p_company_id, '88', 'RÉSULTAT NET', 8, 'equity', true),
  (p_company_id, '880', 'Résultat net de l''exercice', 8, 'equity', true);
  
END;
$$ LANGUAGE plpgsql;

-- Fonction wrapper qui choisit le bon plan comptable selon le pays
CREATE OR REPLACE FUNCTION insert_accounting_plan_by_country(p_company_id uuid)
RETURNS void AS $$
DECLARE
  v_country text;
BEGIN
  -- Récupérer le pays de l'entreprise
  SELECT country INTO v_country
  FROM companies
  WHERE id = p_company_id;
  
  -- Si le pays est le Maroc, utiliser le plan comptable marocain
  IF v_country = 'Maroc' THEN
    PERFORM insert_moroccan_accounts(p_company_id);
  ELSE
    -- Sinon utiliser SYSCOHADA pour les autres pays
    PERFORM insert_syscohada_accounts(p_company_id);
  END IF;
  
END;
$$ LANGUAGE plpgsql;