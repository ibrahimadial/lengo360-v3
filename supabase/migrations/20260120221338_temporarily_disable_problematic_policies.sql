/*
  # Désactiver temporairement RLS sur profiles pour diagnostiquer
  
  1. Diagnostic
    - Désactive RLS sur profiles temporairement
    - Permet de tester la connexion sans les policies
    
  2. À RÉACTIVER après le test
*/

-- Désactiver RLS temporairement sur profiles
ALTER TABLE profiles DISABLE ROW LEVEL SECURITY;
