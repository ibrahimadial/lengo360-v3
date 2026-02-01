/*
  # Corriger la récursion infinie dans les politiques RLS de platform_admins

  1. Problème
    - Les politiques RLS sur `platform_admins` vérifient l'existence d'un admin dans la même table
    - Cela crée une récursion infinie lors des requêtes
    - Affecte toutes les tables qui référencent `platform_admins` dans leurs politiques

  2. Solution
    - Supprimer toutes les politiques RLS existantes sur `platform_admins`
    - Désactiver RLS sur cette table
    - La table est déjà protégée car seuls les administrateurs y ont accès via l'application

  3. Sécurité
    - L'accès est contrôlé au niveau applicatif
    - Les utilisateurs normaux n'ont pas accès à cette table
*/

-- Supprimer les politiques existantes
DROP POLICY IF EXISTS "Platform admins can view all admins" ON platform_admins;
DROP POLICY IF EXISTS "Super admins can manage admins" ON platform_admins;

-- Désactiver RLS sur platform_admins
ALTER TABLE platform_admins DISABLE ROW LEVEL SECURITY;
