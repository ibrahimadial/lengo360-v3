/*
  # Ajout Google Analytics et Facebook Pixel

  Ajout des colonnes pour les scripts de tracking:
  - Google Analytics 4 Measurement ID
  - Facebook Pixel ID
  - Script personnalisé supplémentaire
*/

-- Ajouter les colonnes à platform_settings
ALTER TABLE platform_settings
ADD COLUMN IF NOT EXISTS google_analytics_id text,
ADD COLUMN IF NOT EXISTS facebook_pixel_id text,
ADD COLUMN IF NOT EXISTS custom_head_scripts text,
ADD COLUMN IF NOT EXISTS custom_body_scripts text;

-- Commentaires
COMMENT ON COLUMN platform_settings.google_analytics_id IS 'Google Analytics 4 Measurement ID (format: G-XXXXXXXXXX)';
COMMENT ON COLUMN platform_settings.facebook_pixel_id IS 'Facebook Pixel ID (format numérique)';
COMMENT ON COLUMN platform_settings.custom_head_scripts IS 'Scripts personnalisés à insérer dans <head>';
COMMENT ON COLUMN platform_settings.custom_body_scripts IS 'Scripts personnalisés à insérer avant </body>';
