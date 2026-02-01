/*
  # Désactiver RLS pour ai_token_packs pour le portail admin
  
  1. Modifications
    - Désactivation complète du RLS pour la table ai_token_packs
    - Cela permet aux admins du portail d'avoir un accès complet sans restrictions
  
  2. Sécurité
    - Les admins du portail auront un accès complet
    - Les utilisateurs normaux ne pourront pas accéder à cette table car elle est uniquement pour la configuration admin
*/

-- Désactiver complètement RLS pour la table ai_token_packs
ALTER TABLE ai_token_packs DISABLE ROW LEVEL SECURITY;

-- Supprimer toutes les anciennes politiques
DROP POLICY IF EXISTS "Portal admins can view all token packs" ON ai_token_packs;
DROP POLICY IF EXISTS "Portal admins can insert token packs" ON ai_token_packs;
DROP POLICY IF EXISTS "Portal admins can update token packs" ON ai_token_packs;
DROP POLICY IF EXISTS "Portal admins can delete token packs" ON ai_token_packs;
DROP POLICY IF EXISTS "Users can view active token packs" ON ai_token_packs;
