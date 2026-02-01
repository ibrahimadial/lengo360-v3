/*
  # Create Active Countries System

  1. New Tables
    - `active_countries`
      - `id` (uuid, primary key)
      - `country_name` (text) - Name of the country
      - `country_code` (text) - Phone country code (e.g., +224)
      - `country_flag` (text) - Flag emoji
      - `is_active` (boolean) - Whether the country is active
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  2. Security
    - Enable RLS on `active_countries` table
    - Add policies for public read access
    - Add policies for platform admins to manage countries

  3. Initial Data
    - Insert Guinea as the default active country
    - Insert other West African countries as inactive
*/

CREATE TABLE IF NOT EXISTS active_countries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  country_name text NOT NULL,
  country_code text NOT NULL UNIQUE,
  country_flag text NOT NULL,
  is_active boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE active_countries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view active countries"
  ON active_countries
  FOR SELECT
  USING (true);

CREATE POLICY "Platform admins can insert countries"
  ON active_countries
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Platform admins can update countries"
  ON active_countries
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Platform admins can delete countries"
  ON active_countries
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE user_id = auth.uid()
    )
  );

INSERT INTO active_countries (country_name, country_code, country_flag, is_active)
VALUES
  ('Guinée', '+224', '🇬🇳', true),
  ('Sénégal', '+221', '🇸🇳', false),
  ('Mali', '+223', '🇲🇱', false),
  ('Côte d''Ivoire', '+225', '🇨🇮', false),
  ('Burkina Faso', '+226', '🇧🇫', false),
  ('Niger', '+227', '🇳🇪', false),
  ('Togo', '+228', '🇹🇬', false),
  ('Bénin', '+229', '🇧🇯', false),
  ('Gambie', '+220', '🇬🇲', false),
  ('Mauritanie', '+222', '🇲🇷', false),
  ('Libéria', '+231', '🇱🇷', false),
  ('Sierra Leone', '+232', '🇸🇱', false),
  ('Ghana', '+233', '🇬🇭', false),
  ('Nigeria', '+234', '🇳🇬', false),
  ('Guinée-Bissau', '+245', '🇬🇼', false)
ON CONFLICT (country_code) DO NOTHING;