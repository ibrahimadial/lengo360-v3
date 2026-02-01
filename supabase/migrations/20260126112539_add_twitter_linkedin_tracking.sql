/*
  # Ajout Twitter/X Pixel et LinkedIn Insight Tag

  Ajout des colonnes pour les scripts de tracking:
  - Twitter/X Conversion Tracking Pixel ID
  - LinkedIn Insight Tag Partner ID
*/

-- Ajouter les colonnes à platform_settings
ALTER TABLE platform_settings
ADD COLUMN IF NOT EXISTS twitter_pixel_id text,
ADD COLUMN IF NOT EXISTS linkedin_partner_id text;

-- Commentaires
COMMENT ON COLUMN platform_settings.twitter_pixel_id IS 'Twitter/X Pixel ID pour le conversion tracking';
COMMENT ON COLUMN platform_settings.linkedin_partner_id IS 'LinkedIn Insight Tag Partner ID';
