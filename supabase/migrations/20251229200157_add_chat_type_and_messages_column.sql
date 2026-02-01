/*
  # Add chat type and messages column to Yiri AI conversations

  1. Changes
    - Add 'chat' as allowed assistance_type
    - Add messages (jsonb) column to store conversation messages
    - Add tokens_used column to track usage

  2. Security
    - No changes to RLS policies
*/

-- Drop existing constraint
ALTER TABLE yiri_ai_conversations 
  DROP CONSTRAINT IF EXISTS yiri_ai_conversations_assistance_type_check;

-- Add new constraint with 'chat' type
ALTER TABLE yiri_ai_conversations 
  ADD CONSTRAINT yiri_ai_conversations_assistance_type_check 
  CHECK (assistance_type IN ('decision', 'writing', 'chat'));

-- Add messages column if not exists
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'yiri_ai_conversations' AND column_name = 'messages'
  ) THEN
    ALTER TABLE yiri_ai_conversations ADD COLUMN messages jsonb DEFAULT '[]'::jsonb;
  END IF;
END $$;

-- Add tokens_used column if not exists
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'yiri_ai_conversations' AND column_name = 'tokens_used'
  ) THEN
    ALTER TABLE yiri_ai_conversations ADD COLUMN tokens_used integer DEFAULT 0;
  END IF;
END $$;
