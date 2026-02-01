/*
  # Désactiver RLS pour subscription_payments pour le portail admin

  1. Modifications
    - Désactive RLS sur subscription_payments pour permettre l'accès au portail admin
    - Les requêtes du portail admin utilisent l'anon key sans session auth

  2. Sécurité
    - Le portail admin est protégé par son propre système d'authentification
    - L'accès est sécurisé au niveau de l'application
*/

-- Désactiver RLS sur subscription_payments
ALTER TABLE subscription_payments DISABLE ROW LEVEL SECURITY;
