/*
  # Add additional fields to invoices table

  1. Changes
    - Add `bank` (text) - Informations bancaires
    - Add `project` (text) - Nom du projet
    - Add `payment_terms` (text) - Conditions de règlement (ex: "30 jours", "À réception")

  2. Notes
    - These fields are optional and provide additional context for invoices
    - No RLS changes needed as existing policies cover these columns
*/

-- Add new columns to invoices table
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'invoices' AND column_name = 'bank'
  ) THEN
    ALTER TABLE invoices ADD COLUMN bank text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'invoices' AND column_name = 'project'
  ) THEN
    ALTER TABLE invoices ADD COLUMN project text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'invoices' AND column_name = 'payment_terms'
  ) THEN
    ALTER TABLE invoices ADD COLUMN payment_terms text DEFAULT '30 jours';
  END IF;
END $$;
