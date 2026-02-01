# 🚀 Workflow Automatisé des Commandes

## Vue d'ensemble

Le système gère automatiquement le cycle de vie complet des commandes, avec une distinction entre **produits physiques** et **services en ligne**.

---

## 📋 Cycle de vie d'une commande

### 1. **Création** → Statut: `draft` ou `pending`
- Créer une commande avec les articles (produits et/ou services)
- Sélectionner le client
- Ajouter les produits et services

**Aucune action automatique à cette étape**

---

### 2. **Confirmation** → Statut: `confirmed`

#### ✅ Actions automatiques:
- **Création automatique d'une facture** avec tous les détails de la commande
- La facture est créée avec le statut `draft`
- Tous les items sont copiés dans la facture
- Numéro de facture généré: `INV-YYYYMMDD-XXXX`

```sql
Commande confirmée → Facture créée automatiquement
```

---

### 3. **Traitement** → Statut: `processing`

#### ✅ Actions automatiques:
- **Déduction automatique du stock** pour les **produits uniquement**
- Les services ne sont pas concernés par cette étape
- Création d'un mouvement de stock (type: `out`)
- Mise à jour des niveaux de stock dans l'entrepôt

```sql
Commande en traitement → Stock déduit (produits uniquement)
```

#### ⚠️ Important:
- Si le stock n'est pas suffisant, le système créera quand même le mouvement (stock négatif)
- Vérifiez les niveaux de stock avant de passer en mode `processing`

---

### 4. **Expédition** → Statut: `shipped`

#### ✅ Actions automatiques selon le type:

Le système détecte automatiquement le type de commande:

#### 📦 **Commande avec PRODUITS** → Livraison physique
- Création d'un **bon de livraison** (`shipments`)
- Numéro de livraison généré: `SHIP-YYYYMMDD-XXXX`
- Tous les produits sont copiés dans `shipment_items`
- Informations d'expédition copiées (adresse, numéro de suivi, etc.)
- `delivery_method` = `physical`

#### 🌐 **Commande avec SERVICES** → Livraison digitale
- Création d'**accès en ligne** (`digital_deliveries`)
- Numéro de livraison généré: `DIG-YYYYMMDD-XXXX`
- Un accès est créé pour chaque service
- Type d'accès par défaut: `online_access`
- Statut: `active`
- `delivery_method` = `digital`

#### 🔄 **Commande MIXTE** (produits + services)
- Création des **deux types de livraison**
- Un bon de livraison physique pour les produits
- Des accès en ligne pour les services
- `delivery_method` = `mixed`

```sql
Commande expédiée → Livraisons créées (physique et/ou digitale)
```

---

### 5. **Livraison** → Statut: `delivered`
- Marquer manuellement comme livrée
- Mettre à jour la date de livraison réelle

**Aucune action automatique** (peut être étendu avec des notifications)

---

### 6. **Annulation** → Statut: `cancelled`
- Annuler la commande
- **Note**: Le stock n'est pas restauré automatiquement
- Vous devez créer manuellement un mouvement de stock pour restaurer les quantités

---

## 📊 Types de livraison

### 🔹 Livraison Physique (`physical`)
**Table**: `shipments` et `shipment_items`

**Informations incluses**:
- Numéro de livraison
- Date d'expédition
- Date de livraison prévue
- Numéro de suivi
- Adresse de livraison
- Transporteur
- Méthode d'expédition (express, standard, pickup)
- Liste des produits avec quantités

**Statuts**: `pending` → `in_transit` → `delivered` → `cancelled`

---

### 🔹 Livraison Digitale (`digital`)
**Table**: `digital_deliveries`

**Types d'accès disponibles**:
1. **`download`** - Lien de téléchargement
2. **`online_access`** - Accès à une plateforme en ligne (par défaut)
3. **`license_key`** - Clé de licence
4. **`credentials`** - Identifiants (username/password)

**Informations incluses**:
- Numéro de livraison
- Nom du service
- Type d'accès
- Lien de téléchargement ou URL d'accès
- Clé de licence (si applicable)
- Identifiants chiffrés (si applicable)
- Date d'activation
- Date d'expiration (optionnelle)
- Limite de téléchargements

