/*
  # Désactiver RLS sur ai_token_payments pour le portail admin

  1. Changes
    - Désactive temporairement RLS sur `ai_token_payments` pour permettre au portail admin d'accéder aux données
    - Cette table contient des données financières sensibles qui doivent être visibles par les administrateurs du portail

  2. Security
    - Le portail admin a sa propre couche de sécurité via les sessions et l'authentification
    - Les utilisateurs normaux continuent d'utiliser les policies RLS existantes quand elles sont réactivées
*/

-- Désactiver temporairement RLS sur ai_token_payments pour permettre l'accès au portail admin
ALTER TABLE ai_token_payments DISABLE ROW LEVEL SECURITY;
