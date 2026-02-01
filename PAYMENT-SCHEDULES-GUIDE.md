# Guide du Système de Paiement en Tranches

## Vue d'ensemble

Le système de paiement en tranches permet aux clients de payer leurs factures en plusieurs versements échelonnés dans le temps. Cette fonctionnalité offre une flexibilité maximale avec des plans prédéfinis et personnalisés.

## Fonctionnalités principales

### 1. Types de paiement

- **Paiement en une fois** : Paiement complet à la date d'échéance
- **Paiement échelonné** : Division du montant total en plusieurs tranches

### 2. Plans prédéfinis

#### 2 versements égaux (50% - 50%)
- Premier versement : 50% à la date de facturation
- Deuxième versement : 50% un mois après

#### 3 versements égaux (33% - 33% - 34%)
- Premier versement : 33% à la date de facturation
- Deuxième versement : 33% un mois après
- Troisième versement : 34% deux mois après

#### 4 versements égaux (25% x 4)
- Quatre versements de 25% répartis sur 4 mois

#### Paiement mensuel
- Nombre de mois personnalisable (2 à 24 mois)
- Montant égal pour chaque mensualité
- Ajustement automatique de la dernière mensualité pour équilibrer

### 3. Plan personnalisé

Permet de définir :
- **Nombre de tranches** : Autant que nécessaire
- **Montant de chaque tranche** : Montants personnalisables
- **Dates d'échéance** : Dates spécifiques pour chaque tranche
- **Notes** : Commentaires pour chaque tranche

Le système vérifie automatiquement que le total des tranches correspond au montant de la facture.

## Architecture technique

### Base de données

#### Table `payment_schedules`

```sql
- id (uuid) : Identifiant unique
- invoice_id (uuid) : Référence à la facture
- company_id (uuid) : Référence à l'entreprise
- installment_number (integer) : Numéro de la tranche (1, 2, 3...)
- due_date (date) : Date d'échéance
- amount (decimal) : Montant de la tranche
- status (text) : Statut (pending, paid, overdue, cancelled)
- payment_id (uuid) : Référence au paiement effectué
- notes (text) : Commentaires
- created_at (timestamptz) : Date de création
- updated_at (timestamptz) : Date de mise à jour
```

#### Colonnes ajoutées à `invoices`

```sql
- payment_type (text) : 'full' ou 'installments'
- installment_plan (text) : Type de plan ('2_equal', '3_equal', '4_equal', 'monthly', 'custom')
- installments_count (integer) : Nombre total de tranches
```

### Statuts des tranches

