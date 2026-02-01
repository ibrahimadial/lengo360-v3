/*
  # Synchronisation des entités existantes vers le CRM

  1. Description
    - Synchronise tous les clients, fournisseurs et partenaires existants vers crm_contacts
    - S'assure qu'aucun doublon n'est créé
    - Remplit les champs entity_types correctement
  
  2. Notes
    - Cette migration s'exécute une seule fois au démarrage
    - Les futures modifications seront gérées automatiquement par les triggers
*/

-- Synchroniser tous les clients existants
DO $$
DECLARE
  v_customer RECORD;
BEGIN
  FOR v_customer IN
    SELECT * FROM customers
  LOOP
    BEGIN
      PERFORM sync_customer_to_crm() FROM (SELECT v_customer.* AS NEW) AS subquery;
    EXCEPTION
      WHEN OTHERS THEN
        RAISE NOTICE 'Erreur lors de la synchronisation du client %: %', v_customer.id, SQLERRM;
    END;
  END LOOP;
END $$;

-- Synchroniser tous les fournisseurs existants
DO $$
DECLARE
  v_supplier RECORD;
BEGIN
  FOR v_supplier IN
    SELECT * FROM suppliers
  LOOP
    BEGIN
      PERFORM sync_supplier_to_crm() FROM (SELECT v_supplier.* AS NEW) AS subquery;
    EXCEPTION
      WHEN OTHERS THEN
        RAISE NOTICE 'Erreur lors de la synchronisation du fournisseur %: %', v_supplier.id, SQLERRM;
    END;
  END LOOP;
END $$;

-- Synchroniser tous les partenaires existants
DO $$
DECLARE
  v_partner RECORD;
BEGIN
  FOR v_partner IN
    SELECT * FROM partners
  LOOP
    BEGIN
      PERFORM sync_partner_to_crm() FROM (SELECT v_partner.* AS NEW) AS subquery;
    EXCEPTION
      WHEN OTHERS THEN
        RAISE NOTICE 'Erreur lors de la synchronisation du partenaire %: %', v_partner.id, SQLERRM;
    END;
  END LOOP;
END $$;
