/*
  # Correction: Synchronisation des entités existantes vers le CRM

  1. Description
    - Synchronise manuellement tous les clients, fournisseurs et partenaires existants vers crm_contacts
    - S'assure qu'aucun doublon n'est créé
    - Remplit les champs entity_types correctement
  
  2. Notes
    - Cette migration corrige l'approche précédente
    - Insère ou met à jour directement les contacts CRM
*/

-- Synchroniser tous les clients existants
DO $$
DECLARE
  v_customer RECORD;
  v_contact_id uuid;
  v_entity_types text[];
  v_entity_type text;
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
          first_name = COALESCE(v_customer.first_name, first_name),
          last_name = COALESCE(v_customer.last_name, last_name),
          email = COALESCE(v_customer.email, email),
          phone = COALESCE(v_customer.phone, phone),
          mobile = COALESCE(v_customer.mobile, mobile),
          organization = COALESCE(v_customer.company, v_customer.company_name, organization),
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
          COALESCE(v_customer.first_name, 'N/A'),
          COALESCE(v_customer.last_name, 'N/A'),
          v_customer.email,
          v_customer.phone,
          v_customer.mobile,
          COALESCE(v_customer.company, v_customer.company_name),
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

-- Synchroniser tous les fournisseurs existants
DO $$
DECLARE
  v_supplier RECORD;
  v_contact_id uuid;
  v_entity_types text[];
BEGIN
  FOR v_supplier IN
    SELECT * FROM suppliers
  LOOP
    BEGIN
      -- Chercher si un contact existe déjà
      IF v_supplier.email IS NOT NULL THEN
        SELECT id, entity_types INTO v_contact_id, v_entity_types
        FROM crm_contacts
        WHERE (supplier_id = v_supplier.id OR email = v_supplier.email) 
          AND company_id = v_supplier.company_id
        LIMIT 1;
      ELSE
        SELECT id, entity_types INTO v_contact_id, v_entity_types
        FROM crm_contacts
        WHERE supplier_id = v_supplier.id AND company_id = v_supplier.company_id;
      END IF;

      IF v_contact_id IS NOT NULL THEN
        -- Mettre à jour
        IF NOT ('fournisseur' = ANY(v_entity_types)) THEN
          v_entity_types := array_append(v_entity_types, 'fournisseur');
        END IF;

        UPDATE crm_contacts
        SET
          supplier_id = v_supplier.id,
          entity_types = v_entity_types,
          first_name = COALESCE(v_supplier.contact_name, first_name),
          last_name = COALESCE(v_supplier.contact_name, last_name),
          email = COALESCE(v_supplier.email, email),
          phone = COALESCE(v_supplier.phone, phone),
          organization = COALESCE(v_supplier.name, organization),
          address = COALESCE(v_supplier.address, address),
          city = COALESCE(v_supplier.city, city),
          country = COALESCE(v_supplier.country, country),
          updated_at = now()
        WHERE id = v_contact_id;
      ELSE
        -- Créer un nouveau contact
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
          v_supplier.company_id,
          v_supplier.id,
          COALESCE(v_supplier.contact_name, 'N/A'),
          COALESCE(v_supplier.contact_name, 'N/A'),
          v_supplier.email,
          v_supplier.phone,
          v_supplier.name,
          v_supplier.address,
          v_supplier.city,
          v_supplier.country,
          'partner',
          ARRAY['fournisseur'],
          'supplier'
        );
      END IF;
    EXCEPTION
      WHEN OTHERS THEN
        RAISE NOTICE 'Erreur fournisseur %: %', v_supplier.id, SQLERRM;
    END;
  END LOOP;
END $$;

-- Synchroniser tous les partenaires existants
DO $$
DECLARE
  v_partner RECORD;
  v_contact_id uuid;
  v_entity_types text[];
BEGIN
  FOR v_partner IN
    SELECT * FROM partners
  LOOP
    BEGIN
      -- Chercher si un contact existe déjà
      IF v_partner.email IS NOT NULL THEN
        SELECT id, entity_types INTO v_contact_id, v_entity_types
        FROM crm_contacts
        WHERE (partner_id = v_partner.id OR email = v_partner.email) 
          AND company_id = v_partner.company_id
        LIMIT 1;
      ELSE
        SELECT id, entity_types INTO v_contact_id, v_entity_types
        FROM crm_contacts
        WHERE partner_id = v_partner.id AND company_id = v_partner.company_id;
      END IF;

      IF v_contact_id IS NOT NULL THEN
        -- Mettre à jour
        IF NOT ('partenaire' = ANY(v_entity_types)) THEN
          v_entity_types := array_append(v_entity_types, 'partenaire');
        END IF;

        UPDATE crm_contacts
        SET
          partner_id = v_partner.id,
          entity_types = v_entity_types,
          first_name = COALESCE(v_partner.contact_name, first_name),
          last_name = COALESCE(v_partner.contact_name, last_name),
          email = COALESCE(v_partner.email, email),
          phone = COALESCE(v_partner.phone, phone),
          organization = COALESCE(v_partner.name, organization),
          address = COALESCE(v_partner.address, address),
          city = COALESCE(v_partner.city, city),
          country = COALESCE(v_partner.country, country),
          website = COALESCE(v_partner.website, website),
          lifecycle_stage = 'partner',
          updated_at = now()
        WHERE id = v_contact_id;
      ELSE
        -- Créer un nouveau contact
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
          v_partner.company_id,
          v_partner.id,
          COALESCE(v_partner.contact_name, 'N/A'),
          COALESCE(v_partner.contact_name, 'N/A'),
          v_partner.email,
          v_partner.phone,
          v_partner.name,
          v_partner.address,
          v_partner.city,
          v_partner.country,
          v_partner.website,
          'partner',
          ARRAY['partenaire'],
          'partner'
        );
      END IF;
    EXCEPTION
      WHEN OTHERS THEN
        RAISE NOTICE 'Erreur partenaire %: %', v_partner.id, SQLERRM;
    END;
  END LOOP;
END $$;
