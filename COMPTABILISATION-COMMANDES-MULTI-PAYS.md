# Comptabilisation Automatique des Commandes Client - Multi-Pays

## Résumé

Le système de comptabilisation automatique des commandes client est maintenant **CONFORME** aux exigences comptables de tous les pays actifs :

- Guinée (SYSCOHADA)
- Sénégal (SYSCOHADA)
- Côte d'Ivoire (SYSCOHADA)
- Maroc (Plan Comptable Général Marocain - PCGM)

## Nouvelles Fonctionnalités

### 1. Choix du Moment de Comptabilisation

Vous pouvez maintenant choisir **quand** générer les écritures comptables :

#### Option A : À la confirmation de commande
- **Quand :** Dès qu'une commande passe au statut "Confirmée"
- **Pour :** Produits ET Services
- **Écriture générée :**
  ```
  DÉBIT   411xxx - Client                      [Montant TTC]
  CRÉDIT  70xxxx - Ventes (produits/services)  [Montant HT]
  CRÉDIT  443xxx - TVA collectée               [Montant TVA]
  ```

#### Option B : À la livraison/expédition (RECOMMANDÉ)
- **Quand :** Dès qu'une commande passe au statut "Expédiée" ou "Livrée"
- **Pour :** Produits ET Services
- **Conforme :** SYSCOHADA et PCGM
- **Écriture générée :** Identique à l'option A
- **Avantage :** Respecte le principe de réalité de la vente

#### Option C : Au paiement uniquement (Défaut actuel)
- **Quand :** Lors de l'enregistrement du paiement
- **Pour :** Paiements uniquement (pas de comptabilisation automatique sur commande)
- **Écriture générée :**
  ```
  DÉBIT   52x/571 - Compte de trésorerie  [Montant]
  CRÉDIT  411xxx - Client                 [Montant]
  ```

### 2. Comptes Séparés Produits/Services

#### Activation
Cochez l'option **"Comptes séparés Produits/Services"** dans les paramètres comptables.

#### Fonctionnement
- **Produits :** Comptabilisés dans le compte 707 (SYSCOHADA) ou 7121 (PCGM)
- **Services :** Comptabilisés dans le compte 706 (SYSCOHADA) ou 7124 (PCGM)

#### Avantages
- Analyse précise des ventes par type
- Conformité aux normes comptables des deux systèmes
- Suivi distinct des performances produits vs services

### 3. Comptes par Défaut Adaptés au Pays

Le système initialise automatiquement les bons comptes selon le pays de l'entreprise :

#### Pour le Maroc (PCGM)
```
Compte client           : 342100 (Clients et comptes rattachés)
Compte fournisseur      : 441100 (Fournisseurs)
Compte ventes produits  : 7121000 (Ventes de marchandises au Maroc)
Compte ventes services  : 7124000 (Travaux, études et prestations de services)
Compte TVA collectée    : 445700 (État - TVA collectée)
Compte variation stocks : 6114000 (Variation des stocks de marchandises)
```

#### Pour les pays SYSCOHADA (Guinée, Sénégal, Côte d'Ivoire)
```
Compte client           : 411000 (Clients)
Compte fournisseur      : 401000 (Fournisseurs)
Compte ventes produits  : 707000 (Produits accessoires)
Compte ventes services  : 706000 (Services vendus)
Compte TVA collectée    : 443100 (État - TVA facturée)
Compte variation stocks : 603000 (Variation des stocks de biens achetés)
```

## Workflow Complet des Commandes

### Étape 1 : Création de la commande
- Statut : "Brouillon" (draft)
- Aucune écriture comptable

### Étape 2 : Confirmation de la commande
- Statut : "Confirmée" (confirmed)
- **Déclenchement automatique :**
  1. Création automatique d'une facture
  2. SI paramètre = "À la confirmation" → Génération de l'écriture comptable

### Étape 3 : Traitement de la commande
- Statut : "En traitement" (processing)
- **Déclenchement automatique :**
  - Déduction automatique du stock (PRODUITS uniquement)

### Étape 4 : Expédition/Livraison
- Statut : "Expédiée" (shipped)
- **Déclenchement automatique :**
  1. Création automatique d'une livraison physique (produits) OU
  2. Création automatique d'une livraison digitale (services)
  3. SI paramètre = "À la livraison" → Génération de l'écriture comptable

