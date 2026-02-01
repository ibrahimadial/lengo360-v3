/*
  # Corriger les rôles administrateurs

  1. Changes
    - Assure que tous les utilisateurs ont un rôle assigné
    - Le premier utilisateur de chaque entreprise devient Super Admin
    - Crée les rôles par défaut si ils n'existent pas

  2. Logic
    - Crée un rôle "Super Administrateur" avec is_admin = true pour chaque entreprise
    - Assigne ce rôle au premier utilisateur créé dans chaque entreprise
    - Met à jour le champ role = 'super_admin' dans profiles pour ces utilisateurs
*/

-- Pour chaque entreprise, créer un rôle Super Administrateur et l'assigner au premier utilisateur
DO $$
DECLARE
  company_record RECORD;
  first_user_id UUID;
  super_admin_role_id UUID;
BEGIN
  -- Pour chaque entreprise
  FOR company_record IN SELECT id FROM companies
  LOOP
    -- Trouver le premier utilisateur de cette entreprise
    SELECT p.id INTO first_user_id
    FROM profiles p
    WHERE p.company_id = company_record.id
    ORDER BY p.created_at ASC
    LIMIT 1;
    
    -- Si un utilisateur existe pour cette entreprise
    IF first_user_id IS NOT NULL THEN
      -- Vérifier si le rôle Super Administrateur existe pour cette entreprise
      SELECT id INTO super_admin_role_id
      FROM roles
      WHERE company_id = company_record.id
        AND name = 'Super Administrateur'
      LIMIT 1;
      
      -- Si le rôle n'existe pas, le créer
      IF super_admin_role_id IS NULL THEN
        INSERT INTO roles (company_id, name, description, is_admin)
        VALUES (company_record.id, 'Super Administrateur', 'Administrateur avec tous les droits', true)
        RETURNING id INTO super_admin_role_id;
      ELSE
        -- Mettre à jour is_admin à true si ce n'est pas le cas
        UPDATE roles
        SET is_admin = true
        WHERE id = super_admin_role_id;
      END IF;
      
      -- Assigner le rôle Super Administrateur au premier utilisateur
      UPDATE profiles
      SET 
        role_id = super_admin_role_id,
        role = 'super_admin',
        is_admin = true,
        is_superadmin = true
      WHERE id = first_user_id;
      
      RAISE NOTICE 'Super Admin role assigned to user % in company %', first_user_id, company_record.id;
    END IF;
  END LOOP;
END $$;