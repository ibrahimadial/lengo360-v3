/*
  # Ajout du plan ipapi 60,000 requêtes/mois
  
  1. Modifications
    - Ajout du plan 'standard_60k' à la contrainte CHECK de ipapi_plan
    - Ce plan correspond à l'offre personnalisée de 60,000 requêtes/mois
*/

-- Drop old constraint and add new one with standard_60k plan
ALTER TABLE platform_settings
DROP CONSTRAINT IF EXISTS platform_settings_ipapi_plan_check;

ALTER TABLE platform_settings
ADD CONSTRAINT platform_settings_ipapi_plan_check 
CHECK (ipapi_plan IN ('free', 'basic', 'standard_60k', 'standard', 'business', 'business_plus'));