/*
  # Module de Gestion des Partenariats

  Ce module permet de gérer les partenariats stratégiques entre entreprises.

  ## Nouvelles Tables

  ### 1. `partners` - Partenaires
  Table principale pour stocker les informations des partenaires commerciaux.
  
  Colonnes:
  - `id` (uuid, PK) - Identifiant unique
  - `company_id` (uuid, FK) - Référence à l'entreprise propriétaire
  - `partner_type` (text) - Type de partenariat:
    - strategic: Partenaire stratégique
    - commercial: Partenaire commercial
    - technical: Partenaire technique
    - financial: Partenaire financier
    - distribution: Partenaire de distribution
  - `company_name` (text) - Nom de l'entreprise partenaire
  - `contact_person` (text) - Personne de contact principale
  - `email` (text) - Email de contact
  - `phone` (text) - Téléphone
  - `website` (text) - Site web
  - `address` (text) - Adresse
  - `city` (text) - Ville
  - `country` (text) - Pays
  - `industry` (text) - Secteur d'activité
  - `status` (text) - Statut:
    - prospecting: Prospection
    - negotiation: Négociation
    - active: Actif
    - suspended: Suspendu
    - terminated: Terminé
  - `partnership_start_date` (date) - Date de début du partenariat
  - `partnership_end_date` (date) - Date de fin prévue/réelle
  - `description` (text) - Description du partenariat
  - `notes` (text) - Notes internes
  - `created_at` (timestamptz) - Date de création
  - `updated_at` (timestamptz) - Date de mise à jour
  - `created_by` (uuid, FK) - Créé par (utilisateur)

  ### 2. `partnership_contracts` - Contrats de Partenariat
  Contrats formels avec les partenaires.
  
  Colonnes:
  - `id` (uuid, PK) - Identifiant unique
  - `company_id` (uuid, FK) - Référence à l'entreprise
  - `partner_id` (uuid, FK) - Référence au partenaire
  - `reference` (text) - Référence du contrat
  - `title` (text) - Titre du contrat
  - `contract_type` (text) - Type de contrat
  - `start_date` (date) - Date de début
  - `end_date` (date) - Date de fin
  - `value` (numeric) - Valeur du contrat
  - `currency` (text) - Devise (défaut: GNF)
  - `terms` (text) - Termes et conditions
  - `status` (text) - Statut:
    - draft: Brouillon
    - under_review: En révision
    - signed: Signé
    - active: Actif
    - expired: Expiré
    - terminated: Résilié
  - `signed_date` (date) - Date de signature
  - `document_url` (text) - URL du document
  - `notes` (text) - Notes
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)
  - `created_by` (uuid, FK)

  ### 3. `partnership_opportunities` - Opportunités de Partenariat
  Opportunités d'affaires avec les partenaires.
  
  Colonnes:
  - `id` (uuid, PK)
  - `company_id` (uuid, FK)
  - `partner_id` (uuid, FK) - Référence au partenaire (nullable)
  - `reference` (text) - Référence de l'opportunité
  - `title` (text) - Titre
  - `description` (text) - Description
  - `opportunity_type` (text) - Type:
    - joint_venture: Coentreprise
    - distribution: Distribution
    - technology_transfer: Transfert de technologie
    - investment: Investissement
    - collaboration: Collaboration
  - `estimated_value` (numeric) - Valeur estimée
  - `currency` (text) - Devise
  - `probability` (integer) - Probabilité de succès (0-100)
  - `status` (text) - Statut:
    - identified: Identifiée
    - evaluation: En évaluation
    - proposal: Proposition envoyée
    - negotiation: Négociation
    - approved: Approuvée
    - rejected: Rejetée
    - implemented: Mise en œuvre
  - `expected_close_date` (date) - Date de clôture prévue
  - `responsible_person` (uuid, FK) - Responsable
  - `notes` (text)
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)
  - `created_by` (uuid, FK)

  ### 4. `partnership_activities` - Activités de Partenariat
  Journal des interactions et activités avec les partenaires.
  
  Colonnes:
  - `id` (uuid, PK)
  - `company_id` (uuid, FK)
  - `partner_id` (uuid, FK)
  - `activity_type` (text) - Type:
    - meeting: Réunion
    - call: Appel
    - email: Email
    - event: Événement
    - visit: Visite
    - project: Projet
  - `title` (text) - Titre
  - `description` (text) - Description
  - `activity_date` (date) - Date de l'activité
  - `participants` (text) - Participants
  - `outcome` (text) - Résultat
  - `follow_up_required` (boolean) - Suivi requis
  - `follow_up_date` (date) - Date de suivi
  - `notes` (text)
  - `created_at` (timestamptz)
  - `created_by` (uuid, FK)

  ## Sécurité (RLS)

  Toutes les tables ont RLS activé avec des politiques restrictives:
  - SELECT: Les utilisateurs authentifiés peuvent voir les données de leur entreprise
  - INSERT: Les utilisateurs authentifiés peuvent créer des enregistrements pour leur entreprise
  - UPDATE: Les utilisateurs authentifiés peuvent modifier les données de leur entreprise
  - DELETE: Les utilisateurs authentifiés peuvent supprimer les données de leur entreprise

  ## Index

  Des index sont créés sur:
  - company_id pour toutes les tables (performance)
  - partner_id pour les tables liées
  - status pour le filtrage
  - created_at pour le tri chronologique
*/

