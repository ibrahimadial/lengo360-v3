/*
  # Ajouter les colonnes manquantes à la table employees

  1. Modifications
    - Ajouter `gender` - Genre de l'employé (male/female/other)
    - Ajouter `postal_code` - Code postal
    - Ajouter `national_id` - Numéro d'identification nationale
    - Ajouter `social_security_number` - Numéro de sécurité sociale
    - Ajouter `notes` - Notes additionnelles
  
  2. Sécurité
    - Les colonnes utilisent les politiques RLS existantes de la table employees
*/

-- Ajouter la colonne gender avec valeurs par défaut
ALTER TABLE employees 
ADD COLUMN IF NOT EXISTS gender TEXT CHECK (gender IN ('male', 'female', 'other')) DEFAULT 'male';

-- Ajouter la colonne postal_code
ALTER TABLE employees 
ADD COLUMN IF NOT EXISTS postal_code TEXT;

-- Ajouter la colonne national_id
ALTER TABLE employees 
ADD COLUMN IF NOT EXISTS national_id TEXT;

-- Ajouter la colonne social_security_number
ALTER TABLE employees 
ADD COLUMN IF NOT EXISTS social_security_number TEXT;

-- Ajouter la colonne notes
ALTER TABLE employees 
ADD COLUMN IF NOT EXISTS notes TEXT;

-- Créer un index sur national_id pour les recherches rapides
CREATE INDEX IF NOT EXISTS idx_employees_national_id ON employees(national_id) WHERE national_id IS NOT NULL;

-- Créer un index sur social_security_number
CREATE INDEX IF NOT EXISTS idx_employees_ssn ON employees(social_security_number) WHERE social_security_number IS NOT NULL;
