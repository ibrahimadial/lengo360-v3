/*
  # Add status and payment_reference columns to payments table

  1. Changes
    - Add `status` column to track payment status (pending, completed, failed)
    - Add `payment_reference` column to store external payment IDs (like Lengo Pay pay_id)
    - Create index on payment_reference for faster lookups
    
  2. Data Migration
    - Set all existing payments to 'completed' status (they are historical successful payments)
    
  3. Purpose
    - Enable proper tracking of payment lifecycle
    - Link payments with external payment providers
    - Support webhook processing and payment verification
*/

-- Add status column with default 'completed' for existing records
ALTER TABLE payments 
ADD COLUMN IF NOT EXISTS status text DEFAULT 'completed' CHECK (status IN ('pending', 'completed', 'failed'));

-- Add payment_reference column for external payment IDs
ALTER TABLE payments 
ADD COLUMN IF NOT EXISTS payment_reference text;

-- Create index on payment_reference for faster lookups
CREATE INDEX IF NOT EXISTS idx_payments_payment_reference ON payments(payment_reference);

-- Update existing payments to have 'completed' status
UPDATE payments SET status = 'completed' WHERE status IS NULL;
