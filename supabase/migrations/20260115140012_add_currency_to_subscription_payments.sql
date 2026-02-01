/*
  # Ajouter la colonne currency à subscription_payments

  1. Modifications
    - Ajouter la colonne currency avec valeur par défaut 'GNF'
    - Mettre à jour la fonction de génération de factures gratuites
    - Créer les factures manquantes pour tous les abonnements

  2. Détails
    - Permet de suivre la devise pour chaque paiement d'abonnement
    - Compatible avec les paiements multi-devises
*/

-- Ajouter la colonne currency si elle n'existe pas
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'subscription_payments' 
    AND column_name = 'currency'
  ) THEN
    ALTER TABLE subscription_payments 
    ADD COLUMN currency text DEFAULT 'GNF';
  END IF;
END $$;

-- Corriger la fonction pour inclure la colonne currency
CREATE OR REPLACE FUNCTION generate_free_plan_invoice()
RETURNS TRIGGER AS $$
DECLARE
  plan_price NUMERIC;
BEGIN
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

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Recréer le trigger
DROP TRIGGER IF EXISTS trigger_generate_free_plan_invoice ON company_subscriptions;
CREATE TRIGGER trigger_generate_free_plan_invoice
  AFTER INSERT ON company_subscriptions
  FOR EACH ROW
  EXECUTE FUNCTION generate_free_plan_invoice();

-- Créer les factures manquantes pour tous les abonnements existants
DO $$
DECLARE
  sub_record RECORD;
  plan_price NUMERIC;
BEGIN
  -- Parcourir tous les abonnements qui n'ont pas de facture
  FOR sub_record IN
    SELECT cs.id, cs.company_id, cs.plan_id
    FROM company_subscriptions cs
    LEFT JOIN subscription_payments sp ON sp.subscription_id = cs.id
    WHERE sp.id IS NULL
  LOOP
    -- Récupérer le prix du plan
    SELECT COALESCE(price_monthly, price, 0) INTO plan_price
    FROM subscription_plans
    WHERE id = sub_record.plan_id;

    -- Créer une facture pour cet abonnement
    IF plan_price = 0 THEN
      -- Plan gratuit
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
        sub_record.id,
        sub_record.company_id,
        0,
        'GNF',
        CURRENT_DATE,
        'free',
        'FREE-' || sub_record.id::text,
        'completed'
      );
    ELSE
      -- Plan payant - créer une facture en attente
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
        sub_record.id,
        sub_record.company_id,
        plan_price,
        'GNF',
        CURRENT_DATE,
        'pending',
        'INV-' || sub_record.id::text,
        'pending'
      );
    END IF;
  END LOOP;
END $$;
