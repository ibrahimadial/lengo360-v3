/*
  # Trigger pour convertir automatiquement les devis signés en factures

  1. Fonction
    - Fonction qui se déclenche quand un devis passe au statut 'signed'
    - Crée automatiquement une facture avec tous les détails du devis
    - Copie tous les items du devis dans invoice_items

  2. Trigger
    - Se déclenche sur UPDATE de la table quotes
    - Vérifie si le statut est passé à 'signed'
    - Appelle la fonction de création de facture

  3. Notes
    - La facture créée aura le même montant total que le devis
    - Le statut de la facture sera 'draft' par défaut
    - La date d'échéance sera calculée en fonction des termes de paiement
*/

-- Fonction pour créer une facture à partir d'un devis signé
CREATE OR REPLACE FUNCTION create_invoice_from_signed_quote()
RETURNS TRIGGER AS $$
DECLARE
  v_invoice_id uuid;
  v_invoice_number text;
  v_due_date date;
  v_payment_days int;
BEGIN
  -- Vérifier si le statut est passé à 'signed' et qu'il n'y a pas déjà de facture
  IF NEW.status = 'signed' AND OLD.status != 'signed' THEN

    -- Générer le numéro de facture
    SELECT 'INV-' || TO_CHAR(NOW(), 'YYYYMMDD') || '-' || LPAD((
      SELECT COUNT(*) + 1
      FROM invoices
      WHERE company_id = NEW.company_id
      AND DATE(created_at) = CURRENT_DATE
    )::text, 4, '0')
    INTO v_invoice_number;

    -- Calculer la date d'échéance basée sur les termes de paiement
    -- Extraire le nombre de jours du champ payment_terms (ex: "30 jours" -> 30)
    v_payment_days := COALESCE(
      (regexp_match(NEW.payment_terms, '(\d+)'))[1]::int,
      30 -- Valeur par défaut de 30 jours
    );
    v_due_date := CURRENT_DATE + INTERVAL '1 day' * v_payment_days;

    -- Créer la facture
    INSERT INTO invoices (
      company_id,
      customer_id,
      invoice_number,
      title,
      description,
      issue_date,
      due_date,
      status,
      currency,
      subtotal,
      tax_amount,
      discount_amount,
      total_amount,
      amount_paid,
      amount_due,
      notes,
      terms_conditions,
      payment_method,
      payment_terms,
      quote_id,
      created_at,
      updated_at
    )
    VALUES (
      NEW.company_id,
      NEW.customer_id,
      v_invoice_number,
      COALESCE(NEW.title, 'Facture - ' || v_invoice_number),
      NEW.description,
      CURRENT_DATE,
      v_due_date,
      'draft',
      NEW.currency,
      NEW.subtotal,
      NEW.tax_amount,
      NEW.discount_amount,
      NEW.total_amount,
      0,
      NEW.total_amount,
      NEW.notes,
      NEW.terms_conditions,
      NEW.payment_method,
      NEW.payment_terms,
      NEW.id, -- Référence au devis
      NOW(),
      NOW()
    )
    RETURNING id INTO v_invoice_id;

    -- Copier les items du devis vers la facture
    INSERT INTO invoice_items (
      invoice_id,
      product_id,
      name,
      description,
      quantity,
      unit_price,
      tax_rate,
      discount_rate,
      order_index,
      created_at,
      updated_at
    )
    SELECT
      v_invoice_id,
      product_id,
      name,
      description,
      quantity,
      unit_price,
      tax_rate,
      discount_rate,
      order_index,
      NOW(),
      NOW()
    FROM quote_items
    WHERE quote_id = NEW.id;

  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Créer le trigger
DROP TRIGGER IF EXISTS quote_signed_create_invoice ON quotes;
CREATE TRIGGER quote_signed_create_invoice
  AFTER UPDATE ON quotes
  FOR EACH ROW
  EXECUTE FUNCTION create_invoice_from_signed_quote();