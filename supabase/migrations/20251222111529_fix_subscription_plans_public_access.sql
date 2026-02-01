/*
  # Autoriser l'accès public aux plans d'abonnement actifs
  
  1. Changes
    - Ajouter une politique permettant aux utilisateurs anonymes et authentifiés de voir les plans actifs
    
  2. Security
    - Seuls les plans avec is_active = true sont visibles publiquement
    - Les plans inactifs restent visibles uniquement aux admins
*/

-- Permettre à tout le monde de voir les plans actifs (pour le site vitrine)
CREATE POLICY "Anyone can view active subscription plans"
  ON subscription_plans FOR SELECT
  TO public
  USING (is_active = true);
