/*
  # Journaux comptables par défaut
  
  Crée une fonction pour initialiser les journaux comptables obligatoires selon SYSCOHADA:
  - AC: Journal des Achats
  - VE: Journal des Ventes
  - BQ: Journal de Banque
  - CA: Journal de Caisse
  - OD: Journal des Opérations Diverses
*/

CREATE OR REPLACE FUNCTION insert_default_journals(p_company_id uuid)
RETURNS void AS $$
BEGIN
  INSERT INTO accounting_journals (company_id, code, name, journal_type, is_system, is_active) VALUES
  (p_company_id, 'AC', 'Journal des Achats', 'purchase', true, true),
  (p_company_id, 'VE', 'Journal des Ventes', 'sale', true, true),
  (p_company_id, 'BQ', 'Journal de Banque', 'bank', true, true),
  (p_company_id, 'CA', 'Journal de Caisse', 'cash', true, true),
  (p_company_id, 'OD', 'Journal des Opérations Diverses', 'general', true, true)
  ON CONFLICT (company_id, code) DO NOTHING;
END;
$$ LANGUAGE plpgsql;