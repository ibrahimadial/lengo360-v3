/*
  # Corriger les doublons dans les paiements d'abonnement

  1. Modifications
    - Améliorer le trigger pour vérifier si un paiement existe déjà
    - Éviter la création de paiements en double pour le même abonnement

  2. Sécurité
    - Empêche les doublons de factures
    - Vérifie l'existence avant insertion
*/

-- Améliorer la fonction pour éviter les doublons
CREATE OR REPLACE FUNCTION generate_free_plan_invoice()
RETURNS TRIGGER AS $$
DECLARE
  plan_price NUMERIC;
  existing_payment_count INTEGER;
BEGIN
  -- Vérifier si un paiement existe déjà pour cet abonnement
  SELECT COUNT(*) INTO existing_payment_count
  FROM subscription_payments
  WHERE subscription_id = NEW.id;

  -- Ne créer un paiement que si aucun n'existe
  IF existing_payment_count = 0 THEN
    -- Récupérer le prix du plan
    SELECT COALESCE(price_monthly, price, 0) INTO plan_price
    FROM subscription_plans
    WHERE id = NEW.plan_id;

    -- Si le plan est gratuit (prix = 0), créer une facture automatiquement
    IF plan_price = 0 THEN
      INSERT INTO subscription_payments (
        subscription_id,
        company_id,
        amount,
        currency,
        payment_date,
        payment_method,
        transaction_id,
        status
      ) VALUES (
        NEW.id,
        NEW.company_id,
        0,
        'GNF',
        CURRENT_DATE,
        'free',
        'FREE-' || NEW.id::text,
        'completed'
      );
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Recréer le trigger
DROP TRIGGER IF EXISTS trigger_generate_free_plan_invoice ON company_subscriptions;
CREATE TRIGGER trigger_generate_free_plan_invoice
  AFTER INSERT ON company_subscriptions
  FOR EACH ROW
  EXECUTE FUNCTION generate_free_plan_invoice();