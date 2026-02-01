/*
  # Create Network Connections Table

  1. New Tables
    - `network_connections`
      - `id` (uuid, primary key)
      - `requester_company_id` (uuid, foreign key to companies) - Company requesting connection
      - `receiver_company_id` (uuid, foreign key to companies) - Company receiving request
      - `status` (text) - pending/accepted/rejected/blocked
      - `message` (text) - Optional message with connection request
      - `connected_at` (timestamptz) - When connection was accepted
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  2. Security
    - Enable RLS on network_connections table
    - Add policies for companies to manage their connections
*/

CREATE TABLE IF NOT EXISTS network_connections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  requester_company_id uuid REFERENCES companies(id) NOT NULL,
  receiver_company_id uuid REFERENCES companies(id) NOT NULL,
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'rejected', 'blocked')),
  message text,
  connected_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(requester_company_id, receiver_company_id)
);

ALTER TABLE network_connections ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view connections of their company"
  ON network_connections FOR SELECT
  TO authenticated
  USING (
    requester_company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
    OR receiver_company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can create connections for their company"
  ON network_connections FOR INSERT
  TO authenticated
  WITH CHECK (
    requester_company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can update connections of their company"
  ON network_connections FOR UPDATE
  TO authenticated
  USING (
    requester_company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
    OR receiver_company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  )
  WITH CHECK (
    requester_company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
    OR receiver_company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can delete connections of their company"
  ON network_connections FOR DELETE
  TO authenticated
  USING (
    requester_company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
    OR receiver_company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );
