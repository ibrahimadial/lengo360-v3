/*
  # Fonction pour mettre à jour automatiquement les abonnements expirés
  
  1. Fonction
    - `update_expired_subscriptions()` - Met à jour automatiquement les statuts des abonnements expirés
    - Vérifie les abonnements avec statut 'trial' dont la date d'essai est dépassée
    - Vérifie les abonnements avec statut 'active' dont la date de fin est dépassée
    - Met à jour le statut vers 'expired'
  
  2. Sécurité
    - Fonction exécutable par les rôles autorisés
    - Retourne le nombre d'abonnements mis à jour
*/

-- Fonction pour mettre à jour automatiquement les statuts expirés
CREATE OR REPLACE FUNCTION update_expired_subscriptions()
RETURNS TABLE(updated_count integer) 
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  trial_count integer;
  active_count integer;
  total_count integer;
BEGIN
  -- Mettre à jour les essais expirés
  UPDATE company_subscriptions
  SET status = 'expired',
      updated_at = NOW()
  WHERE status = 'trial' 
    AND trial_end_date < CURRENT_DATE;
  
  GET DIAGNOSTICS trial_count = ROW_COUNT;
  
  -- Mettre à jour les abonnements actifs expirés
  UPDATE company_subscriptions
  SET status = 'expired',
      updated_at = NOW()
  WHERE status = 'active' 
    AND end_date < CURRENT_DATE;
  
  GET DIAGNOSTICS active_count = ROW_COUNT;
  
  total_count := trial_count + active_count;
  
  RETURN QUERY SELECT total_count;
END;
$$;
