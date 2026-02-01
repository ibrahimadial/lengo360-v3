/*
  # Fix Employment Type Values

  1. Changes
    - Update existing employment_type values from French to English format
    - Map 'CDI' to 'full_time'
    - Map 'CDD', 'Contrat' to 'contract'
    - Map 'Stage', 'Stagiaire' to 'internship'
    - Map 'Temps partiel', 'Partiel' to 'part_time'
    - Set any other values to 'full_time' by default
*/

-- Update existing employment_type values to match the constraint
UPDATE employees
SET employment_type = CASE
  WHEN employment_type ILIKE '%CDI%' OR employment_type ILIKE '%temps plein%' THEN 'full_time'
  WHEN employment_type ILIKE '%CDD%' OR employment_type ILIKE '%contrat%' OR employment_type ILIKE '%freelance%' OR employment_type ILIKE '%interim%' THEN 'contract'
  WHEN employment_type ILIKE '%stage%' OR employment_type ILIKE '%stagiaire%' THEN 'internship'
  WHEN employment_type ILIKE '%temps partiel%' OR employment_type ILIKE '%partiel%' THEN 'part_time'
  WHEN employment_type NOT IN ('full_time', 'part_time', 'contract', 'internship') THEN 'full_time'
  ELSE employment_type
END
WHERE employment_type NOT IN ('full_time', 'part_time', 'contract', 'internship');
