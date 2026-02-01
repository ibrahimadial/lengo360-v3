/*
  # Ajout de la synchronisation des prospects vers le CRM

  1. Modifications
    - Les prospects sont stockés dans la table `customers` avec `status = 'prospect'`
    - Mise à jour de la fonction sync_customer_to_crm() pour gérer les prospects
    - Ajout du type 'prospect' dans entity_types quand status = 'prospect'
  
  2. Notes
    - Un contact peut être à la fois prospect ET client selon l'évolution de son status
    - Quand un prospect devient client, son type dans le CRM est mis à jour
*/

-- Mise à jour de la fonction sync_customer_to_crm pour gérer les prospects
CREATE OR REPLACE FUNCTION sync_customer_to_crm()
RETURNS TRIGGER AS $$
DECLARE
  v_contact_id uuid;
  v_entity_types text[];
  v_entity_type text;
BEGIN
  -- Déterminer le type d'entité selon le status
  IF NEW.status = 'prospect' THEN
    v_entity_type := 'prospect';
  ELSE
    v_entity_type := 'client';
  END IF;

  -- Chercher si un contact CRM existe déjà pour ce client/prospect
  SELECT id, entity_types INTO v_contact_id, v_entity_types
  FROM crm_contacts
  WHERE customer_id = NEW.id AND company_id = NEW.company_id;

  IF v_contact_id IS NOT NULL THEN
    -- Mettre à jour le contact existant
    -- Retirer l'ancien type s'il change (prospect -> client ou inversement)
    v_entity_types := array_remove(v_entity_types, 'client');
    v_entity_types := array_remove(v_entity_types, 'prospect');
    
    -- Ajouter le nouveau type
    IF NOT (v_entity_type = ANY(v_entity_types)) THEN
      v_entity_types := array_append(v_entity_types, v_entity_type);
    END IF;

    UPDATE crm_contacts
    SET
      entity_types = v_entity_types,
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
      lifecycle_stage = CASE 
        WHEN NEW.status = 'prospect' THEN 'prospect'
        ELSE 'customer'
      END,
      updated_at = now()
    WHERE id = v_contact_id;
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
      CASE 
        WHEN NEW.status = 'prospect' THEN 'prospect'
        ELSE 'customer'
      END,
      ARRAY[v_entity_type],
      'customer'
    );
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Recréer le trigger (il sera automatiquement remplacé)
DROP TRIGGER IF EXISTS trigger_sync_customer_to_crm ON customers;
CREATE TRIGGER trigger_sync_customer_to_crm
  AFTER INSERT OR UPDATE ON customers
  FOR EACH ROW
  EXECUTE FUNCTION sync_customer_to_crm();
