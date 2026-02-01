/*
  # Activer le temps réel pour les documents administratifs

  1. Changements
    - Activer la réplication en temps réel pour document_templates
    - Activer la réplication pour document_purchases
    - Activer la réplication pour document_access
  
  2. But
    - Synchroniser les changements en temps réel entre le portail et les abonnés
*/

-- Activer la réplication en temps réel pour document_templates
ALTER PUBLICATION supabase_realtime ADD TABLE document_templates;

-- Activer la réplication pour les tables liées
ALTER PUBLICATION supabase_realtime ADD TABLE document_purchases;
ALTER PUBLICATION supabase_realtime ADD TABLE document_access;