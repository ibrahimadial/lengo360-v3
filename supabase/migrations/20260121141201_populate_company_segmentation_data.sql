/*
  # Initialiser les données de segmentation pour les entreprises existantes

  1. Modifications
    - Insère les données de segmentation pour toutes les entreprises qui n'en ont pas
    - Calcule automatiquement la taille de l'entreprise basée sur le nombre d'employés
    - Attribue la région "Conakry" par défaut pour les entreprises en Guinée
  
  2. Logique
    - Micro: moins de 10 employés
    - Small: 10-49 employés
    - Medium: 50-249 employés
    - Large: 250-999 employés
    - Enterprise: 1000+ employés
*/

-- Insérer les données de segmentation pour toutes les entreprises existantes
INSERT INTO company_segmentation_data (company_id, region_guinea, country, company_size)
SELECT 
  c.id as company_id,
  CASE 
    WHEN LOWER(c.country) IN ('guinea', 'guinée', 'guinee') THEN 'Conakry'
    ELSE NULL
  END as region_guinea,
  COALESCE(c.country, 'Guinea') as country,
  CASE 
    WHEN COALESCE(emp_count, 0) < 10 THEN 'micro'
    WHEN COALESCE(emp_count, 0) < 50 THEN 'small'
    WHEN COALESCE(emp_count, 0) < 250 THEN 'medium'
    WHEN COALESCE(emp_count, 0) < 1000 THEN 'large'
    ELSE 'enterprise'
  END as company_size
FROM companies c
LEFT JOIN (
  SELECT company_id, COUNT(*) as emp_count
  FROM employees
  GROUP BY company_id
) e ON c.id = e.company_id
WHERE c.id != '00000000-0000-0000-0000-000000000000'
AND NOT EXISTS (
  SELECT 1 FROM company_segmentation_data WHERE company_id = c.id
);

-- Créer un trigger pour ajouter automatiquement les données de segmentation lors de la création d'une entreprise
CREATE OR REPLACE FUNCTION create_company_segmentation()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO company_segmentation_data (company_id, region_guinea, country, company_size)
  VALUES (
    NEW.id,
    CASE 
      WHEN LOWER(NEW.country) IN ('guinea', 'guinée', 'guinee') THEN 'Conakry'
      ELSE NULL
    END,
    COALESCE(NEW.country, 'Guinea'),
    'micro' -- Par défaut, nouvelle entreprise = micro
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Supprimer le trigger s'il existe déjà
DROP TRIGGER IF EXISTS trigger_create_company_segmentation ON companies;

-- Créer le trigger
CREATE TRIGGER trigger_create_company_segmentation
  AFTER INSERT ON companies
  FOR EACH ROW
  EXECUTE FUNCTION create_company_segmentation();
