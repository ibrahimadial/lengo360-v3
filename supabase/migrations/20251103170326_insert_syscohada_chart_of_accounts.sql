/*
  # Plan Comptable SYSCOHADA Standard
  
  Insère les comptes principaux du plan comptable SYSCOHADA.
  Les comptes sont organisés en 9 classes conformément au référentiel OHADA.
  
  ## Classes de comptes:
  
  1. **Classe 1** - Comptes de ressources durables (Capitaux propres et dettes à long terme)
  2. **Classe 2** - Comptes d'actif immobilisé
  3. **Classe 3** - Comptes de stocks
  4. **Classe 4** - Comptes de tiers (Clients, Fournisseurs, etc.)
  5. **Classe 5** - Comptes de trésorerie
  6. **Classe 6** - Comptes de charges
  7. **Classe 7** - Comptes de produits
  8. **Classe 8** - Comptes spéciaux (Engagements, résultats)
  9. **Classe 9** - Comptes analytiques
*/

-- Fonction d'insertion du plan comptable pour une entreprise
CREATE OR REPLACE FUNCTION insert_syscohada_accounts(p_company_id uuid)
RETURNS void AS $$
BEGIN
  -- CLASSE 1 : COMPTES DE RESSOURCES DURABLES
  INSERT INTO accounting_plan (company_id, account_number, account_name, account_class, account_type, is_system) VALUES
  (p_company_id, '10', 'CAPITAL', 1, 'equity', true),
  (p_company_id, '101', 'Capital social', 1, 'equity', true),
  (p_company_id, '11', 'RÉSERVES', 1, 'equity', true),
  (p_company_id, '110', 'Prime d''émission', 1, 'equity', true),
  (p_company_id, '111', 'Réserve légale', 1, 'equity', true),
  (p_company_id, '118', 'Autres réserves', 1, 'equity', true),
  (p_company_id, '12', 'REPORT À NOUVEAU', 1, 'equity', true),
  (p_company_id, '121', 'Report à nouveau créditeur', 1, 'equity', true),
  (p_company_id, '129', 'Report à nouveau débiteur', 1, 'equity', true),
  (p_company_id, '13', 'RÉSULTAT NET', 1, 'equity', true),
  (p_company_id, '131', 'Résultat net : Bénéfice', 1, 'equity', true),
  (p_company_id, '139', 'Résultat net : Perte', 1, 'equity', true),
  (p_company_id, '16', 'EMPRUNTS ET DETTES ASSIMILÉES', 1, 'liability', true),
  (p_company_id, '161', 'Emprunts obligataires', 1, 'liability', true),
  (p_company_id, '162', 'Emprunts auprès des établissements de crédit', 1, 'liability', true),
  (p_company_id, '17', 'DETTES DE LOCATION-ACQUISITION', 1, 'liability', true),
  (p_company_id, '18', 'DETTES LIÉES À DES PARTICIPATIONS', 1, 'liability', true),
  
  -- CLASSE 2 : COMPTES D'ACTIF IMMOBILISÉ
  (p_company_id, '20', 'CHARGES IMMOBILISÉES', 2, 'asset', true),
  (p_company_id, '201', 'Frais d''établissement', 2, 'asset', true),
  (p_company_id, '21', 'IMMOBILISATIONS INCORPORELLES', 2, 'asset', true),
  (p_company_id, '211', 'Frais de recherche et de développement', 2, 'asset', true),
  (p_company_id, '212', 'Brevets, licences, logiciels', 2, 'asset', true),
  (p_company_id, '213', 'Concessions et droits similaires', 2, 'asset', true),
  (p_company_id, '22', 'TERRAINS', 2, 'asset', true),
  (p_company_id, '221', 'Terrains agricoles et forestiers', 2, 'asset', true),
  (p_company_id, '222', 'Terrains nus', 2, 'asset', true),
  (p_company_id, '223', 'Terrains bâtis', 2, 'asset', true),
  (p_company_id, '23', 'BÂTIMENTS, INSTALLATIONS TECHNIQUES', 2, 'asset', true),
  (p_company_id, '231', 'Bâtiments industriels', 2, 'asset', true),
  (p_company_id, '232', 'Bâtiments administratifs et commerciaux', 2, 'asset', true),
  (p_company_id, '233', 'Ouvrages d''infrastructure', 2, 'asset', true),
  (p_company_id, '24', 'MATÉRIEL', 2, 'asset', true),
  (p_company_id, '241', 'Matériel et outillage industriel et commercial', 2, 'asset', true),
  (p_company_id, '244', 'Matériel de bureau', 2, 'asset', true),
  (p_company_id, '245', 'Matériel de transport', 2, 'asset', true),
  (p_company_id, '246', 'Immobilisations animales et agricoles', 2, 'asset', true),
  (p_company_id, '28', 'AMORTISSEMENTS', 2, 'asset', true),
  (p_company_id, '281', 'Amortissements des immobilisations incorporelles', 2, 'asset', true),
  (p_company_id, '282', 'Amortissements des terrains', 2, 'asset', true),
  (p_company_id, '283', 'Amortissements des bâtiments', 2, 'asset', true),
  (p_company_id, '284', 'Amortissements du matériel', 2, 'asset', true),
  
  -- CLASSE 3 : COMPTES DE STOCKS
  (p_company_id, '31', 'MARCHANDISES', 3, 'asset', true),
  (p_company_id, '311', 'Marchandises A', 3, 'asset', true),
  (p_company_id, '32', 'MATIÈRES PREMIÈRES ET FOURNITURES', 3, 'asset', true),
  (p_company_id, '321', 'Matières premières', 3, 'asset', true),
  (p_company_id, '322', 'Matières et fournitures consommables', 3, 'asset', true),
  (p_company_id, '33', 'AUTRES APPROVISIONNEMENTS', 3, 'asset', true),
  (p_company_id, '35', 'STOCKS DE PRODUITS', 3, 'asset', true),
  (p_company_id, '351', 'Produits intermédiaires', 3, 'asset', true),
  (p_company_id, '355', 'Produits finis', 3, 'asset', true),
  (p_company_id, '36', 'PRODUITS EN COURS', 3, 'asset', true),
  (p_company_id, '37', 'STOCKS DE MARCHANDISES', 3, 'asset', true),
  
  -- CLASSE 4 : COMPTES DE TIERS
  (p_company_id, '40', 'FOURNISSEURS ET COMPTES RATTACHÉS', 4, 'liability', true),
  (p_company_id, '401', 'Fournisseurs de stocks et services', 4, 'liability', true),
  (p_company_id, '4011', 'Fournisseurs', 4, 'liability', true),
  (p_company_id, '4017', 'Fournisseurs - Retenues de garantie', 4, 'liability', true),
  (p_company_id, '408', 'Fournisseurs - Factures non parvenues', 4, 'liability', true),
  (p_company_id, '409', 'Fournisseurs débiteurs', 4, 'asset', true),
  (p_company_id, '41', 'CLIENTS ET COMPTES RATTACHÉS', 4, 'asset', true),
  (p_company_id, '411', 'Clients', 4, 'asset', true),
  (p_company_id, '4111', 'Clients ordinaires', 4, 'asset', true),
  (p_company_id, '416', 'Clients douteux', 4, 'asset', true),
  (p_company_id, '418', 'Clients - Produits à recevoir', 4, 'asset', true),
  (p_company_id, '419', 'Clients créditeurs', 4, 'liability', true),
  (p_company_id, '42', 'PERSONNEL', 4, 'liability', true),
  (p_company_id, '421', 'Personnel - Rémunérations dues', 4, 'liability', true),
  (p_company_id, '422', 'Personnel - Œuvres sociales', 4, 'liability', true),
  (p_company_id, '423', 'Personnel - Oppositions', 4, 'liability', true),
  (p_company_id, '424', 'Personnel - Avances et acomptes', 4, 'asset', true),
  (p_company_id, '43', 'ORGANISMES SOCIAUX', 4, 'liability', true),
  (p_company_id, '431', 'Sécurité sociale', 4, 'liability', true),
  (p_company_id, '44', 'ÉTAT ET COLLECTIVITÉS PUBLIQUES', 4, 'liability', true),
  (p_company_id, '441', 'État - Subventions à recevoir', 4, 'asset', true),
  (p_company_id, '442', 'État - Impôts et taxes recouvrables', 4, 'asset', true),
  (p_company_id, '443', 'Opérations particulières avec l''État', 4, 'liability', true),
  (p_company_id, '444', 'État - Impôts sur résultat', 4, 'liability', true),
  (p_company_id, '445', 'État - Taxes sur le chiffre d''affaires', 4, 'liability', true),
  (p_company_id, '4451', 'TVA à payer', 4, 'liability', true),
  (p_company_id, '4452', 'TVA déductible', 4, 'asset', true),
  (p_company_id, '446', 'État - Autres impôts et taxes', 4, 'liability', true),
  (p_company_id, '447', 'État - Charges à payer', 4, 'liability', true),
  (p_company_id, '47', 'DÉBITEURS ET CRÉDITEURS DIVERS', 4, 'asset', true),
  (p_company_id, '471', 'Comptes d''attente', 4, 'asset', true),
  (p_company_id, '475', 'Créances sur cessions d''immobilisations', 4, 'asset', true),
  (p_company_id, '476', 'Différence de conversion - Actif', 4, 'asset', true),
  (p_company_id, '477', 'Différence de conversion - Passif', 4, 'liability', true),
  
  -- CLASSE 5 : COMPTES DE TRÉSORERIE
  (p_company_id, '50', 'TITRES DE PLACEMENT', 5, 'asset', true),
  (p_company_id, '501', 'Actions', 5, 'asset', true),
  (p_company_id, '502', 'Obligations', 5, 'asset', true),
  (p_company_id, '52', 'BANQUES', 5, 'asset', true),
  (p_company_id, '521', 'Banques locales', 5, 'asset', true),
  (p_company_id, '53', 'ÉTABLISSEMENTS FINANCIERS', 5, 'asset', true),
  (p_company_id, '54', 'INSTRUMENTS DE TRÉSORERIE', 5, 'asset', true),
  (p_company_id, '57', 'CAISSE', 5, 'asset', true),
  (p_company_id, '571', 'Caisse siège social', 5, 'asset', true),
  (p_company_id, '572', 'Caisse succursale', 5, 'asset', true),
  (p_company_id, '58', 'VIREMENTS INTERNES', 5, 'asset', true),
  (p_company_id, '581', 'Virements de fonds', 5, 'asset', true),
  (p_company_id, '59', 'DÉPRÉCIATIONS ET RISQUES PROVISIONNÉS', 5, 'asset', true);
  
  -- Insérer Classe 6 (partie 1)
  INSERT INTO accounting_plan (company_id, account_number, account_name, account_class, account_type, is_system) VALUES
  -- CLASSE 6 : COMPTES DE CHARGES
  (p_company_id, '60', 'ACHATS ET VARIATIONS DE STOCKS', 6, 'expense', true),
  (p_company_id, '601', 'Achats de marchandises', 6, 'expense', true),
  (p_company_id, '602', 'Achats de matières premières', 6, 'expense', true),
  (p_company_id, '604', 'Achats de fournitures', 6, 'expense', true),
  (p_company_id, '605', 'Autres achats', 6, 'expense', true),
  (p_company_id, '608', 'Achats d''emballages', 6, 'expense', true),
  (p_company_id, '61', 'TRANSPORTS', 6, 'expense', true),
  (p_company_id, '611', 'Transports sur achats', 6, 'expense', true),
  (p_company_id, '612', 'Transports sur ventes', 6, 'expense', true),
  (p_company_id, '62', 'SERVICES EXTÉRIEURS A', 6, 'expense', true),
  (p_company_id, '622', 'Locations et charges locatives', 6, 'expense', true),
  (p_company_id, '623', 'Publicité, publications, relations publiques', 6, 'expense', true),
  (p_company_id, '624', 'Transports de biens et transports collectifs', 6, 'expense', true),
  (p_company_id, '625', 'Frais de déplacements et missions', 6, 'expense', true),
  (p_company_id, '626', 'Frais postaux et télécommunications', 6, 'expense', true),
  (p_company_id, '627', 'Services bancaires', 6, 'expense', true),
  (p_company_id, '628', 'Frais de conseil', 6, 'expense', true),
  (p_company_id, '63', 'SERVICES EXTÉRIEURS B', 6, 'expense', true),
  (p_company_id, '631', 'Frais de recherche et documentation', 6, 'expense', true),
  (p_company_id, '633', 'Frais de formation du personnel', 6, 'expense', true),
  (p_company_id, '634', 'Redevances pour brevets, licences', 6, 'expense', true),
  (p_company_id, '635', 'Cotisations', 6, 'expense', true),
  (p_company_id, '637', 'Rémunérations d''intermédiaires', 6, 'expense', true),
  (p_company_id, '64', 'IMPÔTS ET TAXES', 6, 'expense', true),
  (p_company_id, '641', 'Impôts et taxes directs', 6, 'expense', true),
  (p_company_id, '645', 'Impôts et taxes indirects', 6, 'expense', true),
  (p_company_id, '646', 'Droits d''enregistrement', 6, 'expense', true),
  (p_company_id, '647', 'Pénalités et amendes fiscales', 6, 'expense', true),
  (p_company_id, '65', 'AUTRES CHARGES', 6, 'expense', true),
  (p_company_id, '651', 'Pertes sur créances clients', 6, 'expense', true),
  (p_company_id, '658', 'Charges diverses', 6, 'expense', true),
  (p_company_id, '66', 'CHARGES DE PERSONNEL', 6, 'expense', true),
  (p_company_id, '661', 'Appointements et salaires', 6, 'expense', true),
  (p_company_id, '662', 'Primes et gratifications', 6, 'expense', true),
  (p_company_id, '663', 'Indemnités de congés payés', 6, 'expense', true),
  (p_company_id, '664', 'Charges sociales', 6, 'expense', true),
  (p_company_id, '665', 'Charges sociales facultatives', 6, 'expense', true),
  (p_company_id, '666', 'Rémunérations de l''exploitant', 6, 'expense', true),
  (p_company_id, '67', 'FRAIS FINANCIERS', 6, 'expense', true),
  (p_company_id, '671', 'Intérêts des emprunts', 6, 'expense', true),
  (p_company_id, '672', 'Intérêts dans loyers de crédit-bail', 6, 'expense', true),
  (p_company_id, '673', 'Escomptes accordés', 6, 'expense', true),
  (p_company_id, '68', 'DOTATIONS AUX AMORTISSEMENTS', 6, 'expense', true),
  (p_company_id, '681', 'Dotations aux amortissements', 6, 'expense', true),
  (p_company_id, '6811', 'Dotations aux amortissements des immobilisations', 6, 'expense', true),
  (p_company_id, '69', 'DOTATIONS AUX PROVISIONS', 6, 'expense', true),
  (p_company_id, '691', 'Dotations aux provisions d''exploitation', 6, 'expense', true),
  (p_company_id, '697', 'Dotations aux provisions financières', 6, 'expense', true);
  
  -- Insérer Classe 7
  INSERT INTO accounting_plan (company_id, account_number, account_name, account_class, account_type, is_system) VALUES
  -- CLASSE 7 : COMPTES DE PRODUITS
  (p_company_id, '70', 'VENTES', 7, 'revenue', true),
  (p_company_id, '701', 'Ventes de marchandises', 7, 'revenue', true),
  (p_company_id, '702', 'Ventes de produits finis', 7, 'revenue', true),
  (p_company_id, '703', 'Ventes de produits intermédiaires', 7, 'revenue', true),
  (p_company_id, '704', 'Travaux', 7, 'revenue', true),
  (p_company_id, '705', 'Études', 7, 'revenue', true),
  (p_company_id, '706', 'Prestations de services', 7, 'revenue', true),
  (p_company_id, '707', 'Produits accessoires', 7, 'revenue', true),
  (p_company_id, '71', 'SUBVENTIONS D''EXPLOITATION', 7, 'revenue', true),
  (p_company_id, '72', 'PRODUCTION IMMOBILISÉE', 7, 'revenue', true),
  (p_company_id, '73', 'VARIATIONS DE STOCKS', 7, 'revenue', true),
  (p_company_id, '75', 'AUTRES PRODUITS', 7, 'revenue', true),
  (p_company_id, '754', 'Produits des cessions courantes', 7, 'revenue', true),
  (p_company_id, '758', 'Produits divers', 7, 'revenue', true),
  (p_company_id, '77', 'REVENUS FINANCIERS', 7, 'revenue', true),
  (p_company_id, '771', 'Intérêts de prêts', 7, 'revenue', true),
  (p_company_id, '772', 'Revenus de participations', 7, 'revenue', true),
  (p_company_id, '773', 'Escomptes obtenus', 7, 'revenue', true),
  (p_company_id, '776', 'Gains de change', 7, 'revenue', true),
  (p_company_id, '78', 'REPRISES D''AMORTISSEMENTS', 7, 'revenue', true),
  (p_company_id, '781', 'Reprises d''amortissements', 7, 'revenue', true),
  (p_company_id, '79', 'REPRISES DE PROVISIONS', 7, 'revenue', true),
  (p_company_id, '791', 'Reprises de provisions d''exploitation', 7, 'revenue', true),
  (p_company_id, '797', 'Reprises de provisions financières', 7, 'revenue', true);
  
  -- Insérer Classe 8 et 9
  INSERT INTO accounting_plan (company_id, account_number, account_name, account_class, account_type, is_system) VALUES
  -- CLASSE 8 : COMPTES SPÉCIAUX
  (p_company_id, '80', 'ENGAGEMENTS DONNÉS', 8, 'asset', true),
  (p_company_id, '81', 'ENGAGEMENTS REÇUS', 8, 'liability', true),
  (p_company_id, '83', 'BILAN D''OUVERTURE', 8, 'equity', true),
  (p_company_id, '84', 'BILAN DE CLÔTURE', 8, 'equity', true),
  (p_company_id, '85', 'SOLDE DE GESTION', 8, 'equity', true),
  (p_company_id, '86', 'DÉTERMINATION DU RÉSULTAT', 8, 'equity', true),
  (p_company_id, '861', 'Charges', 8, 'expense', true),
  (p_company_id, '862', 'Produits', 8, 'revenue', true),
  
  -- CLASSE 9 : COMPTES ANALYTIQUES
  (p_company_id, '90', 'COMPTES REFLÉTÉS', 9, 'expense', true),
  (p_company_id, '91', 'RECLASSEMENT DES CHARGES', 9, 'expense', true),
  (p_company_id, '92', 'SECTIONS ANALYTIQUES', 9, 'expense', true),
  (p_company_id, '93', 'COÛTS PAR FONCTION', 9, 'expense', true),
  (p_company_id, '94', 'INVENTAIRE PERMANENT', 9, 'asset', true),
  (p_company_id, '95', 'COÛTS DE REVIENT', 9, 'expense', true),
  (p_company_id, '96', 'ÉCARTS SUR COÛTS PRÉÉTABLIS', 9, 'expense', true),
  (p_company_id, '97', 'DIFFÉRENCES DE TRAITEMENT', 9, 'expense', true),
  (p_company_id, '98', 'RÉSULTATS ANALYTIQUES', 9, 'equity', true),
  (p_company_id, '99', 'LIAISONS INTERNES', 9, 'equity', true);
  
END;
$$ LANGUAGE plpgsql;