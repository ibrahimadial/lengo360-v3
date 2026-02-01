/*
  # Add Missing Foreign Keys for Employees and Workplace Posts

  1. Changes
    - Add foreign key from employees.user_id to profiles.id
    - Add foreign key from workplace_posts.author_id to profiles.id
    - Update employees.department_id to point to workplace_departments instead of departments

  2. Security
    - Maintain referential integrity across tables
*/

-- Drop existing foreign key that points to wrong table
DO $$ 
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name = 'employees_department_id_fkey'
  ) THEN
    ALTER TABLE employees DROP CONSTRAINT employees_department_id_fkey;
  END IF;
END $$;

-- Add foreign key from employees.user_id to profiles.id if it doesn't exist
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name = 'employees_user_id_fkey'
  ) THEN
    ALTER TABLE employees 
    ADD CONSTRAINT employees_user_id_fkey 
    FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE SET NULL;
  END IF;
END $$;

-- Add foreign key from employees.department_id to workplace_departments.id
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name = 'employees_department_id_workplace_fkey'
  ) THEN
    ALTER TABLE employees 
    ADD CONSTRAINT employees_department_id_workplace_fkey 
    FOREIGN KEY (department_id) REFERENCES workplace_departments(id) ON DELETE SET NULL;
  END IF;
END $$;

-- Add foreign key from workplace_posts.author_id to profiles.id if it doesn't exist
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name = 'workplace_posts_author_id_fkey'
  ) THEN
    ALTER TABLE workplace_posts 
    ADD CONSTRAINT workplace_posts_author_id_fkey 
    FOREIGN KEY (author_id) REFERENCES profiles(id) ON DELETE CASCADE;
  END IF;
END $$;