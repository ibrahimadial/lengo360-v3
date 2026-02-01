/*
  # Add fee_category and dispute_id to legal_fees

  1. Changes
    - Add `fee_category` column to distinguish between contract fees and litigation fees
      - Values: 'contract' or 'litigation'
      - Default: 'contract' for backward compatibility
    - Add `dispute_id` column to link fees with disputes (for litigation fees)
    - Add foreign key constraint to disputes table

  2. Data Migration
    - Set all existing fees to 'contract' category by default
    - Existing fees with court_representation type will be marked as 'litigation'

  3. Security
    - No RLS changes needed (existing policies apply to new columns)
*/

-- Add fee_category column
ALTER TABLE legal_fees 
ADD COLUMN IF NOT EXISTS fee_category text DEFAULT 'contract' CHECK (fee_category IN ('contract', 'litigation'));

-- Add dispute_id column
ALTER TABLE legal_fees 
ADD COLUMN IF NOT EXISTS dispute_id uuid REFERENCES disputes(id) ON DELETE SET NULL;

-- Create index for better query performance
CREATE INDEX IF NOT EXISTS idx_legal_fees_fee_category ON legal_fees(fee_category);
CREATE INDEX IF NOT EXISTS idx_legal_fees_dispute_id ON legal_fees(dispute_id);

-- Migrate existing data: mark court_representation fees as litigation
UPDATE legal_fees 
SET fee_category = 'litigation' 
WHERE fee_type = 'court_representation' AND fee_category = 'contract';