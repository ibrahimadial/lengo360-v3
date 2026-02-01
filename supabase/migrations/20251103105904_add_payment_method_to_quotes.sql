/*
  # Add payment_method field to quotes table

  1. Changes
    - Add `payment_method` column to `quotes` table
      - Stores the payment method (Virement bancaire, Mobile Money, Paiement en ligne, Espèce)
      - Default value: 'Virement bancaire'
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'quotes' AND column_name = 'payment_method'
  ) THEN
    ALTER TABLE quotes ADD COLUMN payment_method text DEFAULT 'Virement bancaire';
  END IF;
END $$;