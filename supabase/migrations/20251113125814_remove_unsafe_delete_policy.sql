/*
  # Remove Unsafe Delete Policy

  1. Changes
    - Remove the overly permissive delete policy
    - Will implement proper deletion via Edge Function instead
*/

DROP POLICY IF EXISTS "Service role can delete payments" ON subscription_payments;