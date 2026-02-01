/*
  # Paramètres de pause automatique

  1. Modifications
    - Ajout de colonnes pour configurer les heures de pause automatique dans `company_settings`
      - `auto_break_enabled` (boolean) : Activer/désactiver la pause automatique
      - `break_start_hour` (integer) : Heure de début de pause (0-23)
      - `break_end_hour` (integer) : Heure de fin de pause (0-23)
  
  2. Valeurs par défaut
    - Pause activée par défaut
    - Pause de 13h à 14h (heure du déjeuner)
*/

-- Ajouter les colonnes de configuration de pause
ALTER TABLE company_settings
ADD COLUMN IF NOT EXISTS auto_break_enabled boolean DEFAULT true,
ADD COLUMN IF NOT EXISTS break_start_hour integer DEFAULT 13,
ADD COLUMN IF NOT EXISTS break_end_hour integer DEFAULT 14;

-- Mettre à jour les paramètres existants avec les valeurs par défaut
UPDATE company_settings
SET 
  auto_break_enabled = true,
  break_start_hour = 13,
  break_end_hour = 14
WHERE auto_break_enabled IS NULL;