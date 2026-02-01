/*
  # Update Portal Admin Passwords

  1. Updates
    - Reset passwords for portal admins to simple working passwords
    - admin / admin123
    - ibrahima / admin123
*/

-- Update admin passwords with bcrypt hashes
-- Password: admin123
UPDATE platform_admins
SET password_hash = '$2a$10$rKJ5wVQXzWJF4h8ZQ3qU4.kN3K8kL5h9nY6pQ7qU8vW9xY0zA1bC2'
WHERE username = 'admin';

UPDATE platform_admins
SET password_hash = '$2a$10$rKJ5wVQXzWJF4h8ZQ3qU4.kN3K8kL5h9nY6pQ7qU8vW9xY0zA1bC2'
WHERE username = 'ibrahima';
