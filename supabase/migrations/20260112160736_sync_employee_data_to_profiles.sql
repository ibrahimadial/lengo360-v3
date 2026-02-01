/*
  # Synchroniser les données des employés vers les profils
  
  1. Problème
    - Les utilisateurs créés ont des informations dans `employees` (téléphone, département, email)
    - Mais ces informations ne sont PAS dans la table `profiles`
    - La vue `user_profiles_with_email` lit depuis `profiles`, donc affiche NULL
  
  2. Solution
    - Mettre à jour les profils existants avec les données de leurs employés correspondants
    - Synchroniser : phone, department_id, first_name, last_name
    - Lier employee_id au profil
  
  3. Utilisateurs concernés
    - Aisha Barry
    - Abdourahmane Haouad
    - Oumou Hann DIANE
    - Assiatou Diallo
    - Elhadji Ibrahima Diallo
*/

-- Synchroniser les données des employés vers les profils correspondants (par email)
UPDATE profiles p
SET 
  first_name = COALESCE(p.first_name, e.first_name),
  last_name = COALESCE(p.last_name, e.last_name),
  phone = COALESCE(p.phone, e.phone),
  department_id = e.department_id,
  employee_id = e.id,
  company_id = COALESCE(p.company_id, e.company_id),
  email = COALESCE(p.email, e.email),
  updated_at = now()
FROM employees e
WHERE p.email = e.email
  AND e.user_id IS NULL
  AND p.employee_id IS NULL;

-- Mettre à jour user_id dans employees pour les employés qui ont maintenant un profil
UPDATE employees e
SET 
  user_id = p.id,
  updated_at = now()
FROM profiles p
WHERE e.email = p.email
  AND e.user_id IS NULL
  AND p.employee_id = e.id;