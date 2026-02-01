/*
  # Ajout des paramètres ipapi à la plateforme

  1. Modifications
    - Ajout de `ipapi_enabled` (boolean) - Active/désactive l'utilisation de l'API ipapi
    - Ajout de `ipapi_api_key` (text) - Clé API ipapi (optionnelle pour le plan gratuit)
    - Ajout de `ipapi_plan` (text) - Plan ipapi: free, basic, standard, business, business_plus
  
  2. Notes
    - ipapi est utilisé pour détecter la localisation et la devise des visiteurs
    - Le plan gratuit permet 1000 requêtes/mois sans clé API
    - Les plans payants nécessitent une clé API
*/

-- Add ipapi configuration fields
ALTER TABLE platform_settings
ADD COLUMN IF NOT EXISTS ipapi_enabled boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS ipapi_api_key text,
ADD COLUMN IF NOT EXISTS ipapi_plan text DEFAULT 'free' CHECK (ipapi_plan IN ('free', 'basic', 'standard', 'business', 'business_plus'));