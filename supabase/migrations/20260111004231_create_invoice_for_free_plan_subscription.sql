/*
  # Créer une facture automatique pour le plan gratuit

  1. Fonctionnalité
    - Génère automatiquement une facture de 0 GNF quand un utilisateur souscrit au plan gratuit
    - Marque le paiement comme "paid" puisque c'est gratuit
    - Permet d'avoir un historique complet de toutes les souscriptions
  
  2. Trigger
    - Déclenché à l'insertion d'un nouvel abonnement
    - Vérifie si c'est un plan gratuit (price = 0)
    - Crée automatiquement un enregistrement de paiement à 0 GNF
*/

-- Fonction pour générer une facture pour le plan gratuit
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
      payment_date,
      payment_method,
      transaction_id,
      status
    ) VALUES (
      NEW.id,
      NEW.company_id,
      0,
      CURRENT_DATE,
      'free',
      'FREE-' || NEW.id::text,
      'paid'
    );
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Créer le trigger
DROP TRIGGER IF EXISTS trigger_generate_free_plan_invoice ON company_subscriptions;
CREATE TRIGGER trigger_generate_free_plan_invoice
  AFTER INSERT ON company_subscriptions
  FOR EACH ROW
  EXECUTE FUNCTION generate_free_plan_invoice();
