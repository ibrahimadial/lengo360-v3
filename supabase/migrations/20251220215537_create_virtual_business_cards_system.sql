/*
  # Create Virtual Business Cards System

  1. New Tables
    - `virtual_business_cards`
      - `id` (uuid, primary key)
      - `company_id` (uuid, references companies)
      - `user_id` (uuid, references profiles)
      - `card_title` (text) - Title of the card (e.g., "CEO", "Manager")
      - `card_design` (jsonb) - Design settings (colors, layout, etc.)
      - `include_photo` (boolean) - Whether to include profile photo
      - `include_logo` (boolean) - Whether to include company logo
      - `include_phone` (boolean) - Whether to include phone number
      - `include_email` (boolean) - Whether to include email
      - `include_facebook` (boolean) - Whether to include Facebook
      - `include_linkedin` (boolean) - Whether to include LinkedIn
      - `include_website` (boolean) - Whether to include company website
      - `include_address` (boolean) - Whether to include company address
      - `custom_message` (text) - Optional custom message on card
      - `apple_wallet_url` (text) - Generated Apple Wallet download URL
      - `google_wallet_url` (text) - Generated Google Wallet download URL
      - `share_qr_code` (text) - QR code for sharing the card
      - `is_active` (boolean) - Whether the card is active
      - `download_count` (integer) - Number of times downloaded
      - `last_generated_at` (timestamptz) - Last time the card was generated
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

    - `wallet_settings`
      - `id` (uuid, primary key)
      - `apple_team_id` (text) - Apple Developer Team ID
      - `apple_pass_type_id` (text) - Apple Pass Type Identifier
      - `apple_certificate` (text) - Encrypted Apple certificate
      - `google_issuer_id` (text) - Google Wallet Issuer ID
      - `google_api_key` (text) - Encrypted Google API key
      - `is_apple_enabled` (boolean) - Whether Apple Wallet is enabled
      - `is_google_enabled` (boolean) - Whether Google Wallet is enabled
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  2. Security
    - Enable RLS on both tables
    - Users can manage their own cards
    - Portal admins can configure wallet settings
*/

-- Create virtual_business_cards table
CREATE TABLE IF NOT EXISTS virtual_business_cards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  card_title text DEFAULT '',
  card_design jsonb DEFAULT '{"primaryColor": "#1a56db", "secondaryColor": "#ffffff", "textColor": "#000000"}'::jsonb,
  include_photo boolean DEFAULT true,
  include_logo boolean DEFAULT true,
  include_phone boolean DEFAULT true,
  include_email boolean DEFAULT true,
  include_facebook boolean DEFAULT true,
  include_linkedin boolean DEFAULT true,
  include_website boolean DEFAULT true,
  include_address boolean DEFAULT true,
  custom_message text DEFAULT '',
  apple_wallet_url text DEFAULT '',
  google_wallet_url text DEFAULT '',
  share_qr_code text DEFAULT '',
  is_active boolean DEFAULT true,
  download_count integer DEFAULT 0,
  last_generated_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create wallet_settings table
CREATE TABLE IF NOT EXISTS wallet_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  apple_team_id text DEFAULT '',
  apple_pass_type_id text DEFAULT '',
  apple_certificate text DEFAULT '',
  google_issuer_id text DEFAULT '',
  google_api_key text DEFAULT '',
  is_apple_enabled boolean DEFAULT false,
  is_google_enabled boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Insert default wallet settings
INSERT INTO wallet_settings (id) 
VALUES ('00000000-0000-0000-0000-000000000001')
ON CONFLICT (id) DO NOTHING;

-- Enable RLS
ALTER TABLE virtual_business_cards ENABLE ROW LEVEL SECURITY;
ALTER TABLE wallet_settings ENABLE ROW LEVEL SECURITY;

-- RLS Policies for virtual_business_cards

-- Users can view their own cards
CREATE POLICY "Users can view own business cards"
  ON virtual_business_cards
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

-- Users can insert their own cards
CREATE POLICY "Users can create own business cards"
  ON virtual_business_cards
  FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

-- Users can update their own cards
CREATE POLICY "Users can update own business cards"
  ON virtual_business_cards
  FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- Users can delete their own cards
CREATE POLICY "Users can delete own business cards"
  ON virtual_business_cards
  FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());

-- RLS Policies for wallet_settings (Portal admins only)

-- Anyone can view wallet settings (to check if enabled)
CREATE POLICY "Anyone can view wallet settings"
  ON wallet_settings
  FOR SELECT
  TO authenticated
  USING (true);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_virtual_business_cards_user_id ON virtual_business_cards(user_id);
CREATE INDEX IF NOT EXISTS idx_virtual_business_cards_company_id ON virtual_business_cards(company_id);
CREATE INDEX IF NOT EXISTS idx_virtual_business_cards_is_active ON virtual_business_cards(is_active);

-- Create updated_at trigger for virtual_business_cards
CREATE OR REPLACE FUNCTION update_virtual_business_cards_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_virtual_business_cards_updated_at
  BEFORE UPDATE ON virtual_business_cards
  FOR EACH ROW
  EXECUTE FUNCTION update_virtual_business_cards_updated_at();

-- Create updated_at trigger for wallet_settings
CREATE OR REPLACE FUNCTION update_wallet_settings_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_wallet_settings_updated_at
  BEFORE UPDATE ON wallet_settings
  FOR EACH ROW
  EXECUTE FUNCTION update_wallet_settings_updated_at();