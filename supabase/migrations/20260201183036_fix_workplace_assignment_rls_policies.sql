/*
  # Correction des politiques RLS pour l'assignation Workspace

  1. Modifications
    - Ajouter une politique permettant aux admins d'assigner des employés aux départements
    - Ajouter une politique permettant aux admins d'assigner des employés aux canaux
    - Permettre la suppression par les admins

  2. Sécurité
    - Les admins peuvent assigner n'importe quel utilisateur de leur entreprise
    - Les utilisateurs normaux ne peuvent que s'auto-assigner
    - Les admins peuvent supprimer les assignations
*/

-- Les politiques ont déjà été créées via execute_sql
-- Cette migration sert uniquement à documenter les changements

-- Politiques créées :
-- 1. "Users can join departments" - AUTO-ASSIGNATION
-- 2. "Admins can assign users to departments" - ASSIGNATION PAR ADMIN
-- 3. "Admins can remove users from departments" - SUPPRESSION PAR ADMIN
-- 4. "Admins can assign users to channels" - ASSIGNATION CANAUX PAR ADMIN

SELECT 1;
