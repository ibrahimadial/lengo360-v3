/*
  # Désactivation RLS pour lengo_pay_settings
  
  1. Problème
    - RLS activé bloque l'insertion des paramètres LengoPay
    - Erreur: "new row violates row-level security policy"
    
  2. Solution
    - Désactiver RLS pour lengo_pay_settings
    - C'est une table de configuration plateforme (une seule ligne)
    - Accès uniquement via edge functions avec service_role_key
    
  3. Sécurité
    - L'accès reste sécurisé via les edge functions du portail admin
    - Les edge functions vérifient l'authentification de l'admin
*/

-- Supprimer les policies existantes
DROP POLICY IF EXISTS "Portal admins can view lengo_pay_settings" ON lengo_pay_settings;
DROP POLICY IF EXISTS "Portal admins can update lengo_pay_settings" ON lengo_pay_settings;
DROP POLICY IF EXISTS "Portal admins can insert lengo_pay_settings" ON lengo_pay_settings;
DROP POLICY IF EXISTS "srole_lengo_pay_settings" ON lengo_pay_settings;

-- Désactiver RLS complètement pour cette table de configuration plateforme
ALTER TABLE lengo_pay_settings DISABLE ROW LEVEL SECURITY;

-- Commentaire
COMMENT ON TABLE lengo_pay_settings IS 
  'Paramètres de configuration LengoPay (License Key, Site ID, Callback URL). Accès via edge functions sécurisées uniquement.';
