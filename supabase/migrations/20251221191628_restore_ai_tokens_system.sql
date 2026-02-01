/*
  # Restore AI Tokens System

  1. New Tables
    - `ai_tokens_balance` - Companies' AI token balance
    - `ai_token_packs` - Available token packs for purchase
    - `ai_token_purchases` - Token purchase history
    - `ai_usage_logs` - AI usage tracking

  2. Security
    - Disable RLS for portal admin access
    - Companies can only access their own data through edge functions

  3. Features
    - Each company gets 100 free tokens on first access
    - Token packs available for purchase
    - Usage tracking per request
*/

-- Create ai_tokens_balance table
CREATE TABLE IF NOT EXISTS ai_tokens_balance (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE NOT NULL UNIQUE,
  tokens_balance integer DEFAULT 100 NOT NULL CHECK (tokens_balance >= 0),
  total_purchased integer DEFAULT 0 NOT NULL,
  total_used integer DEFAULT 0 NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create ai_token_packs table
CREATE TABLE IF NOT EXISTS ai_token_packs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  tokens_amount integer NOT NULL CHECK (tokens_amount > 0),
  price decimal(10,2) NOT NULL CHECK (price >= 0),
  currency text DEFAULT 'XOF' NOT NULL,
  is_active boolean DEFAULT true NOT NULL,
  description text,
  sort_order integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create ai_token_purchases table
CREATE TABLE IF NOT EXISTS ai_token_purchases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE NOT NULL,
  pack_id uuid REFERENCES ai_token_packs(id) ON DELETE SET NULL,
  tokens_amount integer NOT NULL,
  price_paid decimal(10,2) NOT NULL,
  currency text DEFAULT 'XOF' NOT NULL,
  payment_method text,
  payment_reference text,
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'failed', 'cancelled')),
  purchased_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now()
);

-- Create ai_usage_logs table
CREATE TABLE IF NOT EXISTS ai_usage_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  tokens_used integer NOT NULL CHECK (tokens_used > 0),
  assistance_type text CHECK (assistance_type IN ('decision', 'writing', 'receipt_scan')),
  model_used text,
  prompt_length integer,
  response_length integer,
  created_at timestamptz DEFAULT now()
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_ai_tokens_balance_company ON ai_tokens_balance(company_id);
CREATE INDEX IF NOT EXISTS idx_ai_token_purchases_company ON ai_token_purchases(company_id);
CREATE INDEX IF NOT EXISTS idx_ai_token_purchases_status ON ai_token_purchases(status);
CREATE INDEX IF NOT EXISTS idx_ai_usage_logs_company ON ai_usage_logs(company_id);
CREATE INDEX IF NOT EXISTS idx_ai_usage_logs_user ON ai_usage_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_ai_usage_logs_created ON ai_usage_logs(created_at);

-- Disable RLS for portal admin access
ALTER TABLE ai_tokens_balance DISABLE ROW LEVEL SECURITY;
ALTER TABLE ai_token_packs DISABLE ROW LEVEL SECURITY;
ALTER TABLE ai_token_purchases DISABLE ROW LEVEL SECURITY;
ALTER TABLE ai_usage_logs DISABLE ROW LEVEL SECURITY;

-- Insert default token packs
INSERT INTO ai_token_packs (name, tokens_amount, price, currency, description, sort_order, is_active) VALUES
  ('Pack Starter', 500, 5000, 'XOF', 'Idéal pour découvrir Yiri AI - 500 tokens', 1, true),
  ('Pack Business', 2000, 18000, 'XOF', 'Pour un usage régulier - 2000 tokens (10% de réduction)', 2, true),
  ('Pack Professional', 5000, 40000, 'XOF', 'Pour un usage intensif - 5000 tokens (20% de réduction)', 3, true),
  ('Pack Enterprise', 15000, 105000, 'XOF', 'Pour les grandes entreprises - 15000 tokens (30% de réduction)', 4, true)
ON CONFLICT DO NOTHING;

-- Function to initialize token balance for a company
CREATE OR REPLACE FUNCTION initialize_company_tokens()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO ai_tokens_balance (company_id, tokens_balance, total_purchased, total_used)
  VALUES (NEW.id, 100, 0, 0)
  ON CONFLICT (company_id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to auto-create token balance for new companies
DROP TRIGGER IF EXISTS trigger_initialize_company_tokens ON companies;
CREATE TRIGGER trigger_initialize_company_tokens
  AFTER INSERT ON companies
  FOR EACH ROW
  EXECUTE FUNCTION initialize_company_tokens();

-- Function to deduct tokens
CREATE OR REPLACE FUNCTION deduct_ai_tokens(
  p_company_id uuid,
  p_user_id uuid,
  p_tokens_used integer,
  p_assistance_type text,
  p_model_used text,
  p_prompt_length integer,
  p_response_length integer
)
RETURNS json AS $$
DECLARE
  v_current_balance integer;
BEGIN
  -- Get current balance
  SELECT tokens_balance INTO v_current_balance
  FROM ai_tokens_balance
  WHERE company_id = p_company_id
  FOR UPDATE;

  -- Check if balance exists, if not create it
  IF v_current_balance IS NULL THEN
    INSERT INTO ai_tokens_balance (company_id, tokens_balance, total_purchased, total_used)
    VALUES (p_company_id, 100, 0, 0);
    v_current_balance := 100;
  END IF;

  -- Check if enough tokens
  IF v_current_balance < p_tokens_used THEN
    RETURN json_build_object(
      'success', false,
      'error', 'insufficient_tokens',
      'balance', v_current_balance,
      'required', p_tokens_used
    );
  END IF;

  -- Deduct tokens
  UPDATE ai_tokens_balance
  SET 
    tokens_balance = tokens_balance - p_tokens_used,
    total_used = total_used + p_tokens_used,
    updated_at = now()
  WHERE company_id = p_company_id;

  -- Log usage
  INSERT INTO ai_usage_logs (
    company_id, user_id, tokens_used, assistance_type,
    model_used, prompt_length, response_length
  ) VALUES (
    p_company_id, p_user_id, p_tokens_used, p_assistance_type,
    p_model_used, p_prompt_length, p_response_length
  );

  -- Return success with new balance
  RETURN json_build_object(
    'success', true,
    'balance', v_current_balance - p_tokens_used,
    'used', p_tokens_used
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to add tokens after purchase
CREATE OR REPLACE FUNCTION add_purchased_tokens(p_purchase_id uuid)
RETURNS json AS $$
DECLARE
  v_company_id uuid;
  v_tokens_amount integer;
  v_status text;
BEGIN
  SELECT company_id, tokens_amount, status
  INTO v_company_id, v_tokens_amount, v_status
  FROM ai_token_purchases
  WHERE id = p_purchase_id;

  IF v_status != 'completed' THEN
    RETURN json_build_object('success', false, 'error', 'purchase_not_completed');
  END IF;

  UPDATE ai_tokens_balance
  SET 
    tokens_balance = tokens_balance + v_tokens_amount,
    total_purchased = total_purchased + v_tokens_amount,
    updated_at = now()
  WHERE company_id = v_company_id;

  RETURN json_build_object('success', true, 'tokens_added', v_tokens_amount);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
