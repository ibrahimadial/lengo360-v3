/*
  # Corriger le hash du mot de passe admin
  
  1. Corrections
    - Met à jour le hash bcrypt dans auth.users avec le hash correct pour 'admin123'
    - Hash généré et vérifié: $2b$10$TtqlcjeFJqOt3ZHH.6derunKlojYEdS2ZlQSVvtm/oZzz93JKrAuq
    
  2. Sécurité
    - Le mot de passe doit être changé après la première connexion
*/

-- Mettre à jour avec le hash CORRECT pour 'admin123'
UPDATE auth.users
SET 
  encrypted_password = '$2b$10$TtqlcjeFJqOt3ZHH.6derunKlojYEdS2ZlQSVvtm/oZzz93JKrAuq',
  updated_at = now()
WHERE id IN (
  SELECT id FROM platform_admin_credentials WHERE username = 'admin'
);

-- Aussi mettre à jour platform_admin_credentials pour garder la cohérence
UPDATE platform_admin_credentials
SET password_hash = '$2b$10$TtqlcjeFJqOt3ZHH.6derunKlojYEdS2ZlQSVvtm/oZzz93JKrAuq'
WHERE username = 'admin';
