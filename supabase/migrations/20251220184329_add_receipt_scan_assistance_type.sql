/*
  # Add receipt_scan assistance type to AI usage logs

  1. Changes
    - Add 'receipt_scan' to the allowed assistance_type values in ai_usage_logs table
    - This allows tracking of Yiri IA Scan usage for receipt extraction
  
  2. Security
    - No changes to RLS policies
    - Maintains existing security structure
*/

-- Drop the existing constraint
ALTER TABLE ai_usage_logs 
  DROP CONSTRAINT IF EXISTS ai_usage_logs_assistance_type_check;

-- Add new constraint with receipt_scan included
ALTER TABLE ai_usage_logs
  ADD CONSTRAINT ai_usage_logs_assistance_type_check 
  CHECK (assistance_type IN ('decision', 'writing', 'receipt_scan'));