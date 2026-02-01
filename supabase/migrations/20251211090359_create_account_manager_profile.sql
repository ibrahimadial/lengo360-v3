/*
  # Create Account Manager Profile Table

  1. New Tables
    - `account_manager_profile`
      - `id` (uuid, primary key)
      - `name` (text) - Full name of the account manager
      - `title` (text) - Job title
      - `email` (text) - Contact email
      - `phone` (text) - Contact phone number
      - `photo_url` (text) - URL to profile photo
      - `availability` (text) - Current availability status
      - `bio` (text) - Biography and description
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  2. Security
    - Disable RLS (only portal admins can access via service role)
*/

CREATE TABLE IF NOT EXISTS account_manager_profile (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  title text NOT NULL,
  email text NOT NULL,
  phone text NOT NULL,
  photo_url text DEFAULT '',
  availability text DEFAULT 'Disponible',
  bio text DEFAULT '',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE account_manager_profile DISABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION update_account_manager_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER account_manager_updated_at_trigger
  BEFORE UPDATE ON account_manager_profile
  FOR EACH ROW
  EXECUTE FUNCTION update_account_manager_updated_at();

INSERT INTO account_manager_profile (name, title, email, phone, bio)
VALUES (
  'Marie-Claire Koné',
  'Gestionnaire de Compte VIP',
  'marie.kone@lengo360.com',
  '+225 07 00 00 00 00',
  'Experte en gestion de comptes premium avec plus de 10 ans d''expérience dans l''accompagnement des entreprises.'
)
ON CONFLICT DO NOTHING;
