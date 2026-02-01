/*
  # Système d'historique des modifications

  1. Nouvelles colonnes
    - Ajout de `updated_by` aux tables quotes, invoices, crm_opportunities

  2. Nouvelle table
    - `modification_history`
      - `id` (uuid, primary key)
      - `table_name` (text) - Nom de la table modifiée
      - `record_id` (uuid) - ID de l'enregistrement modifié
      - `action` (text) - Type d'action (created, updated, deleted)
      - `old_values` (jsonb) - Valeurs avant modification
      - `new_values` (jsonb) - Valeurs après modification
      - `changes_summary` (text) - Résumé des changements
      - `modified_by` (uuid) - Utilisateur qui a fait la modification
      - `modified_at` (timestamptz) - Date de modification
      - `company_id` (uuid) - ID de l'entreprise

  3. Sécurité
    - Enable RLS sur modification_history
    - Policies pour que les utilisateurs voient uniquement l'historique de leur entreprise

  4. Fonctions et Triggers
    - Fonction générique pour enregistrer les modifications
    - Triggers sur quotes, invoices, crm_opportunities
*/

-- Ajouter les colonnes updated_by
ALTER TABLE quotes ADD COLUMN IF NOT EXISTS updated_by uuid REFERENCES profiles(id);
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS updated_by uuid REFERENCES profiles(id);
ALTER TABLE crm_opportunities ADD COLUMN IF NOT EXISTS updated_by uuid REFERENCES profiles(id);

-- Créer des index pour les colonnes updated_by
CREATE INDEX IF NOT EXISTS idx_quotes_updated_by ON quotes(updated_by);
CREATE INDEX IF NOT EXISTS idx_invoices_updated_by ON invoices(updated_by);
CREATE INDEX IF NOT EXISTS idx_crm_opportunities_updated_by ON crm_opportunities(updated_by);

-- Créer la table d'historique des modifications
CREATE TABLE IF NOT EXISTS modification_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  table_name text NOT NULL,
  record_id uuid NOT NULL,
  action text NOT NULL CHECK (action IN ('created', 'updated', 'deleted')),
  old_values jsonb,
  new_values jsonb,
  changes_summary text,
  modified_by uuid REFERENCES profiles(id),
  modified_at timestamptz DEFAULT now(),
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE,
  CONSTRAINT fk_company FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE
);

-- Créer des index pour optimiser les requêtes
CREATE INDEX IF NOT EXISTS idx_modification_history_table_name ON modification_history(table_name);
CREATE INDEX IF NOT EXISTS idx_modification_history_record_id ON modification_history(record_id);
CREATE INDEX IF NOT EXISTS idx_modification_history_company_id ON modification_history(company_id);
CREATE INDEX IF NOT EXISTS idx_modification_history_modified_by ON modification_history(modified_by);
CREATE INDEX IF NOT EXISTS idx_modification_history_modified_at ON modification_history(modified_at DESC);
CREATE INDEX IF NOT EXISTS idx_modification_history_table_record ON modification_history(table_name, record_id);

-- Enable RLS
ALTER TABLE modification_history ENABLE ROW LEVEL SECURITY;

-- Policy pour SELECT: les utilisateurs peuvent voir l'historique de leur entreprise
CREATE POLICY "Users can view modification history of their company"
  ON modification_history FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

-- Policy pour INSERT: service role uniquement (via triggers)
CREATE POLICY "Service role can insert modification history"
  ON modification_history FOR INSERT
  TO service_role
  WITH CHECK (true);

-- Fonction pour enregistrer les modifications
CREATE OR REPLACE FUNCTION record_modification()
RETURNS TRIGGER AS $$
DECLARE
  v_company_id uuid;
  v_modified_by uuid;
  v_old_values jsonb;
  v_new_values jsonb;
  v_changes_summary text;
  v_changes text[];
