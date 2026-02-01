# Système d'historique des modifications

Un système complet de traçabilité a été implémenté pour suivre toutes les modifications sur les devis, factures et opportunités CRM.

## Fonctionnalités

### 1. Suivi automatique des modifications
- Chaque création, modification et suppression est enregistrée automatiquement
- Identification de l'utilisateur qui a effectué l'action
- Horodatage précis de chaque modification
- Résumé intelligent des changements effectués

### 2. Affichage de l'historique
- Timeline visuelle avec badges colorés par type d'action
- Affichage compact ou détaillé selon les besoins
- Vue en temps relatif ("Il y a 5 min") ou date complète
- Information sur le créateur de l'enregistrement

## Structure de la base de données

### Table `modification_history`
```sql
- id (uuid) - Identifiant unique
- table_name (text) - Nom de la table concernée
- record_id (uuid) - ID de l'enregistrement modifié
- action (text) - Type d'action: created, updated, deleted
- old_values (jsonb) - Valeurs avant modification
- new_values (jsonb) - Valeurs après modification
- changes_summary (text) - Résumé lisible des changements
- modified_by (uuid) - Utilisateur qui a fait la modification
- modified_at (timestamptz) - Date et heure
- company_id (uuid) - Entreprise concernée
```

### Colonnes ajoutées
- `created_by` - Dans les tables quotes, invoices, crm_opportunities
- `updated_by` - Dans les tables quotes, invoices, crm_opportunities

## Détection intelligente des changements

Le système détecte et résume automatiquement les modifications importantes:

### Pour les devis (quotes)
- Changement de statut
- Modification du montant total
- Changement de client

### Pour les factures (invoices)
- Changement de statut
- Modification du montant
- Changement de statut de paiement

### Pour les opportunités CRM
- Changement de statut/étape
- Modification de la valeur
- Changement de probabilité

## Exemples d'affichage

### Création
```
Jean Dupont [Création]
Création
Il y a 2 jours
```

### Modification
```
Marie Martin [Modification]
Modification: Statut: draft → sent, Total: 1000 → 1500
Il y a 1h
```

### Suppression
```
Pierre Bernard [Suppression]
Suppression
Il y a 5 min
```

## Utilisation dans le code

### Composant ModificationHistory

```tsx
import ModificationHistory from '../common/ModificationHistory';

// Dans votre composant
<ModificationHistory
  tableName="quotes" // ou "invoices" ou "crm_opportunities"
  recordId={quote.id}
  showCompact={true} // false pour affichage complet
/>
```

### Propriétés
- `tableName` (obligatoire) - Nom de la table: 'quotes', 'invoices', 'crm_opportunities'
- `recordId` (obligatoire) - ID de l'enregistrement
- `showCompact` (optionnel) - true pour affichage compact, false par défaut

## Sécurité

### Row Level Security (RLS)
- Les utilisateurs ne peuvent voir que l'historique de leur entreprise
- Les insertions sont réservées au service role (via triggers)
- Politique de sécurité stricte appliquée

### Triggers automatiques
Les triggers enregistrent automatiquement:
- INSERT → Action "created"
- UPDATE → Action "updated" avec détail des changements
- DELETE → Action "deleted"

## Fonction utilitaire

### get_record_history()
Récupère l'historique d'un enregistrement:

```sql
SELECT * FROM get_record_history('quotes', 'uuid-du-devis');
```

Retourne:
- id
- action
- changes_summary
- modified_by_name
- modified_at

## Vue modification_history_view

Une vue enrichie pour consultation facile:

```sql
SELECT * FROM modification_history_view
WHERE company_id = 'votre-company-id'
ORDER BY modified_at DESC;
```

Colonnes disponibles:
- Toutes les colonnes de modification_history
- modified_by_name (nom complet)
- modified_by_email
- record_reference (numéro de devis/facture/nom opportunité)

## Intégration dans l'interface

### Devis (QuoteForm)
L'historique s'affiche en mode compact en bas du formulaire d'édition.

### Factures (InvoiceForm)
L'historique s'affiche en mode compact en bas du formulaire d'édition.

### Opportunités CRM (OpportunitiesManager)
L'historique s'affiche en mode compact dans le modal de visualisation.

## Badges colorés par action

- **Création** - Badge vert
- **Modification** - Badge bleu
- **Suppression** - Badge rouge

## Format des dates

Le système utilise un format intelligent:
- Moins d'1 minute → "À l'instant"
- Moins d'1 heure → "Il y a X min"
- Moins d'1 jour → "Il y a X h"
- Moins d'1 semaine → "Il y a X j"
- Plus ancien → Date complète (ex: "15 déc. 2024, 14:30")

## Performances

### Optimisations
- Index sur table_name, record_id, company_id
- Index composite sur (table_name, record_id)
- Index sur modified_at en ordre descendant
- Index sur modified_by

### Stockage JSON
- old_values et new_values en JSONB pour requêtes efficaces
- Permet des analyses complexes si nécessaire

## Maintenance

### Nettoyage des anciennes entrées
Si nécessaire, un script de nettoyage peut être créé pour archiver l'historique de plus de X mois.

```sql
-- Exemple: supprimer l'historique de plus de 2 ans
DELETE FROM modification_history
WHERE modified_at < NOW() - INTERVAL '2 years';
```

## Cas d'usage

1. **Audit** - Tracer qui a fait quoi et quand
2. **Conformité** - Prouver les modifications pour audits
3. **Support client** - Comprendre l'historique d'une transaction
4. **Debug** - Identifier quand un problème est apparu
5. **Formation** - Voir comment les autres utilisateurs travaillent

## Limitations connues

1. Les modifications en masse via SQL direct ne sont pas tracées
2. L'historique est limité aux 3 tables principales (extensible)
3. Le résumé des changements est basique (peut être amélioré)

## Extension future possible

Pour ajouter une nouvelle table au système:

1. Ajouter la colonne `updated_by`
2. Créer le trigger avec la fonction `record_modification()`
3. Ajouter la logique de résumé dans la fonction
4. Mettre à jour la vue `modification_history_view`

## Support

Pour tout problème:
1. Vérifier que les triggers sont actifs
2. Vérifier les permissions RLS
3. Consulter les logs Supabase
4. Vérifier que `updated_by` est bien défini lors des updates
