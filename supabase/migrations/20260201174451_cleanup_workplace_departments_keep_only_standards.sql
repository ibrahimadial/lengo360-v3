/*
  # Nettoyer workplace_departments pour garder uniquement les 14 départements standards
  
  1. Objectif
    - Supprimer les départements du workspace qui ne font pas partie des 14 standards
    - Garder uniquement les départements qui existent dans la table departments
    
  2. Les 14 départements standards
    - Direction Générale
    - Ressources Humaines
    - Comptabilité et Finance
    - Commercial et Ventes
    - Marketing et Communication
    - Production et Opérations
    - Achats et Approvisionnement
    - Logistique et Distribution
    - Informatique et Systèmes
    - Service Client
    - Recherche et Développement
    - Qualité et Normes
    - Administration Générale
    - Juridique et Conformité
*/

-- Supprimer les départements du workspace qui n'existent pas dans departments
DELETE FROM workplace_departments wd
WHERE NOT EXISTS (
  SELECT 1 FROM departments d
  WHERE d.company_id = wd.company_id
  AND d.name = wd.name
);

-- Vérifier et mettre à jour l'état active pour tous les départements restants
UPDATE workplace_departments wd
SET 
  active = d.active,
  description = d.description,
  updated_at = now()
FROM departments d
WHERE d.company_id = wd.company_id
AND d.name = wd.name;
