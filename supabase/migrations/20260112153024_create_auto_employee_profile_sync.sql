/*
  # Synchronisation automatique des profils employés

  1. Fonction
    - `auto_create_employee_profile()` - Crée automatiquement un profil lorsqu'un compte utilisateur est créé pour un employé existant
  
  2. Trigger
    - Déclenché après l'insertion d'un nouveau compte utilisateur
    - Recherche un employé correspondant par email
    - Crée le profil avec les bonnes informations (company_id, employee_id, rôle)
  
  3. Sécurité
    - Mapping automatique des postes vers les rôles autorisés
    - Activation automatique du profil si l'employé est actif
*/

-- Créer la fonction de synchronisation automatique
CREATE OR REPLACE FUNCTION auto_create_employee_profile()
RETURNS TRIGGER
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
DECLARE
  employee_record RECORD;
  profile_role TEXT;
BEGIN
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
$$;

-- Supprimer le trigger s'il existe déjà
DROP TRIGGER IF EXISTS auto_create_employee_profile_trigger ON auth.users;

-- Créer le trigger sur auth.users
CREATE TRIGGER auto_create_employee_profile_trigger
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION auto_create_employee_profile();
