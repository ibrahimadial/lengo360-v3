/*
  # Force la synchronisation des clients vers le CRM

  1. Description
    - Force la resynchronisation de tous les clients, fournisseurs et partenaires vers crm_contacts
    - Résout le problème des contacts non synchronisés
    - Nettoie les doublons potentiels

  2. Méthode
    - Utilise les fonctions de synchronisation existantes
    - S'exécute pour toutes les entités existantes
    - Gère les erreurs sans bloquer la migration
*/

-- Fonction pour forcer la synchronisation d'un client
CREATE OR REPLACE FUNCTION force_sync_single_customer(customer_row customers)
RETURNS void AS $$
BEGIN
  -- Appeler la fonction de synchronisation avec le client comme NEW
  PERFORM sync_customer_to_crm() FROM (SELECT customer_row.*) AS t(NEW);
EXCEPTION
  WHEN OTHERS THEN
    RAISE NOTICE 'Erreur sync client %: %', customer_row.id, SQLERRM;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Forcer la synchronisation de tous les clients
DO $$
DECLARE
  v_customer RECORD;
  v_count INTEGER := 0;
BEGIN
  FOR v_customer IN SELECT * FROM customers ORDER BY created_at
  LOOP
    BEGIN
      -- Créer ou mettre à jour le contact CRM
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
        sync_source,
        created_at,
        updated_at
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
        'customer',
        ARRAY['client'],
        'customer',
        COALESCE(v_customer.created_at, now()),
        now()
      )
      ON CONFLICT (customer_id) WHERE customer_id IS NOT NULL
      DO UPDATE SET
        first_name = COALESCE(EXCLUDED.first_name, crm_contacts.first_name),
        last_name = COALESCE(EXCLUDED.last_name, crm_contacts.last_name),
        email = COALESCE(EXCLUDED.email, crm_contacts.email),
        phone = COALESCE(EXCLUDED.phone, crm_contacts.phone),
        mobile = COALESCE(EXCLUDED.mobile, crm_contacts.mobile),
        organization = COALESCE(EXCLUDED.organization, crm_contacts.organization),
        address = COALESCE(EXCLUDED.address, crm_contacts.address),
        city = COALESCE(EXCLUDED.city, crm_contacts.city),
        country = COALESCE(EXCLUDED.country, crm_contacts.country),
        website = COALESCE(EXCLUDED.website, crm_contacts.website),
        lifecycle_stage = 'customer',
        entity_types = CASE
          WHEN 'client' = ANY(crm_contacts.entity_types) THEN crm_contacts.entity_types
          ELSE array_append(crm_contacts.entity_types, 'client')
        END,
        updated_at = now();

      v_count := v_count + 1;
    EXCEPTION
      WHEN OTHERS THEN
        RAISE NOTICE 'Erreur synchronisation client % (%): %', v_customer.id, v_customer.email, SQLERRM;
    END;
  END LOOP;

  RAISE NOTICE 'Synchronisation terminée: % clients traités', v_count;
END $$;

-- Forcer la synchronisation de tous les fournisseurs
DO $$
DECLARE
  v_supplier RECORD;
  v_count INTEGER := 0;
BEGIN
  FOR v_supplier IN SELECT * FROM suppliers ORDER BY created_at
  LOOP
    BEGIN
      -- Chercher si contact existe par email ou supplier_id
      DECLARE
        v_contact_id uuid;
      BEGIN
        SELECT id INTO v_contact_id
        FROM crm_contacts
        WHERE (supplier_id = v_supplier.id OR (email = v_supplier.email AND v_supplier.email IS NOT NULL))
          AND company_id = v_supplier.company_id
        LIMIT 1;

        IF v_contact_id IS NOT NULL THEN
          -- Mettre à jour
          UPDATE crm_contacts
          SET
            supplier_id = v_supplier.id,
            entity_types = CASE
              WHEN 'fournisseur' = ANY(entity_types) THEN entity_types
              ELSE array_append(entity_types, 'fournisseur')
            END,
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
          -- Créer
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
            sync_source,
            created_at,
            updated_at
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
            'supplier',
            COALESCE(v_supplier.created_at, now()),
            now()
          );
        END IF;
      END;

      v_count := v_count + 1;
    EXCEPTION
      WHEN OTHERS THEN
        RAISE NOTICE 'Erreur synchronisation fournisseur % (%): %', v_supplier.id, v_supplier.name, SQLERRM;
    END;
  END LOOP;

  RAISE NOTICE 'Synchronisation terminée: % fournisseurs traités', v_count;
END $$;

-- Forcer la synchronisation de tous les partenaires
DO $$
DECLARE
  v_partner RECORD;
  v_count INTEGER := 0;
BEGIN
  FOR v_partner IN SELECT * FROM partners ORDER BY created_at
  LOOP
    BEGIN
      -- Chercher si contact existe par email ou partner_id
      DECLARE
        v_contact_id uuid;
      BEGIN
        SELECT id INTO v_contact_id
        FROM crm_contacts
        WHERE (partner_id = v_partner.id OR (email = v_partner.email AND v_partner.email IS NOT NULL))
          AND company_id = v_partner.company_id
        LIMIT 1;

        IF v_contact_id IS NOT NULL THEN
          -- Mettre à jour
          UPDATE crm_contacts
          SET
            partner_id = v_partner.id,
            entity_types = CASE
              WHEN 'partenaire' = ANY(entity_types) THEN entity_types
              ELSE array_append(entity_types, 'partenaire')
            END,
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
          -- Créer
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
            sync_source,
            created_at,
            updated_at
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
            'partner',
            COALESCE(v_partner.created_at, now()),
            now()
          );
        END IF;
      END;

      v_count := v_count + 1;
    EXCEPTION
      WHEN OTHERS THEN
        RAISE NOTICE 'Erreur synchronisation partenaire % (%): %', v_partner.id, v_partner.name, SQLERRM;
    END;
  END LOOP;

  RAISE NOTICE 'Synchronisation terminée: % partenaires traités', v_count;
END $$;

-- Ajouter une contrainte unique pour éviter les doublons de customer_id
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'crm_contacts_customer_id_key'
  ) THEN
    CREATE UNIQUE INDEX crm_contacts_customer_id_key ON crm_contacts(customer_id) WHERE customer_id IS NOT NULL;
  END IF;
END $$;

-- Nettoyer la fonction temporaire
DROP FUNCTION IF EXISTS force_sync_single_customer(customers);