/*
  # Add Price and History to Subscriptions

  1. Changes
    - Add `price` column to `company_subscriptions` table to store the actual price paid
    - Create `subscription_history` table to track all subscription changes and events
    
  2. New Tables
    - `subscription_history`
      - `id` (uuid, primary key)
      - `subscription_id` (uuid, foreign key to company_subscriptions)
      - `action` (text) - Type of action: 'created', 'renewed', 'cancelled', 'expired', 'upgraded', 'downgraded'
      - `old_status` (text) - Previous status
      - `new_status` (text) - New status
      - `old_plan_id` (uuid) - Previous plan
      - `new_plan_id` (uuid) - New plan
      - `notes` (text) - Additional notes about the change
      - `created_at` (timestamptz)
      - `created_by` (uuid) - User who made the change
      
  3. Security
    - Enable RLS on `subscription_history` table
    - Add policies for platform admins to view and create history records
*/

-- Add price column to company_subscriptions
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'company_subscriptions' AND column_name = 'price'
  ) THEN
    ALTER TABLE company_subscriptions ADD COLUMN price decimal(12, 2) DEFAULT 0;
  END IF;
END $$;

-- Create subscription_history table
CREATE TABLE IF NOT EXISTS subscription_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  subscription_id uuid NOT NULL REFERENCES company_subscriptions(id) ON DELETE CASCADE,
  action text NOT NULL CHECK (action IN ('created', 'renewed', 'cancelled', 'expired', 'upgraded', 'downgraded', 'reactivated')),
  old_status text,
  new_status text,
  old_plan_id uuid REFERENCES subscription_plans(id),
  new_plan_id uuid REFERENCES subscription_plans(id),
  price decimal(12, 2),
  notes text,
  created_by uuid REFERENCES profiles(id),
  created_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE subscription_history ENABLE ROW LEVEL SECURITY;

-- Platform admins can view all history
CREATE POLICY "Platform admins can view subscription history"
  ON subscription_history
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE platform_admins.user_id = auth.uid()
      AND platform_admins.is_active = true
    )
  );

-- Platform admins can create history records
CREATE POLICY "Platform admins can create subscription history"
  ON subscription_history
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE platform_admins.user_id = auth.uid()
      AND platform_admins.is_active = true
    )
  );

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_subscription_history_subscription_id ON subscription_history(subscription_id);
CREATE INDEX IF NOT EXISTS idx_subscription_history_created_at ON subscription_history(created_at DESC);
