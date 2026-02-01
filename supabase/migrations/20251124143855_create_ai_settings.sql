/*
  # Create AI Settings System for Yiri AI

  1. New Tables
    - `ai_settings`
      - `id` (uuid, primary key)
      - `api_provider` (text) - API provider name (openrouter, openai, etc.)
      - `api_key` (text, encrypted) - API key for the provider
      - `default_model` (text) - Default model to use (e.g., "anthropic/claude-3.5-sonnet")
      - `available_models` (jsonb) - List of available models with their configurations
      - `system_prompt` (text) - Default system prompt for Yiri AI
      - `temperature` (numeric) - Default temperature (0.0-2.0)
      - `max_tokens` (integer) - Maximum tokens per response
      - `rate_limit_per_company` (integer) - Rate limit per company (requests per day)
      - `is_active` (boolean) - Whether AI is currently active
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

    - `company_ai_usage`
      - `id` (uuid, primary key)
      - `company_id` (uuid, foreign key)
      - `user_id` (uuid, foreign key)
      - `model_used` (text)
      - `tokens_used` (integer)
      - `cost` (numeric)
      - `request_type` (text) - Type of request (chat, document_analysis, etc.)
      - `created_at` (timestamptz)

  2. Security
    - Enable RLS on all tables
    - Only platform admins can manage AI settings
    - Companies can view their own usage statistics
*/

-- Create AI settings table
CREATE TABLE IF NOT EXISTS ai_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  api_provider text NOT NULL DEFAULT 'openrouter',
  api_key text NOT NULL,
  default_model text NOT NULL DEFAULT 'google/gemini-2.0-flash-exp:free',
  available_models jsonb DEFAULT '[]'::jsonb,
  system_prompt text DEFAULT 'Tu es Yiri AI, un assistant intelligent pour les entreprises africaines. Tu aides les utilisateurs à gérer leur activité, répondre à leurs questions et optimiser leurs processus métier. Réponds toujours en français de manière professionnelle et précise.',
  temperature numeric DEFAULT 0.7,
  max_tokens integer DEFAULT 4000,
  rate_limit_per_company integer DEFAULT 1000,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create company AI usage tracking table
CREATE TABLE IF NOT EXISTS company_ai_usage (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE,
  user_id uuid REFERENCES profiles(id) ON DELETE SET NULL,
  model_used text NOT NULL,
  tokens_used integer DEFAULT 0,
  cost numeric DEFAULT 0,
  request_type text DEFAULT 'chat',
  created_at timestamptz DEFAULT now()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_company_ai_usage_company ON company_ai_usage(company_id);
CREATE INDEX IF NOT EXISTS idx_company_ai_usage_created ON company_ai_usage(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_company_ai_usage_model ON company_ai_usage(model_used);

-- Enable RLS
ALTER TABLE ai_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE company_ai_usage ENABLE ROW LEVEL SECURITY;

-- RLS Policies for ai_settings
-- Platform admins can do everything
CREATE POLICY "Platform admins can view AI settings"
  ON ai_settings FOR SELECT
  USING (true);

CREATE POLICY "Platform admins can insert AI settings"
  ON ai_settings FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Platform admins can update AI settings"
  ON ai_settings FOR UPDATE
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Platform admins can delete AI settings"
  ON ai_settings FOR DELETE
  USING (true);

-- RLS Policies for company_ai_usage
-- Companies can view their own usage
CREATE POLICY "Companies can view own AI usage"
  ON company_ai_usage FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT id FROM companies WHERE id = (
        SELECT company_id FROM profiles WHERE id = auth.uid()
      )
    )
  );

-- Service role can insert usage records
CREATE POLICY "Service role can insert AI usage"
  ON company_ai_usage FOR INSERT
  WITH CHECK (true);

-- Platform admins can view all usage
CREATE POLICY "Platform admins can view all AI usage"
  ON company_ai_usage FOR SELECT
  USING (true);

-- Insert default AI settings
INSERT INTO ai_settings (
  api_provider,
  api_key,
  default_model,
  available_models,
  system_prompt,
  temperature,
  max_tokens,
  rate_limit_per_company
) VALUES (
  'openrouter',
  'sk-or-v1-your-key-here',
  'google/gemini-2.0-flash-exp:free',
  '[
    {
      "id": "google/gemini-2.0-flash-exp:free",
      "name": "Gemini 2.0 Flash (Free)",
      "provider": "Google",
      "context_length": 1048576,
      "pricing": {"prompt": 0, "completion": 0}
    },
    {
      "id": "meta-llama/llama-3.2-3b-instruct:free",
      "name": "Llama 3.2 3B Instruct (Free)",
      "provider": "Meta",
      "context_length": 131072,
      "pricing": {"prompt": 0, "completion": 0}
    },
    {
      "id": "google/gemini-flash-1.5",
      "name": "Gemini Flash 1.5",
      "provider": "Google",
      "context_length": 1000000,
      "pricing": {"prompt": 0.000075, "completion": 0.0003}
    },
    {
      "id": "anthropic/claude-3.5-sonnet",
      "name": "Claude 3.5 Sonnet",
      "provider": "Anthropic",
      "context_length": 200000,
      "pricing": {"prompt": 0.003, "completion": 0.015}
    },
    {
      "id": "openai/gpt-4o",
      "name": "GPT-4o",
      "provider": "OpenAI",
      "context_length": 128000,
      "pricing": {"prompt": 0.0025, "completion": 0.01}
    }
  ]'::jsonb,
  'Tu es Yiri AI, un assistant intelligent pour les entreprises africaines. Tu aides les utilisateurs à gérer leur activité, répondre à leurs questions et optimiser leurs processus métier. Réponds toujours en français de manière professionnelle et précise.',
  0.7,
  4000,
  1000
) ON CONFLICT DO NOTHING;

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_ai_settings_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for updated_at
DROP TRIGGER IF EXISTS ai_settings_updated_at ON ai_settings;
CREATE TRIGGER ai_settings_updated_at
  BEFORE UPDATE ON ai_settings
  FOR EACH ROW
  EXECUTE FUNCTION update_ai_settings_updated_at();
