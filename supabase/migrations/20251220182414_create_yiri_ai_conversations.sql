/*
  # Create Yiri AI Conversations History System

  1. New Tables
    - `yiri_ai_conversations`
      - `id` (uuid, primary key)
      - `company_id` (uuid, references companies)
      - `user_id` (uuid, references profiles)
      - `title` (text) - Title of the conversation
      - `assistance_type` (text) - Type: decision or writing
      - `last_message` (text) - Preview of last message
      - `messages_count` (integer) - Number of messages
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

    - `yiri_ai_messages`
      - `id` (uuid, primary key)
      - `conversation_id` (uuid, references yiri_ai_conversations)
      - `role` (text) - user or assistant
      - `content` (text) - Message content
      - `created_at` (timestamptz)

  2. Security
    - Enable RLS on both tables
    - Users can only access their own company's conversations
*/

-- Create conversations table
CREATE TABLE IF NOT EXISTS yiri_ai_conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  title text NOT NULL,
  assistance_type text CHECK (assistance_type IN ('decision', 'writing')) NOT NULL,
  last_message text,
  messages_count integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create messages table
CREATE TABLE IF NOT EXISTS yiri_ai_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid REFERENCES yiri_ai_conversations(id) ON DELETE CASCADE NOT NULL,
  role text CHECK (role IN ('user', 'assistant')) NOT NULL,
  content text NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_yiri_conversations_company ON yiri_ai_conversations(company_id);
CREATE INDEX IF NOT EXISTS idx_yiri_conversations_user ON yiri_ai_conversations(user_id);
CREATE INDEX IF NOT EXISTS idx_yiri_messages_conversation ON yiri_ai_messages(conversation_id);

-- Enable RLS
ALTER TABLE yiri_ai_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE yiri_ai_messages ENABLE ROW LEVEL SECURITY;

-- RLS Policies for conversations
CREATE POLICY "Users can view own company conversations"
  ON yiri_ai_conversations FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can create own conversations"
  ON yiri_ai_conversations FOR INSERT
  TO authenticated
  WITH CHECK (
    user_id = auth.uid() AND
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can update own conversations"
  ON yiri_ai_conversations FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can delete own conversations"
  ON yiri_ai_conversations FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());

-- RLS Policies for messages
CREATE POLICY "Users can view messages from own company conversations"
  ON yiri_ai_messages FOR SELECT
  TO authenticated
  USING (
    conversation_id IN (
      SELECT id FROM yiri_ai_conversations
      WHERE company_id IN (
        SELECT company_id FROM profiles WHERE id = auth.uid()
      )
    )
  );

CREATE POLICY "Users can create messages in own conversations"
  ON yiri_ai_messages FOR INSERT
  TO authenticated
  WITH CHECK (
    conversation_id IN (
      SELECT id FROM yiri_ai_conversations
      WHERE user_id = auth.uid()
    )
  );

-- Function to update conversation updated_at
CREATE OR REPLACE FUNCTION update_yiri_conversation_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE yiri_ai_conversations
  SET
    updated_at = now(),
    messages_count = (
      SELECT COUNT(*) FROM yiri_ai_messages WHERE conversation_id = NEW.conversation_id
    ),
    last_message = NEW.content
  WHERE id = NEW.conversation_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to update conversation on new message
CREATE TRIGGER update_conversation_on_message
  AFTER INSERT ON yiri_ai_messages
  FOR EACH ROW
  EXECUTE FUNCTION update_yiri_conversation_timestamp();
