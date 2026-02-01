/*
  # Création de comptes de test pour Guinée et Maroc

  1. Comptes créés
    - Test Guinée: test.gn@lengo360.com / Password123!
    - Test Maroc: test.ma@lengo360.com / Password123!
  
  2. Entreprises créées
    - Entreprise Test Guinée (GN)
    - Entreprise Test Maroc (MA)
  
  3. Configuration
    - Abonnements gratuits (essai 14 jours)
    - Tous les modules activés
    - Profils administrateurs
*/

-- ============================================
-- 1. CRÉATION UTILISATEUR GUINÉE
-- ============================================
DO $$
DECLARE
  v_company_id_gn uuid;
  v_user_id_gn uuid;
  v_identity_id_gn uuid;
BEGIN
  -- Vérifier si l'entreprise existe déjà
  SELECT id INTO v_company_id_gn FROM companies WHERE email = 'test.gn@lengo360.com';
  
  IF v_company_id_gn IS NULL THEN
    -- Créer l'entreprise Guinée
    INSERT INTO companies (
      name,
      email,
      phone,
      country,
      currency,
      business_type,
      business_sector,
      address,
      city,
      manager_name,
      manager_title,
      description
    ) VALUES (
      'Entreprise Test Guinée',
      'test.gn@lengo360.com',
      '+224 628 00 11 22',
      'Guinea',
      'GNF',
      'company',
      'Services',
      'Quartier Kaloum',
      'Conakry',
      'Admin Test GN',
      'Directeur Général',
      'Entreprise de test pour la Guinée'
    ) RETURNING id INTO v_company_id_gn;

    -- Créer l'utilisateur auth
    v_user_id_gn := gen_random_uuid();
    v_identity_id_gn := gen_random_uuid();
    
    INSERT INTO auth.users (
      id,
      instance_id,
      email,
      encrypted_password,
      email_confirmed_at,
      created_at,
      updated_at,
      raw_app_meta_data,
      raw_user_meta_data,
      aud,
      role
    ) VALUES (
      v_user_id_gn,
      '00000000-0000-0000-0000-000000000000',
      'test.gn@lengo360.com',
      crypt('Password123!', gen_salt('bf')),
      now(),
      now(),
      now(),
      '{"provider":"email","providers":["email"]}',
      jsonb_build_object('company_id', v_company_id_gn, 'phone', '+224 628 00 11 22'),
      'authenticated',
      'authenticated'
    );

    -- Créer l'identité
    INSERT INTO auth.identities (
      id,
      provider_id,
      user_id,
      identity_data,
      provider,
      last_sign_in_at,
      created_at,
      updated_at
    ) VALUES (
      v_identity_id_gn,
      v_user_id_gn::text,
      v_user_id_gn,
      jsonb_build_object('sub', v_user_id_gn::text, 'email', 'test.gn@lengo360.com'),
      'email',
      now(),
      now(),
      now()
    );
    
    -- Créer le profil
    INSERT INTO profiles (
      id,
      first_name,
      last_name,
      email,
      phone,
      company_id,
      role,
      position
    ) VALUES (
      v_user_id_gn,
      'Admin Test',
      'GN',
      'test.gn@lengo360.com',
      '+224 628 00 11 22',
      v_company_id_gn,
      'admin',
      'Directeur Général'
    );

    -- Créer l'abonnement d'essai (14 jours)
    INSERT INTO subscriptions (
      company_id,
      plan_id,
      status,
      start_date,
      end_date,
      trial_end_date,
      auto_renew,
      price
    ) SELECT
      v_company_id_gn,
      id,
      'trial',
      CURRENT_TIMESTAMP,
      CURRENT_TIMESTAMP + INTERVAL '14 days',
      CURRENT_TIMESTAMP + INTERVAL '14 days',
      false,
      0
    FROM subscription_plans
    WHERE name = 'Gratuit'
    LIMIT 1;

    -- Activer tous les modules
    INSERT INTO company_modules (company_id, module_name, is_enabled)
    VALUES
      (v_company_id_gn, 'invoicing', true),
      (v_company_id_gn, 'quotes', true),
      (v_company_id_gn, 'orders', true),
      (v_company_id_gn, 'inventory', true),
      (v_company_id_gn, 'accounting', true),
      (v_company_id_gn, 'hr', true),
      (v_company_id_gn, 'crm', true),
      (v_company_id_gn, 'projects', true),
      (v_company_id_gn, 'pos', true);

    RAISE NOTICE 'Compte Guinée créé - Email: test.gn@lengo360.com | Password: Password123!';
  END IF;
