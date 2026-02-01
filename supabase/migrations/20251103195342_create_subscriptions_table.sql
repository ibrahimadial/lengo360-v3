/*
  # Create Subscriptions and Payments Table

  1. New Tables
    - `subscription_plans`
      - `id` (uuid, primary key)
      - `name` (text) - Plan name (Free, Basic, Pro, Enterprise)
      - `description` (text) - Plan description
      - `price_monthly` (numeric) - Monthly price
      - `price_yearly` (numeric) - Yearly price
      - `features` (jsonb) - List of features
      - `max_users` (integer) - Max users allowed
      - `max_projects` (integer) - Max projects allowed
      - `max_storage_gb` (integer) - Max storage in GB
      - `active` (boolean) - Plan is active
      - `created_at` (timestamptz)
      
    - `company_subscriptions`
      - `id` (uuid, primary key)
      - `company_id` (uuid, foreign key to companies)
      - `plan_id` (uuid, foreign key to subscription_plans)
      - `status` (text) - active/cancelled/expired/trial
      - `billing_cycle` (text) - monthly/yearly
      - `start_date` (date) - Subscription start date
      - `end_date` (date) - Subscription end date
      - `trial_end_date` (date) - Trial period end date
      - `auto_renew` (boolean) - Auto renewal flag
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

    - `subscription_payments`
      - `id` (uuid, primary key)
      - `subscription_id` (uuid, foreign key to company_subscriptions)
      - `company_id` (uuid, foreign key to companies)
      - `amount` (numeric) - Payment amount
      - `currency` (text) - Currency code (GNF)
      - `payment_method` (text) - Payment method used
      - `status` (text) - pending/completed/failed/refunded
      - `transaction_id` (text) - External transaction ID
      - `payment_date` (timestamptz) - Payment date
      - `notes` (text) - Additional notes
      - `created_at` (timestamptz)

  2. Security
    - Enable RLS on all tables
    - Add policies for companies to manage their subscriptions
*/

CREATE TABLE IF NOT EXISTS subscription_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  description text,
  price_monthly numeric DEFAULT 0,
  price_yearly numeric DEFAULT 0,
  features jsonb DEFAULT '[]'::jsonb,
  max_users integer DEFAULT 5,
  max_projects integer DEFAULT 10,
  max_storage_gb integer DEFAULT 10,
  active boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS company_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) NOT NULL,
  plan_id uuid REFERENCES subscription_plans(id) NOT NULL,
  status text DEFAULT 'trial' CHECK (status IN ('active', 'cancelled', 'expired', 'trial')),
  billing_cycle text DEFAULT 'monthly' CHECK (billing_cycle IN ('monthly', 'yearly')),
  start_date date DEFAULT CURRENT_DATE,
  end_date date,
  trial_end_date date,
  auto_renew boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS subscription_payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  subscription_id uuid REFERENCES company_subscriptions(id) NOT NULL,
  company_id uuid REFERENCES companies(id) NOT NULL,
  amount numeric NOT NULL,
  currency text DEFAULT 'GNF',
  payment_method text,
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'failed', 'refunded')),
  transaction_id text,
  payment_date timestamptz DEFAULT now(),
  notes text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE subscription_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE company_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscription_payments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "All authenticated users can view active subscription plans"
  ON subscription_plans FOR SELECT
  TO authenticated
  USING (active = true);

CREATE POLICY "Users can view their company's subscription"
  ON company_subscriptions FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can create subscription for their company"
  ON company_subscriptions FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can update their company's subscription"
  ON company_subscriptions FOR UPDATE
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  )
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can view their company's payments"
  ON subscription_payments FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can create payments for their company"
  ON subscription_payments FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );
