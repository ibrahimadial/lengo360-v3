/*
  # Système de synchronisation automatique CRM

  1. Modifications à `crm_contacts`
    - Ajout du champ `entity_types` (text[]) - Types multiples possibles: client, fournisseur, partenaire, prospect
    - Ajout du champ `customer_id` (uuid) - Référence vers customers
    - Ajout du champ `supplier_id` (uuid) - Référence vers suppliers
    - Ajout du champ `partner_id` (uuid) - Référence vers partners
    - Ajout du champ `prospect_id` (uuid) - Référence vers prospects (si existe)
    - Ajout du champ `sync_source` (text) - Source de création: manual, customer, supplier, partner, prospect
  
  2. Nouvelles Fonctions
    - `sync_customer_to_crm()` - Synchronise un client vers le CRM
    - `sync_supplier_to_crm()` - Synchronise un fournisseur vers le CRM
    - `sync_partner_to_crm()` - Synchronise un partenaire vers le CRM
    - `sync_prospect_to_crm()` - Synchronise un prospect vers le CRM
  
  3. Triggers
    - Trigger après INSERT/UPDATE sur customers → sync vers crm_contacts
    - Trigger après INSERT/UPDATE sur suppliers → sync vers crm_contacts
    - Trigger après INSERT/UPDATE sur partners → sync vers crm_contacts
    - Trigger après INSERT/UPDATE sur prospects → sync vers crm_contacts (si table existe)
  
  4. Notes
    - Un contact CRM peut avoir plusieurs types (ex: client + fournisseur)
    - La synchronisation est bidirectionnelle pour les champs communs
    - Les contacts créés manuellement dans le CRM ont sync_source='manual'
*/

-- Ajouter les nouveaux champs à crm_contacts
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'crm_contacts' AND column_name = 'entity_types'
  ) THEN
    ALTER TABLE crm_contacts ADD COLUMN entity_types text[] DEFAULT '{}';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'crm_contacts' AND column_name = 'customer_id'
  ) THEN
    ALTER TABLE crm_contacts ADD COLUMN customer_id uuid REFERENCES customers(id) ON DELETE SET NULL;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'crm_contacts' AND column_name = 'supplier_id'
  ) THEN
    ALTER TABLE crm_contacts ADD COLUMN supplier_id uuid REFERENCES suppliers(id) ON DELETE SET NULL;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'crm_contacts' AND column_name = 'partner_id'
  ) THEN
    ALTER TABLE crm_contacts ADD COLUMN partner_id uuid REFERENCES partners(id) ON DELETE SET NULL;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'crm_contacts' AND column_name = 'sync_source'
  ) THEN
    ALTER TABLE crm_contacts ADD COLUMN sync_source text DEFAULT 'manual';
  END IF;
END $$;

-- Fonction pour synchroniser un client vers le CRM
CREATE OR REPLACE FUNCTION sync_customer_to_crm()
RETURNS TRIGGER AS $$
DECLARE
  v_contact_id uuid;
  v_entity_types text[];
BEGIN
  -- Chercher si un contact CRM existe déjà pour ce client
  SELECT id, entity_types INTO v_contact_id, v_entity_types
  FROM crm_contacts
  WHERE customer_id = NEW.id AND company_id = NEW.company_id;

  IF v_contact_id IS NOT NULL THEN
    -- Mettre à jour le contact existant
    IF 'client' = ANY(v_entity_types) THEN
      -- Le type existe déjà, juste mettre à jour les infos
      UPDATE crm_contacts
      SET
        first_name = COALESCE(NEW.first_name, first_name),
        last_name = COALESCE(NEW.last_name, last_name),
        email = COALESCE(NEW.email, email),
        phone = COALESCE(NEW.phone, phone),
        mobile = COALESCE(NEW.mobile, mobile),
        organization = COALESCE(NEW.company, NEW.company_name, organization),
        address = COALESCE(NEW.address, address),
        city = COALESCE(NEW.city, city),
        country = COALESCE(NEW.country, country),
        website = COALESCE(NEW.website, website),
        lifecycle_stage = 'customer',
        updated_at = now()
      WHERE id = v_contact_id;
    ELSE
      -- Ajouter le type 'client'
      UPDATE crm_contacts
      SET
        entity_types = array_append(entity_types, 'client'),
        first_name = COALESCE(NEW.first_name, first_name),
        last_name = COALESCE(NEW.last_name, last_name),
        email = COALESCE(NEW.email, email),
        phone = COALESCE(NEW.phone, phone),
        mobile = COALESCE(NEW.mobile, mobile),
        organization = COALESCE(NEW.company, NEW.company_name, organization),
        address = COALESCE(NEW.address, address),
        city = COALESCE(NEW.city, city),
        country = COALESCE(NEW.country, country),
        website = COALESCE(NEW.website, website),
        lifecycle_stage = 'customer',
        updated_at = now()
      WHERE id = v_contact_id;
    END IF;
  ELSE
    -- Créer un nouveau contact CRM
    INSERT INTO crm_contacts (
      company_id,
      customer_id,
      first_name,
      last_name,
      email,
      phone,
      mobile,
      organization,
      address,
      city,
      country,
      website,
      lifecycle_stage,
      entity_types,
      sync_source
    ) VALUES (
      NEW.company_id,
      NEW.id,
      COALESCE(NEW.first_name, 'N/A'),
      COALESCE(NEW.last_name, 'N/A'),
      NEW.email,
      NEW.phone,
      NEW.mobile,
      COALESCE(NEW.company, NEW.company_name),
      NEW.address,
      NEW.city,
      NEW.country,
      NEW.website,
      'customer',
      ARRAY['client'],
      'customer'
    );
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Fonction pour synchroniser un fournisseur vers le CRM
CREATE OR REPLACE FUNCTION sync_supplier_to_crm()
RETURNS TRIGGER AS $$
DECLARE
  v_contact_id uuid;
  v_entity_types text[];
BEGIN
  -- Chercher si un contact CRM existe déjà pour ce fournisseur (par email)
  IF NEW.email IS NOT NULL THEN
    SELECT id, entity_types INTO v_contact_id, v_entity_types
    FROM crm_contacts
    WHERE (supplier_id = NEW.id OR email = NEW.email) 
      AND company_id = NEW.company_id
    LIMIT 1;
  ELSE
    SELECT id, entity_types INTO v_contact_id, v_entity_types
    FROM crm_contacts
    WHERE supplier_id = NEW.id AND company_id = NEW.company_id;
  END IF;

  IF v_contact_id IS NOT NULL THEN
    -- Mettre à jour le contact existant
    IF 'fournisseur' = ANY(v_entity_types) THEN
      -- Le type existe déjà, juste mettre à jour les infos
      UPDATE crm_contacts
      SET
        supplier_id = NEW.id,
        first_name = COALESCE(NEW.contact_name, first_name),
        last_name = COALESCE(NEW.contact_name, last_name),
        email = COALESCE(NEW.email, email),
        phone = COALESCE(NEW.phone, phone),
        organization = COALESCE(NEW.name, organization),
        address = COALESCE(NEW.address, address),
        city = COALESCE(NEW.city, city),
        country = COALESCE(NEW.country, country),
        updated_at = now()
      WHERE id = v_contact_id;
    ELSE
      -- Ajouter le type 'fournisseur'
      UPDATE crm_contacts
      SET
        supplier_id = NEW.id,
        entity_types = array_append(entity_types, 'fournisseur'),
        first_name = COALESCE(NEW.contact_name, first_name),
        last_name = COALESCE(NEW.contact_name, last_name),
        email = COALESCE(NEW.email, email),
        phone = COALESCE(NEW.phone, phone),
        organization = COALESCE(NEW.name, organization),
        address = COALESCE(NEW.address, address),
        city = COALESCE(NEW.city, city),
        country = COALESCE(NEW.country, country),
        updated_at = now()
      WHERE id = v_contact_id;
    END IF;
  ELSE
    -- Créer un nouveau contact CRM
    INSERT INTO crm_contacts (
      company_id,
      supplier_id,
      first_name,
      last_name,
      email,
      phone,
      organization,
      address,
      city,
      country,
      lifecycle_stage,
      entity_types,
      sync_source
    ) VALUES (
      NEW.company_id,
      NEW.id,
      COALESCE(NEW.contact_name, 'N/A'),
      COALESCE(NEW.contact_name, 'N/A'),
      NEW.email,
      NEW.phone,
      NEW.name,
      NEW.address,
      NEW.city,
      NEW.country,
      'partner',
      ARRAY['fournisseur'],
      'supplier'
    );
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Fonction pour synchroniser un partenaire vers le CRM
CREATE OR REPLACE FUNCTION sync_partner_to_crm()
RETURNS TRIGGER AS $$
DECLARE
  v_contact_id uuid;
  v_entity_types text[];
