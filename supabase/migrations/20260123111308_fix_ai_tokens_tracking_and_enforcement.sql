/*
  # Fix AI Tokens Tracking and Enforcement

  1. Changes
    - Ensure all existing companies have ai_tokens_balance record
    - Add better logging for token usage
    - Fix any companies with NULL balance
    - Add index for better performance on usage queries

  2. Security
    - Maintains existing RLS policies
    - Ensures token enforcement is strict
*/

-- Ensure all companies have a token balance record
DO $$
DECLARE
  company_record RECORD;
BEGIN
  FOR company_record IN
    SELECT id FROM companies
    WHERE NOT EXISTS (
      SELECT 1 FROM ai_tokens_balance
      WHERE company_id = companies.id
    )
  LOOP
    INSERT INTO ai_tokens_balance (company_id, tokens_balance, total_purchased, total_used)
    VALUES (company_record.id, 100, 0, 0)
    ON CONFLICT (company_id) DO NOTHING;
  END LOOP;
END $$;

-- Add cost column to ai_usage_logs if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'ai_usage_logs' AND column_name = 'cost'
  ) THEN
    ALTER TABLE ai_usage_logs ADD COLUMN cost decimal(10,4) DEFAULT 0;
  END IF;
END $$;

-- Update the deduct_ai_tokens function to be more strict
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
  v_result json;
BEGIN
  -- Get current balance with row lock
  SELECT tokens_balance INTO v_current_balance
  FROM ai_tokens_balance
  WHERE company_id = p_company_id
  FOR UPDATE;

  -- Check if balance exists, if not create it with 100 free tokens
  IF v_current_balance IS NULL THEN
    INSERT INTO ai_tokens_balance (company_id, tokens_balance, total_purchased, total_used)
    VALUES (p_company_id, 100, 0, 0)
    RETURNING tokens_balance INTO v_current_balance;
  END IF;

  -- STRICT CHECK: Must have enough tokens
  IF v_current_balance < p_tokens_used THEN
    RETURN json_build_object(
      'success', false,
      'error', 'insufficient_tokens',
      'message', 'Tokens insuffisants. Veuillez acheter un pack de tokens pour continuer.',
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

  -- Get new balance
  SELECT tokens_balance INTO v_current_balance
  FROM ai_tokens_balance
  WHERE company_id = p_company_id;

  -- Log usage with cost estimation (rough estimate)
  INSERT INTO ai_usage_logs (
    company_id,
    user_id,
    tokens_used,
    assistance_type,
    model_used,
    prompt_length,
    response_length,
    cost
  ) VALUES (
    p_company_id,
    p_user_id,
    p_tokens_used,
    p_assistance_type,
    p_model_used,
    p_prompt_length,
    p_response_length,
    p_tokens_used * 0.01
  );

  -- Return success with new balance
  RETURN json_build_object(
    'success', true,
    'balance', v_current_balance,
    'tokens_used', p_tokens_used,
    'message', 'Token déduit avec succès'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Add index for better performance on usage stats queries
CREATE INDEX IF NOT EXISTS idx_ai_usage_logs_created_company
  ON ai_usage_logs(created_at DESC, company_id);

CREATE INDEX IF NOT EXISTS idx_ai_usage_logs_company_created
  ON ai_usage_logs(company_id, created_at DESC);

-- Add comment
COMMENT ON FUNCTION deduct_ai_tokens IS 'Deducts AI tokens from company balance with strict enforcement. Returns error if insufficient tokens.';