**Statuts**: `pending` → `active` → `expired` → `revoked`

---

## 🎯 Exemples de scénarios

### Scénario 1: Vente de produits physiques
```
1. Créer commande avec 10 produits
2. Confirmer → Facture créée automatiquement
3. Passer en traitement → Stock déduit automatiquement (10 unités)
4. Expédier → Bon de livraison créé avec les 10 produits
5. Livrer → Marquer comme livré manuellement
```

### Scénario 2: Vente de services en ligne
```
1. Créer commande avec 3 services (abonnements)
2. Confirmer → Facture créée automatiquement
3. Passer en traitement → Rien (pas de stock pour les services)
4. Expédier → 3 accès digitaux créés avec liens d'activation
5. Livrer → Les accès sont déjà actifs
```

### Scénario 3: Commande mixte
```
1. Créer commande avec 5 produits + 2 services
2. Confirmer → Facture créée automatiquement
3. Passer en traitement → Stock déduit pour les 5 produits uniquement
4. Expédier →
   - Bon de livraison créé avec les 5 produits
   - 2 accès digitaux créés pour les services
5. Livrer → Marquer comme livré quand tout est reçu/activé
```

---

## 🔄 Workflow complet (résumé)

```
CRÉATION
   ↓
CONFIRMATION → [Facture créée]
   ↓
TRAITEMENT → [Stock déduit pour produits]
   ↓
EXPÉDITION → [Livraison physique + Accès digitaux créés]
   ↓
LIVRAISON → [Complétion manuelle]
```

---

## ⚙️ Configuration des services

Pour les services en ligne, vous pouvez configurer manuellement après création:

1. **Type d'accès**:
   - `download` pour fichiers téléchargeables
   - `online_access` pour accès web
   - `license_key` pour logiciels
   - `credentials` pour comptes utilisateur

2. **Liens et accès**:
   - Ajouter le lien de téléchargement
   - Ajouter l'URL d'accès
   - Générer la clé de licence
   - Créer les identifiants

3. **Durée de validité**:
   - Date d'expiration (optionnelle)
   - Limite de téléchargements

---

## 📌 Notes importantes

1. **Stock négatif**: Si le stock est insuffisant, le système créera quand même un mouvement. À vous de gérer les ruptures de stock.

2. **Factures**: Les factures sont créées en mode `draft`. Vous devez les valider manuellement.

3. **Restauration du stock**: En cas d'annulation, vous devez restaurer le stock manuellement via un mouvement de stock.

4. **Livraisons digitales**: Les accès sont créés avec le statut `active` par défaut. Configurez-les avant d'envoyer au client.

5. **Commandes mixtes**: Le système détecte automatiquement si la commande contient des produits, des services, ou les deux.

---

## 🛠️ Tables créées

### `digital_deliveries`
Nouvelle table pour gérer les livraisons en ligne:
- `id`, `company_id`, `order_id`, `customer_id`
- `delivery_number` (unique)
- `service_name`, `service_description`
- `access_type` (download, online_access, license_key, credentials)
- `download_link`, `access_url`, `license_key`
- `username`, `password_encrypted`
- `activation_date`, `expiration_date`
- `download_limit`, `download_count`
- `status` (pending, active, expired, revoked)

### Colonne ajoutée: `delivery_method`
Dans la table `orders`:
- `physical` - Livraison physique uniquement
- `digital` - Livraison digitale uniquement
- `mixed` - Les deux types de livraison

Cette valeur est déterminée automatiquement lors de l'expédition.

---

## 🎉 Avantages

✅ **Automatisation complète** du workflow
✅ **Gain de temps** considérable
✅ **Moins d'erreurs** humaines
✅ **Traçabilité** complète
✅ **Gestion différenciée** produits vs services
✅ **Support des commandes mixtes**
✅ **Facturation automatique**
✅ **Gestion du stock automatique**

---

## 🚀 Pour aller plus loin

Vous pouvez étendre ce système avec:
- Notifications par email/SMS aux clients
- Génération de documents PDF pour les livraisons
- Intégration avec des transporteurs (API)
- Tableau de bord pour suivre les livraisons
- Rappels automatiques pour les paiements
- Gestion des retours et remboursements
