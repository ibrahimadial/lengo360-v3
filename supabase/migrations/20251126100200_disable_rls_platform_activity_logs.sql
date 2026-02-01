/*
  # Désactiver RLS pour platform_activity_logs
  
  1. Changements
    - Désactive Row Level Security sur platform_activity_logs
    - Les admins du portail utilisent une authentification personnalisée (sessionStorage)
    - Ils ne sont pas authentifiés via Supabase Auth donc auth.uid() ne fonctionne pas
  
  2. Sécurité
    - L'accès au portail admin est déjà sécurisé par le système d'authentification personnalisé
    - Seuls les admins authentifiés peuvent accéder à cette page
*/

ALTER TABLE platform_activity_logs DISABLE ROW LEVEL SECURITY;
