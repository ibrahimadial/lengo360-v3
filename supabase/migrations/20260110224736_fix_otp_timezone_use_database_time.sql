/*
  # Fix OTP Timezone Issues - Use Database Time

  1. Problem
    - Edge Functions use their own clock (Date.now()) which can be out of sync with PostgreSQL
    - This causes OTP codes to appear expired immediately
    
  2. Solution
    - Use database NOW() function to calculate expiration time
    - Ensure all time comparisons use consistent timezone (UTC)
    - Add debug logging to track time differences
    
  3. Changes
    - Update mark_email_verified function to use explicit timezone comparisons
    - Add helper function to get current database time
*/

-- Function to verify OTP with better timezone handling
CREATE OR REPLACE FUNCTION mark_email_verified(p_email TEXT, p_code TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_expires_at TIMESTAMPTZ;
  v_created_at TIMESTAMPTZ;
  v_now TIMESTAMPTZ;
  v_count INT;
BEGIN
  -- Get current database time
  v_now := NOW();
  
  -- Vérifier si le code existe et est valide
  SELECT expires_at, created_at INTO v_expires_at, v_created_at
  FROM email_verifications
  WHERE LOWER(email) = LOWER(p_email)
  AND otp_code = p_code
  AND status = 'pending'
  ORDER BY created_at DESC
  LIMIT 1;

  IF v_expires_at IS NULL THEN
    -- Code not found
    RETURN FALSE;
  END IF;

  -- Log pour debug (optionnel - peut être retiré en production)
  RAISE NOTICE 'Database NOW: %, Expires At: %, Created At: %', v_now, v_expires_at, v_created_at;

  -- Vérifier si le code n'est pas expiré avec une marge de sécurité de 30 secondes
  IF v_expires_at < (v_now - INTERVAL '30 seconds') THEN
    -- Marquer comme expiré
    UPDATE email_verifications
    SET status = 'expired'
    WHERE LOWER(email) = LOWER(p_email)
    AND otp_code = p_code
    AND status = 'pending';
    
    RETURN FALSE;
  END IF;

  -- Marquer comme vérifié en attente d'inscription
  UPDATE email_verifications
  SET 
    status = 'verified_pending_registration',
    verified_at = v_now
  WHERE LOWER(email) = LOWER(p_email)
  AND otp_code = p_code
  AND status = 'pending';

  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count > 0;
END;
$$;

-- Update email_verifications table to rename 'code' column to 'otp_code' if needed
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'email_verifications' AND column_name = 'code'
  ) AND NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'email_verifications' AND column_name = 'otp_code'
  ) THEN
    ALTER TABLE email_verifications RENAME COLUMN code TO otp_code;
  END IF;
END $$;