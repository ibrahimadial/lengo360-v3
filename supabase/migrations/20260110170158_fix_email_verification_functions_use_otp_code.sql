/*
  # Correction des fonctions de vérification email

  Correction du nom de colonne : utiliser `otp_code` au lieu de `code`
  
  ## Changements
  
  - Mise à jour de la fonction `mark_email_verified` pour utiliser `otp_code`
*/

-- Fonction pour mettre à jour le statut après vérification du code
CREATE OR REPLACE FUNCTION mark_email_verified(p_email TEXT, p_code TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_expires_at TIMESTAMPTZ;
  v_count INT;
BEGIN
  -- Vérifier si le code existe et est valide
  SELECT expires_at INTO v_expires_at
  FROM email_verifications
  WHERE LOWER(email) = LOWER(p_email)
  AND otp_code = p_code
  AND status = 'pending'
  ORDER BY created_at DESC
  LIMIT 1;

  IF v_expires_at IS NULL THEN
    RETURN FALSE;
  END IF;

  -- Vérifier si le code n'est pas expiré
  IF v_expires_at < NOW() THEN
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
    verified = true,
    verified_at = NOW()
  WHERE LOWER(email) = LOWER(p_email)
  AND otp_code = p_code
  AND status = 'pending';

  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count > 0;
END;
$$;

COMMENT ON FUNCTION mark_email_verified(TEXT, TEXT) IS 'Marque un email comme vérifié après validation du code OTP (utilise otp_code)';
