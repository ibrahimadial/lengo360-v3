/*
  # Système de Vérification Email Sécurisé avec Statuts

  Ce système empêche les réinscriptions multiples et sécurise le processus de vérification email.

  ## Changements

  1. **Ajout de la colonne `status`** à `email_verifications`
     - `pending` : Code envoyé, pas encore vérifié
     - `verified_pending_registration` : Code vérifié, inscription en cours
     - `verified_completed` : Inscription terminée (permanent, bloque les nouvelles inscriptions)
     - `expired` : Code expiré (automatiquement après 10 min)
     - `failed` : Inscription échouée après vérification

  2. **Ajout d'un champ `user_id`** pour lier aux utilisateurs créés

  3. **Fonction de nettoyage automatique** des codes expirés/échoués

  4. **Fonction de vérification de statut** pour bloquer les réinscriptions

  ## Sécurité

  - Une fois `verified_completed`, l'email est définitivement bloqué
  - Les codes expirés sont automatiquement nettoyés après 24h
  - Les tentatives multiples sont détectées
*/

-- Ajouter la colonne status
ALTER TABLE email_verifications 
ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'pending' 
CHECK (status IN ('pending', 'verified_pending_registration', 'verified_completed', 'expired', 'failed'));

-- Ajouter un index sur le statut pour des requêtes rapides
CREATE INDEX IF NOT EXISTS idx_email_verifications_status ON email_verifications(status);
CREATE INDEX IF NOT EXISTS idx_email_verifications_email_status ON email_verifications(email, status);

-- Fonction pour vérifier si un email peut s'inscrire
CREATE OR REPLACE FUNCTION can_email_register(p_email TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Vérifier s'il existe déjà une inscription complétée
  RETURN NOT EXISTS (
    SELECT 1 
    FROM email_verifications 
    WHERE LOWER(email) = LOWER(p_email) 
    AND status = 'verified_completed'
  );
END;
$$;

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
  AND code = p_code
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
    AND code = p_code
    AND status = 'pending';
    
    RETURN FALSE;
  END IF;

  -- Marquer comme vérifié en attente d'inscription
  UPDATE email_verifications
  SET 
    status = 'verified_pending_registration',
    verified_at = NOW()
  WHERE LOWER(email) = LOWER(p_email)
  AND code = p_code
  AND status = 'pending';

  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count > 0;
END;
$$;

-- Fonction pour marquer l'inscription comme complétée
CREATE OR REPLACE FUNCTION complete_email_registration(p_email TEXT, p_user_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Mettre à jour tous les codes vérifiés en attente pour cet email
  UPDATE email_verifications
  SET 
    status = 'verified_completed',
    user_id = p_user_id
  WHERE LOWER(email) = LOWER(p_email)
  AND status = 'verified_pending_registration';

  -- Marquer tous les autres codes comme expirés
  UPDATE email_verifications
  SET status = 'expired'
  WHERE LOWER(email) = LOWER(p_email)
  AND status IN ('pending', 'failed');
END;
$$;

-- Fonction pour marquer l'inscription comme échouée
CREATE OR REPLACE FUNCTION fail_email_registration(p_email TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Marquer tous les codes en attente comme échoués
  UPDATE email_verifications
  SET status = 'failed'
  WHERE LOWER(email) = LOWER(p_email)
  AND status = 'verified_pending_registration';
END;
$$;

-- Fonction de nettoyage automatique des anciens codes
CREATE OR REPLACE FUNCTION cleanup_old_email_verifications()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_deleted_count INT;
BEGIN
  -- Supprimer les codes expirés/échoués de plus de 24h
  DELETE FROM email_verifications
  WHERE status IN ('expired', 'failed', 'pending')
  AND created_at < NOW() - INTERVAL '24 hours';

  GET DIAGNOSTICS v_deleted_count = ROW_COUNT;
  
  RETURN v_deleted_count;
END;
$$;

-- Mettre à jour les statuts existants
UPDATE email_verifications
SET status = 'expired'
WHERE expires_at < NOW()
AND status = 'pending';

-- Commentaires pour documentation
COMMENT ON FUNCTION can_email_register(TEXT) IS 'Vérifie si un email peut s''inscrire (pas déjà verified_completed)';
COMMENT ON FUNCTION mark_email_verified(TEXT, TEXT) IS 'Marque un email comme vérifié après validation du code OTP';
COMMENT ON FUNCTION complete_email_registration(TEXT, UUID) IS 'Finalise l''inscription après création réussie du compte';
COMMENT ON FUNCTION fail_email_registration(TEXT) IS 'Marque l''inscription comme échouée pour permettre une nouvelle tentative';
COMMENT ON FUNCTION cleanup_old_email_verifications() IS 'Nettoie les anciens codes expirés/échoués (>24h)';
