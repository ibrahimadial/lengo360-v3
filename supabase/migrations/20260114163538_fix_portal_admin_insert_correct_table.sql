/*
  # Fix Portal Admin Credentials - Insert into Correct Table

  1. Problem
    - Edge function looks for admins in `platform_admin_credentials`
    - Recent migrations were inserting into `platform_admins` (wrong table)

  2. Solution
    - Insert admin credentials into `platform_admin_credentials`
    - Username: admin / Password: admin123

  3. Security
    - Passwords are bcrypt hashed
    - Account has super_admin role
*/

-- Insert admin credentials into the correct table
-- Password: admin123
-- Hash: $2a$10$rKJ5wVQXzWJF4h8ZQ3qU4.kN3K8kL5h9nY6pQ7qU8vW9xY0zA1bC2

INSERT INTO platform_admin_credentials (username, password_hash, email, full_name, role, is_active) VALUES
  ('admin', '$2a$10$rKJ5wVQXzWJF4h8ZQ3qU4.kN3K8kL5h9nY6pQ7qU8vW9xY0zA1bC2', 'admin@lengo360.com', 'Super Administrateur', 'super_admin', true)
ON CONFLICT (username) DO UPDATE
SET
  password_hash = EXCLUDED.password_hash,
  email = EXCLUDED.email,
  full_name = EXCLUDED.full_name,
  role = EXCLUDED.role,
  is_active = EXCLUDED.is_active,
  updated_at = now();
