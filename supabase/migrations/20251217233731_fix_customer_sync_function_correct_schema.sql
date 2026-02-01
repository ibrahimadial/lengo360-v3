/*
  # Correction de la fonction de synchronisation client vers CRM

  1. Problème identifié
    - La fonction utilise first_name et last_name qui n'existent pas dans customers
    - La table customers utilise une colonne 'name' unique
  
  2. Solution
    - Diviser le champ 'name' en first_name et last_name
    - Si le nom contient plusieurs mots, le premier devient first_name, le reste devient last_name
    - Utiliser company_name pour l'organisation
*/

-- Fonction corrigée pour synchroniser un client vers le CRM
CREATE OR REPLACE FUNCTION sync_customer_to_crm()
RETURNS TRIGGER AS $$
DECLARE
  v_contact_id uuid;
  v_entity_types text[];
  v_entity_type text;
  v_first_name text;
  v_last_name text;
  v_name_parts text[];
BEGIN
  -- Déterminer le type d'entité selon le status
  IF NEW.status = 'prospect' THEN
    v_entity_type := 'prospect';
  ELSE
    v_entity_type := 'client';
  END IF;

  -- Diviser le nom en prénom et nom de famille
  IF NEW.name IS NOT NULL THEN
    v_name_parts := string_to_array(trim(NEW.name), ' ');
    IF array_length(v_name_parts, 1) >= 2 THEN
      v_first_name := v_name_parts[1];
      v_last_name := array_to_string(v_name_parts[2:array_length(v_name_parts, 1)], ' ');
    ELSE
      v_first_name := NEW.name;
      v_last_name := NEW.name;
    END IF;
  ELSE
    v_first_name := 'N/A';
    v_last_name := 'N/A';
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
      first_name = v_first_name,
      last_name = v_last_name,
      email = COALESCE(NEW.email, email),
      phone = COALESCE(NEW.phone, phone),
      mobile = COALESCE(NEW.mobile, mobile),
      organization = COALESCE(NEW.company_name, organization),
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
      v_first_name,
      v_last_name,
      NEW.email,
      NEW.phone,
      NEW.mobile,
      NEW.company_name,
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

-- Recréer le trigger
DROP TRIGGER IF EXISTS trigger_sync_customer_to_crm ON customers;
CREATE TRIGGER trigger_sync_customer_to_crm
  AFTER INSERT OR UPDATE ON customers
  FOR EACH ROW
  EXECUTE FUNCTION sync_customer_to_crm();

-- Re-synchroniser tous les clients existants
DO $$
DECLARE
  v_customer RECORD;
  v_contact_id uuid;
  v_entity_types text[];
  v_entity_type text;
  v_first_name text;
  v_last_name text;
  v_name_parts text[];
BEGIN
  FOR v_customer IN
    SELECT * FROM customers
  LOOP
    BEGIN
      -- Déterminer le type d'entité
      IF v_customer.status = 'prospect' THEN
        v_entity_type := 'prospect';
      ELSE
        v_entity_type := 'client';
      END IF;

      -- Diviser le nom
      IF v_customer.name IS NOT NULL THEN
        v_name_parts := string_to_array(trim(v_customer.name), ' ');
        IF array_length(v_name_parts, 1) >= 2 THEN
          v_first_name := v_name_parts[1];
          v_last_name := array_to_string(v_name_parts[2:array_length(v_name_parts, 1)], ' ');
        ELSE
          v_first_name := v_customer.name;
          v_last_name := v_customer.name;
        END IF;
      ELSE
        v_first_name := 'N/A';
        v_last_name := 'N/A';
      END IF;

      -- Chercher si un contact existe déjà
      SELECT id, entity_types INTO v_contact_id, v_entity_types
      FROM crm_contacts
      WHERE customer_id = v_customer.id AND company_id = v_customer.company_id;

      IF v_contact_id IS NOT NULL THEN
        -- Mettre à jour
        v_entity_types := array_remove(v_entity_types, 'client');
        v_entity_types := array_remove(v_entity_types, 'prospect');
        
        IF NOT (v_entity_type = ANY(v_entity_types)) THEN
          v_entity_types := array_append(v_entity_types, v_entity_type);
        END IF;

        UPDATE crm_contacts
        SET
          entity_types = v_entity_types,
          first_name = v_first_name,
          last_name = v_last_name,
          email = COALESCE(v_customer.email, email),
          phone = COALESCE(v_customer.phone, phone),
          mobile = COALESCE(v_customer.mobile, mobile),
          organization = COALESCE(v_customer.company_name, organization),
          address = COALESCE(v_customer.address, address),
          city = COALESCE(v_customer.city, city),
          country = COALESCE(v_customer.country, country),
          website = COALESCE(v_customer.website, website),
          lifecycle_stage = CASE 
            WHEN v_customer.status = 'prospect' THEN 'prospect'
            ELSE 'customer'
          END,
          updated_at = now()
        WHERE id = v_contact_id;
      ELSE
        -- Créer un nouveau contact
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
          v_customer.company_id,
          v_customer.id,
          v_first_name,
          v_last_name,
          v_customer.email,
          v_customer.phone,
          v_customer.mobile,
          v_customer.company_name,
          v_customer.address,
          v_customer.city,
          v_customer.country,
          v_customer.website,
          CASE 
            WHEN v_customer.status = 'prospect' THEN 'prospect'
            ELSE 'customer'
          END,
          ARRAY[v_entity_type],
          'customer'
        );
      END IF;
    EXCEPTION
      WHEN OTHERS THEN
        RAISE NOTICE 'Erreur client %: %', v_customer.id, SQLERRM;
    END;
  END LOOP;
END $$;
