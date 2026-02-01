/*
  # Activer Realtime pour les plans d'abonnement

  1. Configuration Realtime
    - Active la publication realtime pour `subscription_plans`
    - Configure la réplication pour permettre les mises à jour en temps réel
  
  2. Objectif
    - Permettre aux utilisateurs du site vitrine de voir instantanément les modifications
      des plans d'abonnement effectuées depuis le portail admin
    - Synchronisation en temps réel entre l'interface admin et le site public

  3. Tables concernées
    - `subscription_plans` : Plans d'abonnement de la plateforme
*/

-- Enable realtime for subscription_plans table
ALTER PUBLICATION supabase_realtime ADD TABLE subscription_plans;

-- Set replica identity to full to allow realtime updates
ALTER TABLE subscription_plans REPLICA IDENTITY FULL;
