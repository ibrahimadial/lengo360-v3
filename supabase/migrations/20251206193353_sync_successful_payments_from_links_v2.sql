/*
  # Synchronize successful payments from invoice payment links

  1. Purpose
    - Create payment records for all successful invoice payment links that don't have a payment record yet
    - Update invoice status and amount_due based on total payments
    
  2. Process
    - Insert missing payments from successful payment links
    - Calculate total paid for each invoice
    - Update invoice status to 'paid' or 'partially_paid' accordingly
    - Update amount_due and amount_paid to reflect payments
*/

-- Insert missing payments from successful payment links
INSERT INTO payments (
  company_id,
  invoice_id,
  amount,
  payment_method,
  payment_reference,
  payment_date,
  currency,
  status,
  notes,
  created_at,
  updated_at
)
SELECT 
  ipl.company_id,
  ipl.invoice_id,
  ipl.amount,
  'lengo_pay',
  ipl.pay_id,
  COALESCE(ipl.paid_at, ipl.updated_at)::date,
  ipl.currency,
  'completed',
  'Payment via Lengo Pay - Synced from payment link',
  ipl.created_at,
  ipl.updated_at
FROM invoice_payment_links ipl
WHERE ipl.status = 'success'
  AND NOT EXISTS (
    SELECT 1 FROM payments p 
    WHERE p.payment_reference = ipl.pay_id
  );

-- Update invoices with correct status, amount_paid and amount_due
WITH payment_totals AS (
  SELECT 
    invoice_id,
    SUM(amount) as total_paid
  FROM payments
  WHERE status = 'completed'
  GROUP BY invoice_id
)
UPDATE invoices i
SET 
  status = CASE 
    WHEN pt.total_paid >= i.total_amount THEN 'paid'
    WHEN pt.total_paid > 0 THEN 'partially_paid'
    ELSE i.status
  END,
  amount_paid = pt.total_paid,
  amount_due = GREATEST(i.total_amount - pt.total_paid, 0),
  payment_date = CASE 
    WHEN pt.total_paid >= i.total_amount THEN CURRENT_DATE
    ELSE i.payment_date
  END,
  updated_at = CURRENT_TIMESTAMP
FROM payment_totals pt
WHERE i.id = pt.invoice_id;
