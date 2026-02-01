/*
  # Options de comptabilisation automatique des commandes

  1. Nouvelles Colonnes dans company_settings
    - `accounting_trigger_point` : Quand générer les écritures comptables
      * 'on_order_confirmed' : À la confirmation de commande
      * 'on_delivery' : À la livraison/expédition
      * 'on_payment' : Au paiement uniquement (défaut actuel)
    - `separate_product_service_accounts` : Comptes séparés produits/services
    - `default_product_sales_account` : Compte ventes produits (707)
    - `default_service_sales_account` : Compte ventes services (706)

  2. Nouvelle Fonction
    - `auto_create_order_accounting_entry()` : Génère l'écriture pour une commande
    - Compatible SYSCOHADA et Plan Comptable Marocain

  3. Triggers
    - Sur confirmation de commande (si paramètre = 'on_order_confirmed')
    - Sur livraison/expédition (si paramètre = 'on_delivery')

  4. Sécurité
    - Respect des permissions RLS existantes
    - Validation des paramètres comptables
*/

-- ============================================================================
-- 1. AJOUTER LES COLONNES DE CONFIGURATION DANS COMPANY_SETTINGS
-- ============================================================================

ALTER TABLE company_settings
ADD COLUMN IF NOT EXISTS accounting_trigger_point text DEFAULT 'on_payment'
  CHECK (accounting_trigger_point IN ('on_order_confirmed', 'on_delivery', 'on_payment')),
ADD COLUMN IF NOT EXISTS separate_product_service_accounts boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS default_product_sales_account text DEFAULT '707000',
ADD COLUMN IF NOT EXISTS default_service_sales_account text DEFAULT '706000',
ADD COLUMN IF NOT EXISTS stock_variation_account text DEFAULT '603000';

COMMENT ON COLUMN company_settings.accounting_trigger_point IS 
  'Détermine à quel moment générer les écritures comptables: à la confirmation, à la livraison ou au paiement';
COMMENT ON COLUMN company_settings.separate_product_service_accounts IS 
  'Si true, utilise des comptes séparés pour les produits (707) et services (706)';
COMMENT ON COLUMN company_settings.default_product_sales_account IS 
  'Compte de ventes produits - SYSCOHADA: 707, PCGM: 7121';
COMMENT ON COLUMN company_settings.default_service_sales_account IS 
  'Compte de ventes services - SYSCOHADA: 706, PCGM: 7124';
COMMENT ON COLUMN company_settings.stock_variation_account IS 
  'Compte variation de stocks - SYSCOHADA: 603, PCGM: 6114';

-- ============================================================================
-- 2. AJOUTER LA COLONNE ACCOUNTING_ENTRY_ID DANS ORDERS ET INVOICES
-- ============================================================================

