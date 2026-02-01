/*
  # Permettre aux utilisateurs anonymes de voir les pays actifs
  
  1. Modifications
    - Ajouter une politique permettant aux utilisateurs anonymes (anon) de consulter les pays actifs
    - Cette politique est nécessaire pour la page de connexion où l'utilisateur n'est pas encore authentifié
  
  2. Sécurité
    - Seuls les pays actifs (is_active = true) sont visibles
    - Lecture seule (SELECT uniquement)
    - Aucune donnée sensible n'est exposée
*/

-- Supprimer l'ancienne politique restrictive
DROP POLICY IF EXISTS "Anyone can view active countries" ON active_countries;

-- Créer une nouvelle politique permettant la lecture pour les utilisateurs anonymes ET authentifiés
CREATE POLICY "Public can view active countries"
  ON active_countries
  FOR SELECT
  TO anon, authenticated
  USING (is_active = true);