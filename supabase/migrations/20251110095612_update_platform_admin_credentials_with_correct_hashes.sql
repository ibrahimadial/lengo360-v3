/*
  # Update Platform Admin Credentials with Correct Password Hashes

  1. Changes
    - Update password hashes for default admin accounts
    - admin -> Admin@2024
    - ibrahima -> Ibrahima@2024

  2. Notes
    - Les mots de passe sont hashés avec bcrypt (salt rounds: 10)
*/

-- Update admin password hash
UPDATE platform_admin_credentials 
SET password_hash = '$2b$10$r4KdYzK9zqVmdEcrLRVknuwYg2vk6Me/4ZgOgEfNvnoHAFQ5qZ4gy'
WHERE username = 'admin';

-- Update ibrahima password hash
UPDATE platform_admin_credentials 
SET password_hash = '$2b$10$FvTRFpPVR.7HhZXZknxfe.zGPu1cMe0g4TXc3QJi.r.AFO5oBPLaK'
WHERE username = 'ibrahima';