-- Table: partners
CREATE TABLE IF NOT EXISTS partners (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  partner_type text NOT NULL CHECK (partner_type IN ('strategic', 'commercial', 'technical', 'financial', 'distribution')),
  company_name text NOT NULL,
  contact_person text,
  email text,
  phone text,
  website text,
  address text,
  city text,
  country text DEFAULT 'Guinée',
  industry text,
  status text NOT NULL DEFAULT 'prospecting' CHECK (status IN ('prospecting', 'negotiation', 'active', 'suspended', 'terminated')),
  partnership_start_date date,
  partnership_end_date date,
  description text,
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  created_by uuid REFERENCES auth.users(id)
);

-- Table: partnership_contracts
CREATE TABLE IF NOT EXISTS partnership_contracts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  partner_id uuid NOT NULL REFERENCES partners(id) ON DELETE CASCADE,
  reference text NOT NULL,
  title text NOT NULL,
  contract_type text NOT NULL,
  start_date date NOT NULL,
  end_date date,
  value numeric(15,2),
  currency text DEFAULT 'GNF',
  terms text,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'under_review', 'signed', 'active', 'expired', 'terminated')),
  signed_date date,
  document_url text,
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  created_by uuid REFERENCES auth.users(id)
);

-- Table: partnership_opportunities
CREATE TABLE IF NOT EXISTS partnership_opportunities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  partner_id uuid REFERENCES partners(id) ON DELETE SET NULL,
  reference text NOT NULL,
  title text NOT NULL,
  description text,
  opportunity_type text NOT NULL CHECK (opportunity_type IN ('joint_venture', 'distribution', 'technology_transfer', 'investment', 'collaboration')),
  estimated_value numeric(15,2),
  currency text DEFAULT 'GNF',
  probability integer CHECK (probability >= 0 AND probability <= 100),
  status text NOT NULL DEFAULT 'identified' CHECK (status IN ('identified', 'evaluation', 'proposal', 'negotiation', 'approved', 'rejected', 'implemented')),
  expected_close_date date,
  responsible_person uuid REFERENCES auth.users(id),
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  created_by uuid REFERENCES auth.users(id)
);

-- Table: partnership_activities
CREATE TABLE IF NOT EXISTS partnership_activities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  partner_id uuid NOT NULL REFERENCES partners(id) ON DELETE CASCADE,
  activity_type text NOT NULL CHECK (activity_type IN ('meeting', 'call', 'email', 'event', 'visit', 'project')),
  title text NOT NULL,
  description text,
  activity_date date NOT NULL,
  participants text,
  outcome text,
  follow_up_required boolean DEFAULT false,
  follow_up_date date,
  notes text,
  created_at timestamptz DEFAULT now(),
  created_by uuid REFERENCES auth.users(id)
);

-- Index pour performance
CREATE INDEX IF NOT EXISTS idx_partners_company_id ON partners(company_id);
CREATE INDEX IF NOT EXISTS idx_partners_status ON partners(status);
CREATE INDEX IF NOT EXISTS idx_partnership_contracts_company_id ON partnership_contracts(company_id);
CREATE INDEX IF NOT EXISTS idx_partnership_contracts_partner_id ON partnership_contracts(partner_id);
CREATE INDEX IF NOT EXISTS idx_partnership_opportunities_company_id ON partnership_opportunities(company_id);
CREATE INDEX IF NOT EXISTS idx_partnership_opportunities_partner_id ON partnership_opportunities(partner_id);
CREATE INDEX IF NOT EXISTS idx_partnership_activities_company_id ON partnership_activities(company_id);
CREATE INDEX IF NOT EXISTS idx_partnership_activities_partner_id ON partnership_activities(partner_id);

-- RLS: partners
ALTER TABLE partners ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own company partners"
  ON partners FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can create partners for own company"
  ON partners FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can update own company partners"
  ON partners FOR UPDATE
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  )
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can delete own company partners"
  ON partners FOR DELETE
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

-- RLS: partnership_contracts
ALTER TABLE partnership_contracts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own company partnership contracts"
  ON partnership_contracts FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can create partnership contracts for own company"
  ON partnership_contracts FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can update own company partnership contracts"
  ON partnership_contracts FOR UPDATE
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  )
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can delete own company partnership contracts"
  ON partnership_contracts FOR DELETE
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

-- RLS: partnership_opportunities
ALTER TABLE partnership_opportunities ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own company partnership opportunities"
  ON partnership_opportunities FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can create partnership opportunities for own company"
  ON partnership_opportunities FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can update own company partnership opportunities"
  ON partnership_opportunities FOR UPDATE
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  )
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can delete own company partnership opportunities"
  ON partnership_opportunities FOR DELETE
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

-- RLS: partnership_activities
ALTER TABLE partnership_activities ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own company partnership activities"
  ON partnership_activities FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can create partnership activities for own company"
  ON partnership_activities FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can update own company partnership activities"
  ON partnership_activities FOR UPDATE
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  )
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can delete own company partnership activities"
  ON partnership_activities FOR DELETE
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );