/*
  # Désactivation RLS pour currency_api_settings
  
  1. Modifications
    - Suppression de toutes les politiques RLS
    - Désactivation de RLS sur la table
    - Permet l'accès complet aux admins du portail
  
  2. Sécurité
    - Cette table est gérée uniquement par les admins du portail
    - L'accès est contrôlé au niveau de l'application (edge functions)
*/

-- Supprimer toutes les politiques
DROP POLICY IF EXISTS "Portal admins can view currency API settings" ON currency_api_settings;
DROP POLICY IF EXISTS "Portal admins can insert currency API settings" ON currency_api_settings;
DROP POLICY IF EXISTS "Portal admins can update currency API settings" ON currency_api_settings;
DROP POLICY IF EXISTS "Portal admins can delete currency API settings" ON currency_api_settings;

-- Désactiver RLS
ALTER TABLE currency_api_settings DISABLE ROW LEVEL SECURITY;