BEGIN
  -- Récupérer le company_id
  IF TG_OP = 'DELETE' THEN
    v_company_id := OLD.company_id;
    v_modified_by := auth.uid();
  ELSE
    v_company_id := NEW.company_id;
    v_modified_by := COALESCE(NEW.updated_by, NEW.created_by, auth.uid());
  END IF;

  -- Construire les valeurs old et new selon l'opération
  IF TG_OP = 'INSERT' THEN
    v_old_values := NULL;
    v_new_values := to_jsonb(NEW);
    v_changes_summary := 'Création';

  ELSIF TG_OP = 'UPDATE' THEN
    v_old_values := to_jsonb(OLD);
    v_new_values := to_jsonb(NEW);

    -- Construire un résumé des changements
    v_changes := ARRAY[]::text[];

    -- Vérifier les changements courants selon la table
    IF TG_TABLE_NAME = 'quotes' THEN
      IF OLD.status IS DISTINCT FROM NEW.status THEN
        v_changes := array_append(v_changes, 'Statut: ' || COALESCE(OLD.status, 'vide') || ' → ' || COALESCE(NEW.status, 'vide'));
      END IF;
      IF OLD.total IS DISTINCT FROM NEW.total THEN
        v_changes := array_append(v_changes, 'Total: ' || COALESCE(OLD.total::text, '0') || ' → ' || COALESCE(NEW.total::text, '0'));
      END IF;
      IF OLD.customer_id IS DISTINCT FROM NEW.customer_id THEN
        v_changes := array_append(v_changes, 'Client modifié');
      END IF;

    ELSIF TG_TABLE_NAME = 'invoices' THEN
      IF OLD.status IS DISTINCT FROM NEW.status THEN
        v_changes := array_append(v_changes, 'Statut: ' || COALESCE(OLD.status, 'vide') || ' → ' || COALESCE(NEW.status, 'vide'));
      END IF;
      IF OLD.total_amount IS DISTINCT FROM NEW.total_amount THEN
        v_changes := array_append(v_changes, 'Montant: ' || COALESCE(OLD.total_amount::text, '0') || ' → ' || COALESCE(NEW.total_amount::text, '0'));
      END IF;
      IF OLD.payment_status IS DISTINCT FROM NEW.payment_status THEN
        v_changes := array_append(v_changes, 'Paiement: ' || COALESCE(OLD.payment_status, 'vide') || ' → ' || COALESCE(NEW.payment_status, 'vide'));
      END IF;

    ELSIF TG_TABLE_NAME = 'crm_opportunities' THEN
      IF OLD.status IS DISTINCT FROM NEW.status THEN
        v_changes := array_append(v_changes, 'Statut: ' || COALESCE(OLD.status, 'vide') || ' → ' || COALESCE(NEW.status, 'vide'));
      END IF;
      IF OLD.value IS DISTINCT FROM NEW.value THEN
        v_changes := array_append(v_changes, 'Valeur: ' || COALESCE(OLD.value::text, '0') || ' → ' || COALESCE(NEW.value::text, '0'));
      END IF;
      IF OLD.probability IS DISTINCT FROM NEW.probability THEN
        v_changes := array_append(v_changes, 'Probabilité: ' || COALESCE(OLD.probability::text, '0') || '% → ' || COALESCE(NEW.probability::text, '0') || '%');
      END IF;
    END IF;

    IF array_length(v_changes, 1) > 0 THEN
      v_changes_summary := 'Modification: ' || array_to_string(v_changes, ', ');
    ELSE
      v_changes_summary := 'Modification';
    END IF;

  ELSIF TG_OP = 'DELETE' THEN
    v_old_values := to_jsonb(OLD);
    v_new_values := NULL;
    v_changes_summary := 'Suppression';
  END IF;

  -- Insérer dans l'historique
  INSERT INTO modification_history (
    table_name,
    record_id,
    action,
    old_values,
    new_values,
    changes_summary,
    modified_by,
    modified_at,
    company_id
  ) VALUES (
    TG_TABLE_NAME,
    COALESCE(NEW.id, OLD.id),
    LOWER(TG_OP),
    v_old_values,
    v_new_values,
    v_changes_summary,
    v_modified_by,
    now(),
    v_company_id
  );

  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  ELSE
    RETURN NEW;
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Créer les triggers pour quotes
DROP TRIGGER IF EXISTS trigger_quotes_modification ON quotes;
CREATE TRIGGER trigger_quotes_modification
  AFTER INSERT OR UPDATE OR DELETE ON quotes
  FOR EACH ROW
  EXECUTE FUNCTION record_modification();

-- Créer les triggers pour invoices
DROP TRIGGER IF EXISTS trigger_invoices_modification ON invoices;
CREATE TRIGGER trigger_invoices_modification
  AFTER INSERT OR UPDATE OR DELETE ON invoices
  FOR EACH ROW
  EXECUTE FUNCTION record_modification();

-- Créer les triggers pour crm_opportunities
DROP TRIGGER IF EXISTS trigger_opportunities_modification ON crm_opportunities;
CREATE TRIGGER trigger_opportunities_modification
  AFTER INSERT OR UPDATE OR DELETE ON crm_opportunities
  FOR EACH ROW
  EXECUTE FUNCTION record_modification();

-- Fonction pour récupérer l'historique d'un enregistrement
CREATE OR REPLACE FUNCTION get_record_history(
  p_table_name text,
  p_record_id uuid
)
RETURNS TABLE (
  id uuid,
  action text,
  changes_summary text,
  modified_by_name text,
  modified_at timestamptz
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    mh.id,
    mh.action,
    mh.changes_summary,
    COALESCE(p.first_name || ' ' || p.last_name, p.email) as modified_by_name,
    mh.modified_at
  FROM modification_history mh
  LEFT JOIN profiles p ON p.id = mh.modified_by
  WHERE mh.table_name = p_table_name
    AND mh.record_id = p_record_id
  ORDER BY mh.modified_at DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Créer une vue pour faciliter la consultation de l'historique
CREATE OR REPLACE VIEW modification_history_view AS
SELECT
  mh.id,
  mh.table_name,
  mh.record_id,
  mh.action,
  mh.changes_summary,
  mh.modified_at,
  mh.company_id,
  COALESCE(p.first_name || ' ' || p.last_name, p.email) as modified_by_name,
  p.email as modified_by_email,
  CASE mh.table_name
    WHEN 'quotes' THEN q.quote_number
    WHEN 'invoices' THEN i.invoice_number
    WHEN 'crm_opportunities' THEN o.name
    ELSE NULL
  END as record_reference
FROM modification_history mh
LEFT JOIN profiles p ON p.id = mh.modified_by
LEFT JOIN quotes q ON mh.table_name = 'quotes' AND mh.record_id = q.id
LEFT JOIN invoices i ON mh.table_name = 'invoices' AND mh.record_id = i.id
LEFT JOIN crm_opportunities o ON mh.table_name = 'crm_opportunities' AND mh.record_id = o.id;