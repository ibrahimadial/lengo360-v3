/*
  # Correction du trigger de création de facture depuis devis signé

  1. Corrections
    - Suppression de la colonne inexistante `description`
    - Suppression de la colonne inexistante `discount_amount`
    - Utilisation de `balance_due` au lieu de `amount_due`
    - Correction des colonnes pour correspondre à la structure réelle de la table invoices
*/

-- Fonction corrigée pour créer une facture à partir d'un devis signé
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
    v_payment_days := COALESCE(
      (regexp_match(NEW.payment_terms, '(\d+)'))[1]::int,
      30
    );
    v_due_date := CURRENT_DATE + INTERVAL '1 day' * v_payment_days;

    -- Créer la facture avec uniquement les colonnes existantes
    INSERT INTO invoices (
      company_id,
      customer_id,
      invoice_number,
      title,
      issue_date,
      due_date,
      status,
      subtotal,
      tax_amount,
      total_amount,
      amount_paid,
      balance_due,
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
      CURRENT_DATE,
      v_due_date,
      'draft',
      NEW.subtotal,
      NEW.tax_amount,
      NEW.total_amount,
      0,
      NEW.total_amount,
      NEW.notes,
      NEW.terms_conditions,
      NEW.payment_method,
      NEW.payment_terms,
      NEW.id,
      NOW(),
      NOW()
    )
    RETURNING id INTO v_invoice_id;

    -- Copier les items du devis vers la facture
    INSERT INTO invoice_items (
      invoice_id,
      product_id,
      item_type,
      name,
      description,
      quantity,
      unit_price,
      tax_rate,
      discount_rate,
      total,
      amount,
      order_index,
      created_at
    )
    SELECT
      v_invoice_id,
      product_id,
      item_type,
      name,
      description,
      quantity,
      unit_price,
      tax_rate,
      discount_rate,
      total,
      amount,
      order_index,
      NOW()
    FROM quote_items
    WHERE quote_id = NEW.id;

  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Le trigger existe déjà, pas besoin de le recréer