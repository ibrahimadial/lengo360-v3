/*
  # Réactiver RLS sur profiles
  
  1. Sécurité
    - Réactive RLS sur la table profiles
    - Le portail admin utilisera une approche différente
*/

-- Réactiver RLS sur profiles
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
