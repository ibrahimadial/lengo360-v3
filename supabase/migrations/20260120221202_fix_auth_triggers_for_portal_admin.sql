/*
  # Corriger les triggers d'authentification pour les admins portail
  
  1. Problème
    - Le trigger auto_create_employee_profile cause une erreur lors de la connexion des admins
    - Les admins du portail n'ont pas d'employé correspondant
    
  2. Solution
    - Modifier le trigger pour ignorer les admins du portail
    - Vérifier que l'email n'est pas dans platform_admin_credentials avant de traiter
*/

-- Recréer la fonction avec une vérification pour les admins portail
CREATE OR REPLACE FUNCTION auto_create_employee_profile()
RETURNS TRIGGER AS $$
DECLARE
  employee_record RECORD;
  profile_role TEXT;
  is_portal_admin BOOLEAN;
BEGIN
  -- Vérifier si c'est un admin du portail
  SELECT EXISTS(
    SELECT 1 FROM platform_admin_credentials 
    WHERE email = NEW.email
  ) INTO is_portal_admin;
  
  -- Si c'est un admin portail, ne rien faire
  IF is_portal_admin THEN
    RETURN NEW;
  END IF;

  -- Chercher un employé avec cet email
  SELECT * INTO employee_record
  FROM employees
  WHERE email = NEW.email
  LIMIT 1;

  -- Si un employé existe, créer son profil
  IF FOUND THEN
    -- Mapper le poste vers un rôle autorisé
    profile_role := CASE 
      WHEN employee_record.position IN ('dg') THEN 'dg'
      WHEN employee_record.position IN ('rh') THEN 'rh'
      WHEN employee_record.position IN ('manager') THEN 'manager'
      WHEN employee_record.position IN ('chef_equipe') THEN 'chef_equipe'
      WHEN employee_record.position IN ('comptable') THEN 'comptable'
      WHEN employee_record.position IN ('commercial') THEN 'commercial'
      WHEN employee_record.position IN ('technicien') THEN 'technicien'
      WHEN employee_record.position IN ('assistant') THEN 'assistant'
      WHEN employee_record.position IN ('stagiaire') THEN 'stagiaire'
      ELSE 'user'
    END;

    -- Insérer le profil
    INSERT INTO profiles (
      id,
      email,
      first_name,
      last_name,
      company_id,
      employee_id,
      role,
      is_active,
      phone
    ) VALUES (
      NEW.id,
      employee_record.email,
      employee_record.first_name,
      employee_record.last_name,
      employee_record.company_id,
      employee_record.id,
      profile_role,
      CASE WHEN employee_record.status = 'active' THEN true ELSE false END,
      employee_record.phone
    )
    ON CONFLICT (id) DO UPDATE
    SET
      employee_id = employee_record.id,
      company_id = employee_record.company_id,
      first_name = employee_record.first_name,
      last_name = employee_record.last_name,
      role = profile_role,
      is_active = CASE WHEN employee_record.status = 'active' THEN true ELSE false END,
      phone = COALESCE(profiles.phone, employee_record.phone),
      updated_at = now();
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;