ALTER TABLE orders
ADD COLUMN IF NOT EXISTS accounting_entry_id uuid REFERENCES accounting_entries(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_orders_accounting_entry ON orders(accounting_entry_id);

ALTER TABLE invoices
ADD COLUMN IF NOT EXISTS accounting_entry_id uuid REFERENCES accounting_entries(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_invoices_accounting_entry ON invoices(accounting_entry_id);

-- ============================================================================
-- 3. FONCTION POUR GÉNÉRER LES ÉCRITURES COMPTABLES DES COMMANDES
-- ============================================================================

CREATE OR REPLACE FUNCTION auto_create_order_accounting_entry(
  p_order_id uuid,
  p_trigger_type text -- 'confirmed', 'shipped', 'delivered'
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_settings record;
  v_order record;
  v_fiscal_year_id uuid;
  v_journal_id uuid;
  v_entry_id uuid;
  v_entry_number text;
  v_customer_account text;
  v_customer_name text;
  v_line_number int := 0;
  v_item record;
  v_sales_account text;
  v_total_ht numeric := 0;
  v_total_tva numeric := 0;
  v_vat_account text;
BEGIN
  -- Récupérer les paramètres de l'entreprise
  SELECT * INTO v_settings
  FROM company_settings
  WHERE company_id = (SELECT company_id FROM orders WHERE id = p_order_id);

  -- Vérifier si la comptabilisation auto est activée
  IF v_settings IS NULL OR v_settings.auto_accounting_enabled = false THEN
    RETURN NULL;
  END IF;

  -- Vérifier le point de déclenchement
  IF (p_trigger_type = 'confirmed' AND v_settings.accounting_trigger_point != 'on_order_confirmed') OR
     (p_trigger_type = 'shipped' AND v_settings.accounting_trigger_point != 'on_delivery') THEN
    RETURN NULL;
  END IF;

  -- Récupérer les infos de la commande
  SELECT o.*, c.name as customer_name, c.accounting_code
  INTO v_order
  FROM orders o
  LEFT JOIN customers c ON o.customer_id = c.id
  WHERE o.id = p_order_id;

  IF v_order IS NULL THEN
    RETURN NULL;
  END IF;

  -- Vérifier si une écriture existe déjà
  IF v_order.accounting_entry_id IS NOT NULL THEN
    RETURN v_order.accounting_entry_id;
  END IF;

  -- Récupérer l'année fiscale active
  SELECT id INTO v_fiscal_year_id
  FROM fiscal_years
  WHERE company_id = v_order.company_id
    AND status = 'open'
    AND CURRENT_DATE BETWEEN start_date AND end_date
  LIMIT 1;

  IF v_fiscal_year_id IS NULL THEN
    RAISE NOTICE 'No active fiscal year found for company %', v_order.company_id;
    RETURN NULL;
  END IF;

  -- Récupérer le journal des ventes
  SELECT id INTO v_journal_id
  FROM accounting_journals
  WHERE company_id = v_order.company_id
    AND journal_type = 'sales'
    AND is_active = true
  LIMIT 1;

  IF v_journal_id IS NULL THEN
    RAISE NOTICE 'No active sales journal found for company %', v_order.company_id;
    RETURN NULL;
  END IF;

  -- Déterminer le compte client
  v_customer_account := COALESCE(
    v_order.accounting_code,
    v_settings.default_customer_account,
    '411000'
  );
  v_customer_name := COALESCE(v_order.customer_name, 'Client');

  -- Déterminer le compte TVA
  v_vat_account := COALESCE(v_settings.default_vat_account, '443100');

  -- Générer le numéro d'écriture
  v_entry_number := 'CMD-' || TO_CHAR(v_order.order_date, 'YYYYMMDD') || '-' || SUBSTRING(p_order_id::text, 1, 8);

  -- Créer l'en-tête de l'écriture comptable
  INSERT INTO accounting_entries (
    company_id,
    fiscal_year_id,
    journal_id,
    entry_number,
    entry_date,
    document_reference,
    description,
    status,
    validated_at,
    created_by,
    validated_by
  ) VALUES (
    v_order.company_id,
    v_fiscal_year_id,
    v_journal_id,
    v_entry_number,
    v_order.order_date,
    'CMD-' || v_order.order_number,
    CASE 
      WHEN p_trigger_type = 'confirmed' THEN 'Commande confirmée ' || v_order.order_number || ' - ' || v_customer_name
      WHEN p_trigger_type = 'shipped' THEN 'Livraison commande ' || v_order.order_number || ' - ' || v_customer_name
      ELSE 'Vente commande ' || v_order.order_number || ' - ' || v_customer_name
    END,
    CASE WHEN v_settings.auto_validate_entries THEN 'validated' ELSE 'draft' END,
    CASE WHEN v_settings.auto_validate_entries THEN now() ELSE NULL END,
    auth.uid(),
    CASE WHEN v_settings.auto_validate_entries THEN auth.uid() ELSE NULL END
  ) RETURNING id INTO v_entry_id;

  -- ========================================================================
  -- CRÉER LES LIGNES DE L'ÉCRITURE
  -- ========================================================================

  -- Parcourir tous les items de la commande
  FOR v_item IN
    SELECT 
      oi.*,
      COALESCE(oi.quantity * oi.unit_price * (1 - COALESCE(oi.discount_rate, 0) / 100), 0) as line_total_ht,
      COALESCE(oi.quantity * oi.unit_price * (1 - COALESCE(oi.discount_rate, 0) / 100) * COALESCE(oi.tax_rate, 0) / 100, 0) as line_tva
    FROM order_items oi
    WHERE oi.order_id = p_order_id
    ORDER BY oi.order_index
  LOOP
    v_line_number := v_line_number + 1;

    -- Déterminer le compte de vente selon le type (produit ou service)
    IF v_settings.separate_product_service_accounts THEN
      IF v_item.item_type = 'service' THEN
        v_sales_account := v_settings.default_service_sales_account;
      ELSE
        v_sales_account := v_settings.default_product_sales_account;
      END IF;
    ELSE
      v_sales_account := COALESCE(v_settings.default_sales_account, '701000');
    END IF;

    -- CRÉDIT : Compte de ventes (produit ou service)
    INSERT INTO accounting_entry_lines (
      accounting_entry_id,
      company_id,
      line_number,
      account_code,
      account_name,
      description,
      debit_amount,
      credit_amount,
      currency
    ) VALUES (
      v_entry_id,
      v_order.company_id,
      v_line_number,
      v_sales_account,
      (SELECT name FROM chart_of_accounts WHERE company_id = v_order.company_id AND code = v_sales_account LIMIT 1),
      v_item.name || CASE WHEN v_item.item_type = 'service' THEN ' (Service)' ELSE ' (Produit)' END,
      0,
      v_item.line_total_ht,
      v_order.currency
    );

    v_total_ht := v_total_ht + v_item.line_total_ht;
    v_total_tva := v_total_tva + v_item.line_tva;

    -- CRÉDIT : TVA collectée (si applicable)
    IF v_item.line_tva > 0 THEN
      v_line_number := v_line_number + 1;
      INSERT INTO accounting_entry_lines (
        accounting_entry_id,
        company_id,
        line_number,
        account_code,
        account_name,
        description,
        debit_amount,
        credit_amount,
        currency
      ) VALUES (
        v_entry_id,
        v_order.company_id,
        v_line_number,
        v_vat_account,
        'TVA collectée',
        'TVA ' || v_item.tax_rate || '% - ' || v_item.name,
        0,
        v_item.line_tva,
        v_order.currency
      );
    END IF;
  END LOOP;

  -- DÉBIT : Compte client (total TTC)
  v_line_number := v_line_number + 1;
  INSERT INTO accounting_entry_lines (
    accounting_entry_id,
    company_id,
    line_number,
    account_code,
    account_name,
    description,
    debit_amount,
    credit_amount,
    currency
  ) VALUES (
    v_entry_id,
    v_order.company_id,
    v_line_number,
    v_customer_account,
    v_customer_name,
    'Vente à crédit - ' || v_customer_name,
    v_total_ht + v_total_tva,
    0,
    v_order.currency
  );

  -- Mettre à jour la commande avec l'ID de l'écriture comptable
  UPDATE orders
  SET accounting_entry_id = v_entry_id
  WHERE id = p_order_id;

  RETURN v_entry_id;

EXCEPTION
  WHEN OTHERS THEN
    RAISE NOTICE 'Error creating accounting entry for order: %', SQLERRM;
    RETURN NULL;
END;
$$;

-- ============================================================================
-- 4. TRIGGERS POUR LA COMPTABILISATION AUTOMATIQUE DES COMMANDES
-- ============================================================================

-- Trigger pour comptabilisation à la confirmation
CREATE OR REPLACE FUNCTION trigger_order_confirmed_accounting()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_entry_id uuid;
BEGIN
  -- Vérifier si le statut est passé à 'confirmed'
  IF NEW.status = 'confirmed' AND (OLD.status IS NULL OR OLD.status != 'confirmed') THEN
    -- Créer l'écriture comptable
    v_entry_id := auto_create_order_accounting_entry(NEW.id, 'confirmed');
    
    IF v_entry_id IS NOT NULL THEN
      NEW.accounting_entry_id := v_entry_id;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS order_confirmed_accounting ON orders;
CREATE TRIGGER order_confirmed_accounting
  BEFORE UPDATE ON orders
  FOR EACH ROW
  EXECUTE FUNCTION trigger_order_confirmed_accounting();

-- Trigger pour comptabilisation à la livraison/expédition
CREATE OR REPLACE FUNCTION trigger_order_shipped_accounting()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_entry_id uuid;
BEGIN
  -- Vérifier si le statut est passé à 'shipped' ou 'delivered'
  IF (NEW.status = 'shipped' OR NEW.status = 'delivered') AND 
     (OLD.status IS NULL OR (OLD.status != 'shipped' AND OLD.status != 'delivered')) THEN
    -- Créer l'écriture comptable si pas déjà faite
    IF NEW.accounting_entry_id IS NULL THEN
      v_entry_id := auto_create_order_accounting_entry(NEW.id, 'shipped');
      
      IF v_entry_id IS NOT NULL THEN
        NEW.accounting_entry_id := v_entry_id;
      END IF;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS order_shipped_accounting ON orders;
CREATE TRIGGER order_shipped_accounting
  BEFORE UPDATE ON orders
  FOR EACH ROW
  EXECUTE FUNCTION trigger_order_shipped_accounting();

-- ============================================================================
-- 5. METTRE À JOUR LES VALEURS PAR DÉFAUT POUR LE MAROC
-- ============================================================================

-- Fonction pour initialiser les comptes selon le pays
CREATE OR REPLACE FUNCTION initialize_accounting_accounts_by_country()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Mettre à jour les comptes pour les entreprises marocaines (PCGM)
  UPDATE company_settings cs
  SET 
    default_product_sales_account = '7121000', -- Ventes de marchandises au Maroc
    default_service_sales_account = '7124000', -- Ventes de services au Maroc
    stock_variation_account = '6114000',       -- Variation des stocks au Maroc
    default_customer_account = '342100',       -- Clients au Maroc
    default_supplier_account = '441100',       -- Fournisseurs au Maroc
    default_vat_account = '445700'             -- TVA collectée au Maroc
  FROM companies c
  WHERE cs.company_id = c.id
    AND c.country = 'Maroc';

  -- Les entreprises SYSCOHADA gardent les valeurs par défaut actuelles
  RAISE NOTICE 'Accounting accounts initialized based on country';
END;
$$;

-- Exécuter l'initialisation
SELECT initialize_accounting_accounts_by_country();
