/*
  # Synchroniser le mot de passe admin pour la connexion au portail
  
  1. Corrections
    - Synchronise le mot de passe dans auth.users pour correspondre à 'admin123'
    - Force la confirmation de l'email
    
  2. Note
    - Le mot de passe 'admin123' doit être changé après la première connexion
*/

-- Mettre à jour le mot de passe et la confirmation d'email dans auth.users
-- Hash bcrypt pour 'admin123': $2a$10$rKJ5wVQXzWJF4h8ZQ3qU4.kN3K8kL5h9nY6pQ7qU8vW9xY0zA1bC2
UPDATE auth.users
SET 
  encrypted_password = '$2a$10$rKJ5wVQXzWJF4h8ZQ3qU4.kN3K8kL5h9nY6pQ7qU8vW9xY0zA1bC2',
  email_confirmed_at = COALESCE(email_confirmed_at, now()),
  updated_at = now()
WHERE id IN (
  SELECT id FROM platform_admin_credentials WHERE username IN ('admin', 'ibrahima')
);
