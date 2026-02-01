/*
  # Insert Sample Data for Resources Module

  1. Sample Data
    - Insert sample document templates
    - Insert sample user guides
    - Insert sample tips and advice
    - Insert sample partner law firms

  2. Purpose
    - Provide demo content for the Resources module
    - Help users understand the functionality
*/

-- Insert Sample Document Templates (Public Templates)
INSERT INTO document_templates (category, title, description, content, is_public, created_by)
VALUES
  ('contract', 'Contrat de Prestation de Services', 'Modèle standard de contrat de prestation', 
  'CONTRAT DE PRESTATION DE SERVICES

ENTRE LES SOUSSIGNÉS :

D''une part,
[Nom de votre entreprise]
[Adresse complète]
RCCM : [Numéro]
Représentée par : [Nom du représentant]

Ci-après dénommée "LE PRESTATAIRE"

Et d''autre part,
[Nom du client]
[Adresse complète]
Représenté par : [Nom]

Ci-après dénommé "LE CLIENT"

ARTICLE 1 - OBJET
Le présent contrat a pour objet de définir les conditions dans lesquelles LE PRESTATAIRE s''engage à fournir au CLIENT les services suivants : [Décrire les services]

ARTICLE 2 - DURÉE
Le présent contrat est conclu pour une durée de [durée] à compter du [date].

ARTICLE 3 - PRIX
Le montant total des prestations s''élève à [montant] [devise].

ARTICLE 4 - CONDITIONS DE PAIEMENT
[Détailler les conditions de paiement]

ARTICLE 5 - OBLIGATIONS DES PARTIES
5.1 - Obligations du PRESTATAIRE : [Détailler]
5.2 - Obligations du CLIENT : [Détailler]

Fait à [Ville], le [Date]
En deux exemplaires originaux

LE PRESTATAIRE                    LE CLIENT
[Signature]                       [Signature]', 
  true, (SELECT id FROM auth.users LIMIT 1)),

  ('letter', 'Lettre de Demande de Partenariat', 'Modèle de lettre pour proposer un partenariat', 
  '[Nom de votre entreprise]
[Adresse]
[Ville, Code postal]
[Téléphone]
[Email]

[Ville], le [Date]

À l''attention de [Nom du destinataire]
[Fonction]
[Nom de l''entreprise]
[Adresse]
[Ville, Code postal]

Objet : Proposition de Partenariat

Madame, Monsieur,

Notre entreprise, [Nom], spécialisée dans [domaine d''activité], souhaite vous proposer un partenariat stratégique.

[Paragraphe 1 : Présentation de votre entreprise]

[Paragraphe 2 : Proposition de partenariat]

[Paragraphe 3 : Avantages mutuels]

Nous serions ravis de vous rencontrer pour discuter plus en détail de cette opportunité de collaboration.

Dans l''attente de votre retour, je vous prie d''agréer, Madame, Monsieur, l''expression de mes salutations distinguées.

[Nom et signature]
[Fonction]', 
  true, (SELECT id FROM auth.users LIMIT 1)),

  ('hr', 'Contrat de Travail CDD', 'Modèle de contrat à durée déterminée', 
  'CONTRAT DE TRAVAIL À DURÉE DÉTERMINÉE

ENTRE LES SOUSSIGNÉS :

L''employeur :
Raison sociale : [Nom de l''entreprise]
Forme juridique : [Type]
Capital social : [Montant]
RCCM : [Numéro]
Adresse : [Adresse complète]
Représenté par : [Nom], en sa qualité de [Fonction]

Et le salarié :
Nom et prénom : [Nom complet]
Date et lieu de naissance : [Date et lieu]
Nationalité : [Nationalité]
Adresse : [Adresse complète]

ARTICLE 1 - ENGAGEMENT
L''employeur engage le salarié en qualité de [Poste] à compter du [Date de début].

ARTICLE 2 - DURÉE
Le présent contrat est conclu pour une durée déterminée de [durée] mois, du [date début] au [date fin].

ARTICLE 3 - PÉRIODE D''ESSAI
Une période d''essai de [durée] est prévue.

ARTICLE 4 - RÉMUNÉRATION
Le salaire mensuel brut est fixé à [montant] [devise].

ARTICLE 5 - HORAIRES DE TRAVAIL
[Détailler les horaires]

Fait à [Ville], le [Date]
En deux exemplaires originaux

L''EMPLOYEUR                      LE SALARIÉ
[Signature]                       [Signature]', 
  true, (SELECT id FROM auth.users LIMIT 1));

