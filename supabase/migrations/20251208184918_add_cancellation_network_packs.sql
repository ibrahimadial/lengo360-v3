/*
  # Système d'annulation des packs network

  1. Modifications
    - Ajouter le statut 'cancelled' aux packs network
    - Créer une fonction pour annuler un pack
    - Les packs annulés restent accessibles jusqu'à expiration
  
  2. Règles métier
    - Un pack peut avoir les statuts: 'active', 'expired', 'cancelled'
    - Quand status = 'cancelled', l'entreprise garde l'accès jusqu'à expires_at
    - Un pack annulé ne peut plus être modifié (pas de renouvellement)
    
  3. Fonction d'annulation
    - cancel_network_pack(pack_subscription_id) : annule le pack
    - Ne supprime pas le pack, change juste le statut
*/

-- Fonction pour annuler un pack network
CREATE OR REPLACE FUNCTION cancel_network_pack(pack_subscription_id uuid)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_company_id uuid;
  v_expires_at timestamptz;
  v_current_status text;
BEGIN
  -- Récupérer les infos du pack
  SELECT company_id, expires_at, status
  INTO v_company_id, v_expires_at, v_current_status
  FROM company_network_packs
  WHERE id = pack_subscription_id;

  -- Vérifier que le pack existe
  IF v_company_id IS NULL THEN
    RETURN json_build_object(
      'success', false,
      'error', 'Pack non trouvé'
    );
  END IF;

  -- Vérifier que le pack n'est pas déjà annulé ou expiré
  IF v_current_status IN ('cancelled', 'expired') THEN
    RETURN json_build_object(
      'success', false,
      'error', 'Ce pack est déjà annulé ou expiré'
    );
  END IF;

  -- Annuler le pack (garder la date d'expiration)
  UPDATE company_network_packs
  SET 
    status = 'cancelled',
    updated_at = now()
  WHERE id = pack_subscription_id;

  -- Enregistrer dans les logs
  INSERT INTO platform_activity_logs (
    action_type,
    entity_type,
    entity_id,
    details,
    created_at
  ) VALUES (
    'cancel_network_pack',
    'company_network_pack',
    pack_subscription_id,
    json_build_object(
      'company_id', v_company_id,
      'expires_at', v_expires_at,
      'cancelled_at', now()
    ),
    now()
  );

  RETURN json_build_object(
    'success', true,
    'message', 'Pack annulé avec succès',
    'expires_at', v_expires_at
  );
END;
$$;

-- Commentaire sur la fonction
COMMENT ON FUNCTION cancel_network_pack IS 'Annule un pack network. Le pack reste actif jusqu''à sa date d''expiration.';
