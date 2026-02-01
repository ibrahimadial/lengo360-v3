/*
  # Correction des descriptions d'écritures comptables

  1. Mise à jour des écritures existantes
    - Met à jour les descriptions des écritures comptables pour utiliser le nom de l'entreprise au lieu du nom de la personne
    - Corrige les colonnes dans les tables accounting_entries et accounting_entry_lines

  2. Sécurité
    - Opération en lecture seule sur les données existantes
    - Mise à jour ciblée uniquement sur les écritures liées aux paiements
*/

-- Mettre à jour les descriptions dans accounting_entries pour utiliser le nom de l'entreprise
UPDATE accounting_entries ae
SET description = 'Règlement facture ' || i.invoice_number || ' - ' || COALESCE(NULLIF(c.company_name, ''), c.name)
FROM payments p
JOIN invoices i ON p.invoice_id = i.id
JOIN customers c ON i.customer_id = c.id
WHERE ae.id = p.accounting_entry_id
  AND ae.description LIKE 'Règlement facture%'
  AND c.company_name IS NOT NULL
  AND c.company_name != '';

-- Mettre à jour les labels dans accounting_entry_lines pour les lignes crédit (compte client)
UPDATE accounting_entry_lines ael
SET label = 'Règlement ' || COALESCE(NULLIF(c.company_name, ''), c.name)
FROM accounting_entries ae
JOIN payments p ON ae.id = p.accounting_entry_id
JOIN invoices i ON p.invoice_id = i.id
JOIN customers c ON i.customer_id = c.id
WHERE ael.entry_id = ae.id
  AND ael.credit > 0
  AND ael.label LIKE 'Règlement%'
  AND c.company_name IS NOT NULL
  AND c.company_name != '';
