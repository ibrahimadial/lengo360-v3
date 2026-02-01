/*
  # Ajout du mode dark aux paramètres de plateforme

  1. Modifications
    - Ajoute la colonne `dark_mode_enabled` à `platform_settings`
      - Type: boolean
      - Par défaut: false
      - Description: Active/désactive le mode dark pour tous les utilisateurs
  
  2. Sécurité
    - RLS déjà configuré sur platform_settings
    - Les admins portail peuvent modifier ce paramètre
*/

-- Ajouter la colonne dark_mode_enabled
ALTER TABLE platform_settings 
ADD COLUMN IF NOT EXISTS dark_mode_enabled boolean DEFAULT false;

-- Mettre à jour la ligne existante si elle existe
UPDATE platform_settings 
SET dark_mode_enabled = false 
WHERE dark_mode_enabled IS NULL;