- **pending** : En attente de paiement
- **paid** : Payée
- **overdue** : En retard (date d'échéance dépassée)
- **cancelled** : Annulée

### Fonctionnalités automatiques

#### 1. Détection des retards
La fonction `mark_overdue_payment_schedules()` marque automatiquement les tranches en retard.

```sql
UPDATE payment_schedules
SET status = 'overdue'
WHERE status = 'pending' AND due_date < CURRENT_DATE;
```

#### 2. Mise à jour du statut de facture
Lorsqu'une tranche est payée, le système vérifie automatiquement si toutes les tranches sont payées et met à jour le statut de la facture en conséquence.

```sql
-- Si toutes les tranches sont payées
UPDATE invoices SET status = 'paid' WHERE id = invoice_id;
```

## Utilisation dans l'application

### 1. Création d'une facture avec échéancier

```typescript
// Dans InvoiceForm.tsx
<PaymentScheduleManager
  totalAmount={totals.total}
  currency={formData.currency}
  issueDate={formData.issue_date}
  onScheduleChange={(schedules, type, plan) => {
    setPaymentSchedules(schedules);
    setPaymentType(type);
    setInstallmentPlan(plan);
  }}
/>
```

### 2. Affichage des échéanciers

```typescript
// Dans n'importe quelle vue
<PaymentScheduleView
  invoiceId={invoice.id}
  currency={invoice.currency}
/>
```

### 3. Badge d'échéancier dans les listes

```typescript
// Dans InvoiceList ou autres listes
<PaymentScheduleBadge invoiceId={invoice.id} />
```

### 4. Hook pour gérer les échéanciers

```typescript
import { usePaymentSchedules } from '../hooks/usePaymentSchedules';

const {
  schedules,
  loading,
  updateScheduleStatus,
  markScheduleAsPaid,
  getScheduleStats
} = usePaymentSchedules(invoiceId);

// Obtenir les statistiques
const stats = getScheduleStats();
console.log(stats);
// {
//   total: 10000,
//   paid: 5000,
//   pending: 5000,
//   overdue: 0,
//   paidCount: 2,
//   totalCount: 4
// }
```

## Workflow de paiement

### 1. Création de la facture
1. L'utilisateur crée une facture
2. Choisit "Paiement échelonné"
3. Sélectionne un plan prédéfini ou crée un plan personnalisé
4. Valide la facture

### 2. Enregistrement des échéanciers
Le système enregistre automatiquement :
- Toutes les tranches dans `payment_schedules`
- Les métadonnées dans `invoices` (payment_type, installment_plan, installments_count)

### 3. Gestion des paiements
Pour chaque paiement reçu :
1. L'utilisateur enregistre le paiement
2. Associe le paiement à une tranche spécifique
3. Le statut de la tranche passe à "paid"
4. Le système vérifie si toutes les tranches sont payées
5. Si oui, le statut de la facture passe à "paid"

### 4. Rappels automatiques
Le système peut envoyer des rappels automatiques :
- X jours avant l'échéance d'une tranche
- Le jour de l'échéance
- X jours après l'échéance (en retard)

## Sécurité

### Row Level Security (RLS)

Toutes les tables ont RLS activé :

```sql
-- Les utilisateurs ne peuvent voir que les échéanciers de leur entreprise
CREATE POLICY "Users can view payment schedules from their company"
  ON payment_schedules FOR SELECT
  TO authenticated
  USING (company_id IN (
    SELECT company_id FROM profiles WHERE id = auth.uid()
  ));
```

### Validation des données

- Les montants doivent être positifs
- Les dates d'échéance doivent être valides
- Le total des tranches doit correspondre au montant de la facture (en mode personnalisé)

## Exemples d'utilisation

### Exemple 1 : Facture de 10 000 GNF en 3 versements

```
Facture #INV-2024-001
Montant total : 10 000 GNF
Plan : 3 versements égaux

Tranche 1 : 3 333,33 GNF - Échéance : 15/01/2024 - Statut : Payé
Tranche 2 : 3 333,33 GNF - Échéance : 15/02/2024 - Statut : Payé
Tranche 3 : 3 333,34 GNF - Échéance : 15/03/2024 - Statut : En attente
```

### Exemple 2 : Facture avec plan personnalisé

```
Facture #INV-2024-002
Montant total : 50 000 USD
Plan : Personnalisé

Tranche 1 : 20 000 USD - Échéance : Immédiate - Note : "Acompte 40%"
Tranche 2 : 15 000 USD - Échéance : 30/03/2024 - Note : "Livraison partielle"
Tranche 3 : 15 000 USD - Échéance : 30/04/2024 - Note : "Solde final"
```

## Rapports et statistiques

Le système fournit des statistiques complètes :

- Nombre total de tranches
- Montant total à payer
- Montant déjà payé
- Montant en attente
- Montant en retard
- Pourcentage de complétion

## Intégration avec les paiements

Les échéanciers s'intègrent avec :

- **Lengo Pay** : Génération de liens de paiement par tranche
- **Paiements manuels** : Enregistrement direct dans l'application
- **Virements bancaires** : Suivi des virements par tranche

## Maintenance

### Marquer les tranches en retard

Exécuter périodiquement (via cron job ou trigger) :

```sql
SELECT mark_overdue_payment_schedules();
```

### Vérifier l'intégrité des données

```sql
-- Vérifier que le total des tranches correspond au montant de la facture
SELECT
  i.invoice_number,
  i.total_amount,
  SUM(ps.amount) as schedules_total,
  i.total_amount - SUM(ps.amount) as difference
FROM invoices i
JOIN payment_schedules ps ON ps.invoice_id = i.id
WHERE i.payment_type = 'installments'
GROUP BY i.id
HAVING i.total_amount != SUM(ps.amount);
```

## Améliorations futures

- Génération automatique de liens de paiement par tranche
- Notifications push pour les échéances à venir
- Tableau de bord dédié aux échéanciers
- Export des échéanciers en PDF
- Intégration avec des systèmes de prélèvement automatique
- Gestion des pénalités de retard
- Historique des modifications d'échéancier

## Support

Pour toute question ou problème :
- Consulter la documentation technique
- Vérifier les logs de la base de données
- Contacter l'équipe de développement