-- Insert Sample User Guides
INSERT INTO user_guides (title, category, content, order_index, is_published)
VALUES
  ('Premiers pas avec Lengo360', 'getting-started', 
  'Bienvenue sur Lengo360 !

Ce guide vous accompagne dans vos premiers pas sur la plateforme.

1. TABLEAU DE BORD
Votre tableau de bord est le point central de Lengo360. Vous y retrouvez :
- Les statistiques clés de votre activité
- Les actions rapides
- Les notifications importantes

2. NAVIGATION
Le menu latéral vous permet d''accéder à tous les modules :
- Vente : Gestion des clients, devis, commandes
- Finance : Facturation, paiements, comptabilité
- Produits : Catalogue de produits et services
- Et bien plus encore...

3. CRÉER VOTRE PREMIER CLIENT
1. Cliquez sur "Vente" dans le menu
2. Sélectionnez "Tiers" puis "Client"
3. Cliquez sur "Nouveau Client"
4. Remplissez les informations requises
5. Enregistrez

4. CRÉER VOTRE PREMIER DEVIS
1. Allez dans "Vente" > "Devis" > "Mes Devis"
2. Cliquez sur "Nouveau Devis"
3. Sélectionnez un client
4. Ajoutez des produits/services
5. Générez le PDF

5. BESOIN D''AIDE ?
Consultez les autres guides disponibles dans cette section.', 
  1, true),

  ('Gestion des clients', 'clients', 
  'GUIDE COMPLET DE GESTION DES CLIENTS

1. CRÉER UN CLIENT
Pour ajouter un nouveau client :
- Accédez à Vente > Tiers > Client
- Cliquez sur "Nouveau Client"
- Renseignez les informations obligatoires (*)
- Complétez les informations complémentaires
- Enregistrez

2. INFORMATIONS IMPORTANTES
- Nom de l''entreprise : Raison sociale complète
- RCCM : Numéro d''immatriculation
- NIF : Numéro d''identification fiscale
- Personne de contact : Nom de votre interlocuteur

3. SUIVI DES CLIENTS
Consultez la liste de vos clients pour :
- Voir l''historique des transactions
- Consulter les devis et factures
- Vérifier le statut du compte
- Accéder aux coordonnées

4. FILTRAGE ET RECHERCHE
Utilisez les filtres pour trouver rapidement :
- Par statut (actif, inactif)
- Par type (client, prospect)
- Par recherche textuelle

5. BONNES PRATIQUES
- Gardez les informations à jour
- Ajoutez des notes pour le suivi
- Vérifiez régulièrement les coordonnées', 
  2, true),

  ('Créer et gérer vos devis', 'quotes', 
  'GUIDE DES DEVIS

1. CRÉER UN DEVIS
- Allez dans Vente > Devis > Mes Devis
- Cliquez sur "Nouveau Devis"
- La référence est générée automatiquement
- Sélectionnez le client
- Ajoutez les lignes de produits/services

2. AJOUTER DES ARTICLES
Pour chaque ligne :
- Choisissez un produit ou saisissez manuellement
- Indiquez la quantité
- Le prix unitaire (modifiable)
- La TVA applicable
- Une description si nécessaire

3. CONDITIONS ET VALIDITÉ
- Définissez la durée de validité du devis
- Ajoutez les conditions générales
- Précisez les modalités de paiement
- Indiquez les délais de livraison

4. GÉNÉRATION DU PDF
Le devis peut être :
- Prévisualisé avant envoi
- Téléchargé en PDF
- Envoyé directement au client

5. SUIVI DES DEVIS
Consultez le statut :
- Brouillon : En cours de création
- Envoyé : Transmis au client
- Accepté : Signé par le client
- Refusé : Rejeté
- Facturé : Converti en facture', 
  3, true);

