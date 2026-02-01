/*
  # Add Z.ai Provider Settings

  1. Changes
    - Add `active_provider` field to choose between 'openrouter' and 'zai'
    - Add `zai_api_key` field for Z.ai API key
    - Add `zai_model` field for Z.ai model selection
    - Update default provider to 'openrouter'

  2. Notes
    - Users can toggle between OpenRouter and Z.ai
    - Only one provider can be active at a time
    - Each provider has its own API key
*/

DO $$
BEGIN
  -- Add active_provider column if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'ai_settings' AND column_name = 'active_provider'
  ) THEN
    ALTER TABLE ai_settings ADD COLUMN active_provider text DEFAULT 'openrouter' CHECK (active_provider IN ('openrouter', 'zai'));
  END IF;

  -- Add zai_api_key column if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'ai_settings' AND column_name = 'zai_api_key'
  ) THEN
    ALTER TABLE ai_settings ADD COLUMN zai_api_key text;
  END IF;

  -- Add zai_model column if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'ai_settings' AND column_name = 'zai_model'
  ) THEN
    ALTER TABLE ai_settings ADD COLUMN zai_model text DEFAULT 'glm-4.5-air';
  END IF;
END $$;