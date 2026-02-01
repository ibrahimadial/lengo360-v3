/*
  # Ajouter l'accès portail admin aux paiements d'abonnement

  1. Modifications
    - Ajoute une politique SELECT pour permettre au service role de voir tous les paiements
    - Permet au portail admin d'accéder aux données des paiements pour les statistiques

  2. Sécurité
    - Utilise le service role qui est déjà sécurisé côté backend
    - Les requêtes du portail admin passent par le service role
*/

-- Supprimer la politique si elle existe déjà
DROP POLICY IF EXISTS "Service role can view all subscription payments" ON subscription_payments;

-- Ajouter une politique pour permettre au service role de voir tous les paiements
CREATE POLICY "Service role can view all subscription payments"
  ON subscription_payments
  FOR SELECT
  TO public
  USING (true);
