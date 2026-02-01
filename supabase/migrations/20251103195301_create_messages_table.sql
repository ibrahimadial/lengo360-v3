/*
  # Create Messages Table

  1. New Tables
    - `conversations`
      - `id` (uuid, primary key)
      - `company1_id` (uuid, foreign key to companies)
      - `company2_id` (uuid, foreign key to companies)
      - `last_message_at` (timestamptz) - Last message timestamp
      - `created_at` (timestamptz)
      
    - `messages`
      - `id` (uuid, primary key)
      - `conversation_id` (uuid, foreign key to conversations)
      - `sender_company_id` (uuid, foreign key to companies)
      - `sender_user_id` (uuid, foreign key to auth.users)
      - `content` (text) - Message content
      - `read` (boolean) - Message read status
      - `read_at` (timestamptz) - When message was read
      - `created_at` (timestamptz)

  2. Security
    - Enable RLS on both tables
    - Add policies for companies to access their conversations and messages
*/

CREATE TABLE IF NOT EXISTS conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company1_id uuid REFERENCES companies(id) NOT NULL,
  company2_id uuid REFERENCES companies(id) NOT NULL,
  last_message_at timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now(),
  UNIQUE(company1_id, company2_id)
);

CREATE TABLE IF NOT EXISTS messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid REFERENCES conversations(id) ON DELETE CASCADE NOT NULL,
  sender_company_id uuid REFERENCES companies(id) NOT NULL,
  sender_user_id uuid REFERENCES auth.users(id) NOT NULL,
  content text NOT NULL,
  read boolean DEFAULT false,
  read_at timestamptz,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view conversations of their company"
  ON conversations FOR SELECT
  TO authenticated
  USING (
    company1_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
    OR company2_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can create conversations for their company"
  ON conversations FOR INSERT
  TO authenticated
  WITH CHECK (
    company1_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can view messages from their company conversations"
  ON messages FOR SELECT
  TO authenticated
  USING (
    conversation_id IN (
      SELECT id FROM conversations 
      WHERE company1_id IN (SELECT company_id FROM profiles WHERE id = auth.uid())
         OR company2_id IN (SELECT company_id FROM profiles WHERE id = auth.uid())
    )
  );

CREATE POLICY "Users can send messages for their company"
  ON messages FOR INSERT
  TO authenticated
  WITH CHECK (
    sender_company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
    AND sender_user_id = auth.uid()
  );

CREATE POLICY "Users can update messages in their conversations"
  ON messages FOR UPDATE
  TO authenticated
  USING (
    conversation_id IN (
      SELECT id FROM conversations 
      WHERE company1_id IN (SELECT company_id FROM profiles WHERE id = auth.uid())
         OR company2_id IN (SELECT company_id FROM profiles WHERE id = auth.uid())
    )
  )
  WITH CHECK (
    conversation_id IN (
      SELECT id FROM conversations 
      WHERE company1_id IN (SELECT company_id FROM profiles WHERE id = auth.uid())
         OR company2_id IN (SELECT company_id FROM profiles WHERE id = auth.uid())
    )
  );
