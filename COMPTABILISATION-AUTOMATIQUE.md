# Système de Comptabilisation Automatique des Paiements

## Vue d'ensemble

Le système de comptabilisation automatique génère automatiquement les écritures comptables lors de l'enregistrement d'un paiement de facture. Cette fonctionnalité élimine la double saisie et garantit la cohérence entre la gestion commerciale et la comptabilité.

---

## Fonctionnement

### 1. Enregistrement d'un paiement

Lorsqu'un utilisateur enregistre un paiement de facture via **Factures > Règlements** :

1. Le paiement est enregistré dans la table `payments`
2. Le statut de la facture est mis à jour automatiquement :
   - **Payée** si le montant payé = montant total
   - **Partiellement payée** si le montant payé < montant total
3. **AUTOMATIQUEMENT**, une écriture comptable est générée

### 2. Écriture comptable générée

L'écriture comptable créée contient :

**En-tête :**
- Numéro : `PAY-YYYYMMDD-[ID]`
- Date : Date du paiement
- Référence : Numéro de la facture
- Description : "Règlement facture [N°] - [Client]"
- Journal : Banque ou Caisse (selon la méthode de paiement)
- Statut : Brouillon ou Validée (selon configuration)

**Lignes :**
1. **DÉBIT** : Compte de trésorerie (Banque/Caisse) → Montant du paiement
2. **CRÉDIT** : Compte client (411xxx) → Montant du paiement

### 3. Traçabilité

- Le paiement contient un lien vers l'écriture comptable générée
- L'écriture comptable référence le numéro de facture
- Navigation bidirectionnelle entre paiement et écriture

---

## Configuration

Accédez à **Paramètres > Paramètres généraux > Onglet Comptabilité**

### Options principales

#### 1. Activer/Désactiver la comptabilisation automatique
- **Activé** (par défaut) : Génération automatique des écritures
- **Désactivé** : Mode manuel, vous devez créer les écritures manuellement

#### 2. Validation automatique
- **Activé** : Les écritures sont automatiquement validées
- **Désactivé** (recommandé) : Les écritures restent en brouillon pour vérification

#### 3. Comptes comptables par défaut

Définissez les comptes utilisés pour les écritures automatiques :

| Compte | Code par défaut | Usage |
|--------|----------------|-------|
| **Compte Client** | 411000 | Crédité lors des paiements clients |
| **Compte Fournisseur** | 401000 | Débité lors des paiements fournisseurs |
| **Compte Ventes** | 701000 | Produits pour les ventes |
| **Compte TVA** | 443100 | TVA collectée |

#### 4. Mapping Méthodes de Paiement

Associez chaque méthode de paiement à un compte de trésorerie :

| Méthode de paiement | Compte par défaut | Libellé |
|---------------------|-------------------|---------|
| **Espèces** | 571000 | Caisse principale |
| **Virement bancaire** | 521000 | Banque locale |
| **Chèque** | 521000 | Banque locale |
| **Carte bancaire** | 521000 | Banque locale |
| **Mobile Money** | 521100 | Banque - Mobile Money |
| **Prélèvement** | 521000 | Banque locale |
| **Autre** | 521000 | Banque locale |

Vous pouvez personnaliser ces comptes selon votre plan comptable.

---

## Exemple pratique

### Scénario
Client : ABC SARL
Facture : FAC-2025-001
Montant : 1 200 000 GNF
Méthode de paiement : Virement bancaire
Date : 14/01/2025

### Paiement enregistré
```
Date : 14/01/2025
Montant : 1 200 000 GNF
Méthode : Virement bancaire
Compte crédité : Banque XYZ
```

### Écriture comptable générée automatiquement
```
N° : PAY-20250114-a1b2c3d4
Date : 14/01/2025
Journal : Banque
Référence : FAC-2025-001
Description : Règlement facture FAC-2025-001 - ABC SARL

Ligne 1 (DÉBIT) :
  Compte : 521000 - Banque locale
  Montant : 1 200 000 GNF
  Libellé : Encaissement facture FAC-2025-001

Ligne 2 (CRÉDIT) :
  Compte : 411000 - ABC SARL
  Montant : 1 200 000 GNF
  Libellé : Règlement ABC SARL
```

---

## Avantages

1. **Gain de temps** : Plus de double saisie manuelle
2. **Fiabilité** : Élimine les erreurs de saisie
3. **Traçabilité** : Lien automatique entre paiements et écritures
4. **Cohérence** : Garantit la correspondance entre gestion et comptabilité
5. **Audit** : Historique complet et automatique des opérations

---

## Workflow complet

```
1. Client paie la facture
   ↓
2. Vous enregistrez le paiement dans "Factures > Règlements"
   ↓
3. AUTOMATIQUE : Écriture comptable créée
   ↓
4. Vérification (si validation manuelle activée)
   ↓
5. Consultation dans "Comptabilité > Écritures comptables"
   ↓
6. Validation de l'écriture (si nécessaire)
   ↓
7. Comptabilité à jour automatiquement
```

---

## Consultation des écritures

Pour consulter les écritures générées automatiquement :

1. Allez dans **Comptabilité > Écritures comptables**
2. Les écritures automatiques ont un numéro commençant par `PAY-`
3. Elles référencent le numéro de facture dans la colonne "Référence"
4. Vous pouvez filtrer par date, journal ou statut

---

## Recommandations

1. **Validation manuelle** (recommandé) :
   - Gardez la validation automatique désactivée
   - Vérifiez les écritures avant de les valider
   - Corrigez les anomalies éventuelles

2. **Personnalisation** :
   - Adaptez les comptes par défaut à votre plan comptable
   - Configurez correctement le mapping des méthodes de paiement
   - Créez des comptes clients auxiliaires si nécessaire

3. **Contrôle régulier** :
   - Vérifiez régulièrement les écritures en brouillon
   - Validez-les après contrôle
   - Rapprochez avec vos relevés bancaires

4. **Formation** :
   - Formez vos équipes au nouveau workflow
   - Expliquez les avantages du système
   - Établissez des procédures de contrôle

---

## Désactivation temporaire

Si vous souhaitez désactiver temporairement la comptabilisation automatique :

1. Allez dans **Paramètres > Paramètres généraux > Comptabilité**
2. Désactivez "Activer la comptabilisation automatique"
3. Les paiements enregistrés ne généreront plus d'écritures automatiques
4. Vous devrez créer les écritures manuellement

---

## Support technique

En cas de questions ou de problèmes :
- Consultez les écritures générées pour comprendre le fonctionnement
- Vérifiez la configuration des comptes par défaut
- Assurez-vous qu'une année fiscale est ouverte
- Vérifiez que les journaux de banque/caisse sont actifs

---

**Date de mise en place** : 14 janvier 2025
**Version** : 1.0
