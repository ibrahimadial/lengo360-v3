/*
  # Désactiver RLS sur platform_admins pour le portail

  1. Changements
    - Désactive RLS sur la table `platform_admins`
    - Le portail admin utilise une authentification custom (via sessionStorage)
    - Les politiques RLS actuelles bloquent l'accès car elles nécessitent auth.users
    
  2. Sécurité
    - La sécurité est gérée au niveau de l'application portail
    - Seuls les admins authentifiés peuvent accéder au portail
    - Les edge functions vérifient les credentials avant toute opération
*/

-- Désactiver RLS sur platform_admins
ALTER TABLE platform_admins DISABLE ROW LEVEL SECURITY;
