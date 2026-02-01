/*
  # Insertion des administrateurs par défaut du portail

  1. Comptes créés
    - admin (Super Admin) - admin@lengo360.com / admin123

  2. Rôles disponibles
    - super_admin: Accès complet à toutes les fonctionnalités
    - admin: Gestion des entreprises et paramètres
    - finance: Gestion financière et abonnements
    - account_manager: Gestion clients VIP
    - support: Support client

  3. Notes
    - Les mots de passe sont hashés avec bcrypt
    - Changez les mots de passe après la première connexion
*/

-- Insérer l'administrateur principal
INSERT INTO platform_admins (username, password_hash, email, full_name, role, is_active) VALUES
  -- Super Admin principal
  ('admin', '$2b$10$wWxy9QshOmk73vp2PV3Rc.XzjJO7YAA2rCVoKsZnOXeA1tfy86SY6', 'admin@lengo360.com', 'Super Administrateur', 'super_admin', true)
ON CONFLICT (username) DO UPDATE
SET
  password_hash = EXCLUDED.password_hash,
  email = EXCLUDED.email,
  full_name = EXCLUDED.full_name,
  role = EXCLUDED.role,
  is_active = EXCLUDED.is_active;
