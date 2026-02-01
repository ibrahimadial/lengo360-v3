/*
  # Add 'chat' assistance type to AI usage logs

  1. Changes
    - Drop existing check constraint on assistance_type
    - Add new check constraint that includes 'chat' as a valid assistance type
  
  2. Security
    - No RLS changes needed
*/

-- Drop existing constraint
ALTER TABLE ai_usage_logs 
DROP CONSTRAINT IF EXISTS ai_usage_logs_assistance_type_check;

-- Add new constraint with 'chat' included
ALTER TABLE ai_usage_logs
ADD CONSTRAINT ai_usage_logs_assistance_type_check 
CHECK (assistance_type = ANY (ARRAY['decision'::text, 'writing'::text, 'receipt_scan'::text, 'chat'::text]));