END $$;

-- ============================================
-- 2. CRÉATION UTILISATEUR MAROC
-- ============================================
DO $$
DECLARE
  v_company_id_ma uuid;
  v_user_id_ma uuid;
  v_identity_id_ma uuid;
BEGIN
  -- Vérifier si l'entreprise existe déjà
  SELECT id INTO v_company_id_ma FROM companies WHERE email = 'test.ma@lengo360.com';
  
  IF v_company_id_ma IS NULL THEN
    -- Créer l'entreprise Maroc
    INSERT INTO companies (
      name,
      email,
      phone,
      country,
      currency,
      business_type,
      business_sector,
      address,
      city,
      manager_name,
      manager_title,
      description
    ) VALUES (
      'Entreprise Test Maroc',
      'test.ma@lengo360.com',
      '+212 6 00 11 22 33',
      'Morocco',
      'MAD',
      'company',
      'Commerce',
      'Quartier Hassan',
      'Rabat',
      'Admin Test MA',
      'Directeur Général',
      'Entreprise de test pour le Maroc'
    ) RETURNING id INTO v_company_id_ma;

    -- Créer l'utilisateur auth
    v_user_id_ma := gen_random_uuid();
    v_identity_id_ma := gen_random_uuid();
    
    INSERT INTO auth.users (
      id,
      instance_id,
      email,
      encrypted_password,
      email_confirmed_at,
      created_at,
      updated_at,
      raw_app_meta_data,
      raw_user_meta_data,
      aud,
      role
    ) VALUES (
      v_user_id_ma,
      '00000000-0000-0000-0000-000000000000',
      'test.ma@lengo360.com',
      crypt('Password123!', gen_salt('bf')),
      now(),
      now(),
      now(),
      '{"provider":"email","providers":["email"]}',
      jsonb_build_object('company_id', v_company_id_ma, 'phone', '+212 6 00 11 22 33'),
      'authenticated',
      'authenticated'
    );

    -- Créer l'identité
    INSERT INTO auth.identities (
      id,
      provider_id,
      user_id,
      identity_data,
      provider,
      last_sign_in_at,
      created_at,
      updated_at
    ) VALUES (
      v_identity_id_ma,
      v_user_id_ma::text,
      v_user_id_ma,
      jsonb_build_object('sub', v_user_id_ma::text, 'email', 'test.ma@lengo360.com'),
      'email',
      now(),
      now(),
      now()
    );
    
    -- Créer le profil
    INSERT INTO profiles (
      id,
      first_name,
      last_name,
      email,
      phone,
      company_id,
      role,
      position
    ) VALUES (
      v_user_id_ma,
      'Admin Test',
      'MA',
      'test.ma@lengo360.com',
      '+212 6 00 11 22 33',
      v_company_id_ma,
      'admin',
      'Directeur Général'
    );

    -- Créer l'abonnement d'essai (14 jours)
    INSERT INTO subscriptions (
      company_id,
      plan_id,
      status,
      start_date,
      end_date,
      trial_end_date,
      auto_renew,
      price
    ) SELECT
      v_company_id_ma,
      id,
      'trial',
      CURRENT_TIMESTAMP,
      CURRENT_TIMESTAMP + INTERVAL '14 days',
      CURRENT_TIMESTAMP + INTERVAL '14 days',
      false,
      0
    FROM subscription_plans
    WHERE name = 'Gratuit'
    LIMIT 1;

    -- Activer tous les modules
    INSERT INTO company_modules (company_id, module_name, is_enabled)
    VALUES
      (v_company_id_ma, 'invoicing', true),
      (v_company_id_ma, 'quotes', true),
      (v_company_id_ma, 'orders', true),
      (v_company_id_ma, 'inventory', true),
      (v_company_id_ma, 'accounting', true),
      (v_company_id_ma, 'hr', true),
      (v_company_id_ma, 'crm', true),
      (v_company_id_ma, 'projects', true),
      (v_company_id_ma, 'pos', true);

    RAISE NOTICE 'Compte Maroc créé - Email: test.ma@lengo360.com | Password: Password123!';
  END IF;
END $$;
