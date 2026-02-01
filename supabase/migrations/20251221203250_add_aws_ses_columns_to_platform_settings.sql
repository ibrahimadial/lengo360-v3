/*
  # Ajouter les colonnes AWS SES aux paramètres de la plateforme

  1. Nouvelles colonnes
    - `aws_access_key_id` - Clé d'accès AWS pour SES
    - `aws_secret_access_key` - Clé secrète AWS pour SES
    - `aws_region` - Région AWS pour SES
    
  2. Notes
    - Ces colonnes permettent de supporter Amazon SES comme fournisseur d'email
    - Elles sont optionnelles et ne sont utilisées que si le provider est 'aws_ses'
*/

-- Ajouter les colonnes AWS SES à platform_settings
ALTER TABLE platform_settings
ADD COLUMN IF NOT EXISTS aws_access_key_id text,
ADD COLUMN IF NOT EXISTS aws_secret_access_key text,
ADD COLUMN IF NOT EXISTS aws_region text;
