/*
  # Réparer les factures sans items créées depuis des commandes

  1. Problème
    - Certaines factures créées depuis des commandes n'ont pas d'items
    - Même si la commande d'origine avait des items
  
  2. Solution
    - Copier les items des commandes vers les factures correspondantes
    - Ne copier que si la facture n'a pas déjà d'items
  
  3. Notes
    - Cette migration corrige les données historiques
    - Les nouvelles factures utiliseront le trigger mis à jour
*/

-- Copier les items des commandes vers les factures qui n'en ont pas
INSERT INTO invoice_items (
  invoice_id,
  item_type,
  name,
  product_id,
  description,
  quantity,
  unit_price,
  tax_rate,
  discount_rate,
  amount,
  total,
  order_index,
  created_at,
  updated_at
)
SELECT
  i.id AS invoice_id,
  COALESCE(oi.item_type, 'product'),
  COALESCE(oi.name, oi.description, 'Article') AS name,
  oi.product_id,
  oi.description,
  COALESCE(oi.quantity, 1),
  COALESCE(oi.unit_price, 0),
  COALESCE(oi.tax_rate, 0),
  COALESCE(oi.discount_rate, 0),
  COALESCE(oi.amount, 0),
  COALESCE(oi.total, oi.amount, 0),
  COALESCE(oi.order_index, 0),
  NOW(),
  NOW()
FROM invoices i
INNER JOIN order_items oi ON oi.order_id = i.order_id
WHERE i.order_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM invoice_items ii WHERE ii.invoice_id = i.id
  )
ORDER BY i.id, oi.order_index;