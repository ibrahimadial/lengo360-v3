/*
  # Désactiver RLS pour company_subscriptions pour le portail admin

  1. Modifications
    - Désactive RLS sur company_subscriptions pour permettre l'accès au portail admin
    - Permet au dashboard du portail d'afficher les statistiques des abonnements

  2. Sécurité
    - Le portail admin est protégé par son propre système d'authentification
    - L'accès est sécurisé au niveau de l'application
*/

-- Désactiver RLS sur company_subscriptions
ALTER TABLE company_subscriptions DISABLE ROW LEVEL SECURITY;
