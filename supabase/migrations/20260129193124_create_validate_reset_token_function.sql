/*
  # Fonction de validation de token de réinitialisation

  1. Objectif
    - Valider un token de réinitialisation côté serveur
    - Éviter les problèmes de timezone client/serveur
    
  2. Fonctionnalité
    - Vérifie que le token existe
    - Vérifie qu'il n'a pas été utilisé
    - Vérifie qu'il n'a pas expiré (en utilisant NOW() serveur)
    - Retourne l'user_id si valide
    
  3. Sécurité
    - Fonction SECURITY DEFINER pour accès admin
    - Validation stricte des paramètres
*/

-- Fonction pour valider un token de réinitialisation
CREATE OR REPLACE FUNCTION validate_reset_token(token_param TEXT)
RETURNS TABLE (
  is_valid BOOLEAN,
  user_id UUID,
  error_message TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Vérifier si le token existe et est valide
  RETURN QUERY
  SELECT 
    TRUE as is_valid,
    prt.user_id,
    NULL::TEXT as error_message
  FROM password_reset_tokens prt
  WHERE prt.token = token_param
    AND prt.used = FALSE
    AND prt.expires_at > NOW();
    
  -- Si aucun résultat, retourner erreur
  IF NOT FOUND THEN
    RETURN QUERY
    SELECT 
      FALSE as is_valid,
      NULL::UUID as user_id,
      'Token invalide ou expiré'::TEXT as error_message;
  END IF;
  
  RETURN;
END;
$$;