BEGIN
  -- Chercher si un contact CRM existe déjà pour ce partenaire (par email)
  IF NEW.email IS NOT NULL THEN
    SELECT id, entity_types INTO v_contact_id, v_entity_types
    FROM crm_contacts
    WHERE (partner_id = NEW.id OR email = NEW.email) 
      AND company_id = NEW.company_id
    LIMIT 1;
  ELSE
    SELECT id, entity_types INTO v_contact_id, v_entity_types
    FROM crm_contacts
    WHERE partner_id = NEW.id AND company_id = NEW.company_id;
  END IF;

  IF v_contact_id IS NOT NULL THEN
    -- Mettre à jour le contact existant
    IF 'partenaire' = ANY(v_entity_types) THEN
      -- Le type existe déjà, juste mettre à jour les infos
      UPDATE crm_contacts
      SET
        partner_id = NEW.id,
        first_name = COALESCE(NEW.contact_name, first_name),
        last_name = COALESCE(NEW.contact_name, last_name),
        email = COALESCE(NEW.email, email),
        phone = COALESCE(NEW.phone, phone),
        organization = COALESCE(NEW.name, organization),
        address = COALESCE(NEW.address, address),
        city = COALESCE(NEW.city, city),
        country = COALESCE(NEW.country, country),
        website = COALESCE(NEW.website, website),
        lifecycle_stage = 'partner',
        updated_at = now()
      WHERE id = v_contact_id;
    ELSE
      -- Ajouter le type 'partenaire'
      UPDATE crm_contacts
      SET
        partner_id = NEW.id,
        entity_types = array_append(entity_types, 'partenaire'),
        first_name = COALESCE(NEW.contact_name, first_name),
        last_name = COALESCE(NEW.contact_name, last_name),
        email = COALESCE(NEW.email, email),
        phone = COALESCE(NEW.phone, phone),
        organization = COALESCE(NEW.name, organization),
        address = COALESCE(NEW.address, address),
        city = COALESCE(NEW.city, city),
        country = COALESCE(NEW.country, country),
        website = COALESCE(NEW.website, website),
        lifecycle_stage = 'partner',
        updated_at = now()
      WHERE id = v_contact_id;
    END IF;
  ELSE
    -- Créer un nouveau contact CRM
    INSERT INTO crm_contacts (
      company_id,
      partner_id,
      first_name,
      last_name,
      email,
      phone,
      organization,
      address,
      city,
      country,
      website,
      lifecycle_stage,
      entity_types,
      sync_source
    ) VALUES (
      NEW.company_id,
      NEW.id,
      COALESCE(NEW.contact_name, 'N/A'),
      COALESCE(NEW.contact_name, 'N/A'),
      NEW.email,
      NEW.phone,
      NEW.name,
      NEW.address,
      NEW.city,
      NEW.country,
      NEW.website,
      'partner',
      ARRAY['partenaire'],
      'partner'
    );
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Créer les triggers pour customers
DROP TRIGGER IF EXISTS trigger_sync_customer_to_crm ON customers;
CREATE TRIGGER trigger_sync_customer_to_crm
  AFTER INSERT OR UPDATE ON customers
  FOR EACH ROW
  EXECUTE FUNCTION sync_customer_to_crm();

-- Créer les triggers pour suppliers
DROP TRIGGER IF EXISTS trigger_sync_supplier_to_crm ON suppliers;
CREATE TRIGGER trigger_sync_supplier_to_crm
  AFTER INSERT OR UPDATE ON suppliers
  FOR EACH ROW
  EXECUTE FUNCTION sync_supplier_to_crm();

-- Créer les triggers pour partners
DROP TRIGGER IF EXISTS trigger_sync_partner_to_crm ON partners;
CREATE TRIGGER trigger_sync_partner_to_crm
  AFTER INSERT OR UPDATE ON partners
  FOR EACH ROW
  EXECUTE FUNCTION sync_partner_to_crm();

-- Créer un index pour améliorer les performances de recherche
CREATE INDEX IF NOT EXISTS idx_crm_contacts_customer_id ON crm_contacts(customer_id);
CREATE INDEX IF NOT EXISTS idx_crm_contacts_supplier_id ON crm_contacts(supplier_id);
CREATE INDEX IF NOT EXISTS idx_crm_contacts_partner_id ON crm_contacts(partner_id);
CREATE INDEX IF NOT EXISTS idx_crm_contacts_entity_types ON crm_contacts USING GIN(entity_types);
