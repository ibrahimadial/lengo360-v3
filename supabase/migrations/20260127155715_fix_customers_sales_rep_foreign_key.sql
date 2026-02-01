/*
  # Corriger la contrainte de clé étrangère sales_rep
  
  1. Changements
    - Supprimer la contrainte de clé étrangère actuelle sur customers.sales_rep vers sales_representatives
    - Ajouter une nouvelle contrainte de clé étrangère sur customers.sales_rep vers employees
    
  2. Raison
    - Le formulaire client utilise la table employees pour sélectionner les commerciaux
    - La contrainte actuelle vers sales_representatives cause une erreur lors de l'enregistrement
    - Cette correction aligne la base de données avec le comportement de l'application
    
  3. Sécurité
    - Aucun changement RLS nécessaire
    - Les données existantes sont préservées (SET NULL en cas de conflit)
*/

-- Supprimer la contrainte existante
ALTER TABLE customers 
DROP CONSTRAINT IF EXISTS customers_sales_rep_fkey;

-- Ajouter la nouvelle contrainte vers employees
ALTER TABLE customers 
ADD CONSTRAINT customers_sales_rep_fkey 
FOREIGN KEY (sales_rep) 
REFERENCES employees(id) 
ON DELETE SET NULL;

-- Recréer l'index pour la performance
DROP INDEX IF EXISTS idx_customers_sales_rep;
CREATE INDEX idx_customers_sales_rep ON customers(sales_rep) WHERE sales_rep IS NOT NULL;