-- Insert Sample Tips & Advice
INSERT INTO tips_advice (title, content, category, tags, is_published)
VALUES
  ('Optimisez votre trésorerie', 
  'La gestion de trésorerie est cruciale pour la santé financière de votre entreprise.

CONSEILS PRATIQUES :

1. Suivez vos encaissements
   - Relancez les factures impayées rapidement
   - Mettez en place des échéanciers de paiement
   - Proposez plusieurs moyens de paiement

2. Maîtrisez vos décaissements
   - Négociez des délais de paiement avec vos fournisseurs
   - Planifiez vos dépenses importantes
   - Évitez les achats impulsifs

3. Anticipez
   - Établissez un budget prévisionnel
   - Prévoyez une réserve de sécurité
   - Suivez vos indicateurs clés quotidiennement

4. Utilisez Lengo360
   - Consultez le tableau de bord financier
   - Analysez les statistiques de paiement
   - Suivez vos créances et dettes

Une bonne gestion de trésorerie vous permettra de saisir les opportunités et d''éviter les difficultés financières.', 
  'finance', ARRAY['trésorerie', 'finance', 'gestion', 'paiement'], true),

  ('Fidélisez vos clients', 
  'La fidélisation coûte 5 à 7 fois moins cher que l''acquisition de nouveaux clients.

STRATÉGIES DE FIDÉLISATION :

1. Service client excellent
   - Répondez rapidement aux demandes
   - Soyez proactif dans la résolution des problèmes
   - Dépassez les attentes

2. Communication régulière
   - Envoyez des newsletters informatives
   - Partagez des conseils utiles
   - Informez des nouveautés

3. Programme de fidélité
   - Offrez des remises aux clients réguliers
   - Créez des offres personnalisées
   - Récompensez la fidélité

4. Demandez des retours
   - Sollicitez des avis après chaque prestation
   - Prenez en compte les suggestions
   - Montrez que vous vous améliorez

5. Restez en contact
   - Utilisez le CRM de Lengo360
   - Notez les dates importantes
   - Envoyez des messages personnalisés

Un client satisfait devient votre meilleur ambassadeur !', 
  'sales', ARRAY['fidélisation', 'client', 'vente', 'relation'], true),

  ('Optimisez votre productivité', 
  'Travaillez plus intelligemment, pas plus dur.

ASTUCES PRODUCTIVITÉ :

1. Priorisez vos tâches
   - Utilisez la matrice d''Eisenhower (urgent/important)
   - Concentrez-vous sur les tâches à haute valeur ajoutée
   - Déléguez ce qui peut l''être

2. Utilisez les bons outils
   - Centralisez vos données dans Lengo360
   - Automatisez les tâches répétitives
   - Utilisez les modèles de documents

3. Planifiez votre journée
   - Bloquez du temps pour les tâches importantes
   - Limitez les réunions
   - Prévoyez des pauses

4. Éliminez les distractions
   - Désactivez les notifications non essentielles
   - Créez des plages de concentration
   - Organisez votre espace de travail

5. Suivez vos progrès
   - Utilisez le module Projets de Lengo360
   - Célébrez vos accomplissements
   - Ajustez votre méthode régulièrement

La productivité est une compétence qui se développe avec la pratique !', 
  'productivity', ARRAY['productivité', 'organisation', 'gestion du temps', 'efficacité'], true),

  ('Sécurisez vos contrats', 
  'Un contrat bien rédigé protège votre entreprise et évite les litiges.

POINTS ESSENTIELS :

1. Clauses obligatoires
   - Identification précise des parties
   - Objet du contrat détaillé
   - Durée et conditions de renouvellement
   - Prix et modalités de paiement
   - Obligations de chaque partie

2. Clauses recommandées
   - Confidentialité
   - Propriété intellectuelle
   - Résiliation anticipée
   - Pénalités de retard
   - Clause compromissoire (arbitrage)

3. Vérifications importantes
   - Capacité juridique des signataires
   - Conformité à la réglementation
   - Cohérence avec les devis/commandes
   - Conditions générales annexées

4. Utilisez les ressources Lengo360
   - Modèles de contrats disponibles
   - Accès aux cabinets partenaires
   - Gestion centralisée des documents

5. En cas de doute
   - Consultez un avocat spécialisé
   - N''hésitez pas à négocier
   - Gardez toutes les versions

Mieux vaut prévenir que guérir !', 
  'legal', ARRAY['contrat', 'juridique', 'sécurité', 'prévention'], true);

-- Insert Sample Partner Law Firms
INSERT INTO partner_law_firms (name, specialties, address, city, country, phone, email, website, description, is_verified, rating)
VALUES
  ('Cabinet CAMARA & Associés', 
  ARRAY['Droit des affaires', 'Droit commercial', 'Droit des contrats'], 
  'Immeuble Kaloum Business Center, Avenue de la République', 
  'Conakry', 
  'Guinée', 
  '+224 622 00 00 00', 
  'contact@camara-avocats.gn', 
  'https://www.camara-avocats.gn', 
  'Cabinet d''avocats de référence en Guinée, spécialisé dans le conseil juridique aux entreprises. Notre équipe accompagne les sociétés locales et internationales dans leurs opérations commerciales et leurs transactions.', 
  true, 4.5),

  ('SYLLA Law Firm', 
  ARRAY['Droit fiscal', 'Contentieux', 'Droit pénal des affaires'], 
  'Quartier Camayenne, Rue KA-028', 
  'Conakry', 
  'Guinée', 
  '+224 628 00 00 00', 
  'info@syllalaw.gn', 
  'https://www.syllalaw.gn', 
  'Cabinet d''avocats spécialisé en droit fiscal et contentieux des affaires. Nous offrons une expertise reconnue en matière de fiscalité des entreprises et de résolution des litiges commerciaux.', 
  true, 4.8),

  ('BAH & Partners', 
  ARRAY['Droit du travail', 'Droit immobilier', 'Propriété intellectuelle'], 
  'Immeuble Alpha Yaya, Boulevard du Commerce', 
  'Conakry', 
  'Guinée', 
  '+224 664 00 00 00', 
  'contact@bahpartners.gn', 
  'https://www.bahpartners.gn', 
  'Cabinet pluridisciplinaire offrant des services juridiques complets. Nous accompagnons les entreprises dans la gestion de leurs ressources humaines, leurs projets immobiliers et la protection de leur propriété intellectuelle.', 
  true, 4.3),

  ('DIALLO Legal Advisors', 
  ARRAY['Droit des affaires', 'Compliance', 'Droit des contrats'], 
  'Cité des Affaires, Kipé', 
  'Conakry', 
  'Guinée', 
  '+224 620 00 00 00', 
  'advisors@dialloegal.gn', 
  'https://www.dialloegal.gn', 
  'Cabinet moderne spécialisé en conformité réglementaire et conseil juridique stratégique. Nous aidons les entreprises à naviguer dans l''environnement réglementaire complexe et à sécuriser leurs opérations.', 
  true, 4.6);