### Étape 5 : Paiement
- Enregistrement du paiement
- **Déclenchement automatique :**
  - SI paramètre = "Au paiement" → Génération de l'écriture comptable

## Configuration dans l'Interface

### Accès
`Paramètres → Comptabilité`

### Options disponibles

1. **Activer la comptabilisation automatique**
   - Active/désactive tout le système

2. **Moment de génération des écritures**
   - À la confirmation de commande
   - À la livraison/expédition (recommandé)
   - Au paiement uniquement

3. **Validation automatique des écritures**
   - Si activé : Écritures validées automatiquement
   - Si désactivé : Écritures en brouillon (recommandé)

4. **Comptes séparés Produits/Services**
   - Active la séparation comptable

5. **Configuration des comptes**
   - Compte client
   - Compte fournisseur
   - Compte ventes général
   - Compte ventes produits (si séparation activée)
   - Compte ventes services (si séparation activée)
   - Compte TVA collectée
   - Compte variation de stocks

## Conformité Réglementaire

### SYSCOHADA (Guinée, Sénégal, Côte d'Ivoire)

#### Principes respectés
- Enregistrement des ventes à la livraison
- Séparation produits (707) / services (706)
- TVA collectée (443)
- Classe 4 pour les tiers

#### Normes applicables
- Acte uniforme relatif au droit comptable et à l'information financière
- Système comptable OHADA révisé

### Plan Comptable Marocain (Maroc)

#### Principes respectés
- Enregistrement des ventes à la livraison
- Séparation marchandises (7121) / services (7124)
- TVA collectée (4457)
- Classe 3 pour les créances clients
- Classe 4 pour les dettes fournisseurs

#### Normes applicables
- Code Général de Normalisation Comptable (CGNC)
- Loi comptable n° 9-88

## Avantages du Système

### 1. Conformité Multi-Pays
- Adaptation automatique selon le pays de l'entreprise
- Respect des normes SYSCOHADA et PCGM
- Comptes par défaut conformes

### 2. Flexibilité
- Choix du moment de comptabilisation
- Option de séparation produits/services
- Configuration personnalisable

### 3. Automatisation
- Génération automatique des écritures
- Pas de saisie manuelle
- Réduction des erreurs

### 4. Traçabilité
- Lien bidirectionnel commande ↔ écriture comptable
- Référence documentaire complète
- Historique complet

### 5. Support Produits ET Services
- Gestion unifiée
- Comptabilisation appropriée pour chaque type
- Livraisons physiques ET digitales

## Recommandations

### Pour la conformité maximale
1. Activer l'option **"À la livraison/expédition"**
2. Activer **"Comptes séparés Produits/Services"**
3. Laisser la validation manuelle (brouillon)
4. Vérifier les comptes par défaut

### Pour la simplicité
1. Garder l'option **"Au paiement uniquement"**
2. Utiliser un seul compte de ventes
3. Valider manuellement les écritures

## Support et Maintenance

### Tables modifiées
- `company_settings` : Nouvelles colonnes de configuration
- `orders` : Colonne `accounting_entry_id`
- `invoices` : Colonne `accounting_entry_id`

### Fonctions créées
- `auto_create_order_accounting_entry()` : Génération des écritures
- `trigger_order_confirmed_accounting()` : Trigger confirmation
- `trigger_order_shipped_accounting()` : Trigger livraison
- `initialize_accounting_accounts_by_country()` : Initialisation pays

### Triggers actifs
- `order_confirmed_accounting` : Sur confirmation
- `order_shipped_accounting` : Sur livraison
- `order_confirmed_create_invoice` : Création facture
- `order_shipped_create_delivery` : Création livraison

## Conclusion

Le système de comptabilisation automatique des commandes client répond maintenant **COMPLÈTEMENT** aux exigences comptables de tous les pays actifs :

- **Guinée** : SYSCOHADA ✓
- **Sénégal** : SYSCOHADA ✓
- **Côte d'Ivoire** : SYSCOHADA ✓
- **Maroc** : PCGM ✓

Les entreprises peuvent choisir leur mode de comptabilisation selon leurs besoins et leurs obligations légales, avec une configuration automatique adaptée à leur pays.
