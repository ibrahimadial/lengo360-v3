/*
  # Synchroniser uniquement le téléphone des employés vers les profils
  
  1. Problème
    - employees.department_id pointe vers workplace_departments
    - profiles.department_id pointe vers departments
    - Ce sont deux tables différentes, on ne peut pas synchroniser directement
  
  2. Solution temporaire
    - Synchroniser uniquement le téléphone
    - Mapper manuellement les départements de workplace_departments vers departments
*/

-- Synchroniser uniquement le téléphone des employés vers les profils
UPDATE profiles p
SET 
  phone = e.phone,
  updated_at = now()
FROM employees e
WHERE p.employee_id = e.id
  AND e.phone IS NOT NULL
  AND p.phone IS NULL;

-- Mapper les workplace_departments vers departments et mettre à jour profiles
UPDATE profiles p
SET 
  department_id = d.id,
  updated_at = now()
FROM employees e
LEFT JOIN workplace_departments wd ON wd.id = e.department_id
LEFT JOIN departments d ON d.company_id = e.company_id AND (
  (wd.name = 'IT / Informatique' AND d.name = 'IT / Système d''Information') OR
  (wd.name = 'Ventes' AND d.name = 'Commercial / Ventes') OR
  (wd.name = 'Communication' AND d.name = 'Marketing / Communication') OR
  (wd.name = 'Direction Générale' AND d.name = 'Direction Générale') OR
  (wd.name = 'Ressources Humaines' AND d.name = 'Ressources Humaines')
)
WHERE p.employee_id = e.id
  AND p.company_id = '4d9ec866-cf4f-49e4-8373-bba431e921cb'
  AND p.department_id IS NULL
  AND d.id IS NOT NULL;