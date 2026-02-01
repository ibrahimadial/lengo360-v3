# 🐛 Logs de Debug Activés - Chargement Articles

## 📋 Logs ajoutés pour diagnostiquer le problème

Les logs suivants ont été activés pour diagnostiquer pourquoi le premier article ne se charge pas correctement dans les formulaires de Factures, Devis et Commandes.

---

## 📁 InvoiceForm.tsx

### 1. Initialisation du premier article (ligne 81-106)

```
🔍 [InvoiceForm] Init premier article:
  - defaultVatRate: [valeur]
  - itemsLength: [nombre]
  - invoice: [true/false]
  - hasProducts: [true/false]
  - hasServices: [true/false]

✅ [InvoiceForm] Création premier article avec type: [product/service]
```

**Ce log permet de voir :**
- Quand le useEffect se déclenche
- Si les conditions sont remplies pour créer le premier article
- Quel type est choisi selon les modules de l'entreprise

---

### 2. Chargement des produits/services (ligne 241-274)

```
🔄 [InvoiceForm] Chargement des produits/services...

✅ [InvoiceForm] Produits/Services chargés:
  - products: [nombre de produits]
  - services: [nombre de services]
  - productsData: [{ id, name }...]
  - servicesData: [{ id, name }...]

❌ [InvoiceForm] Erreur chargement produits: [erreur]
```

**Ce log permet de voir :**
- Quand les données sont chargées depuis Supabase
- Combien de produits et services sont trouvés
- Les détails de chaque produit/service (id, nom)
- Si une erreur survient lors du chargement

---

### 3. Rendu du select (ligne 860-872)

```
🔍 [InvoiceForm] Article 0 - Select Rendu:
  - itemType: [product/service]
  - availableItems: [nombre]
  - items: [{ id, name }...]
```

**Ce log permet de voir :**
- Quel type d'article est affiché
- Combien d'items sont disponibles dans le select
- Quels items sont affichés dans la liste

---

## 📁 QuoteForm.tsx

### 1. Initialisation du premier article (ligne 61-85)

```
🔍 [QuoteForm] Init premier article:
  - itemsLength: [nombre]
  - quote: [true/false]
  - hasProducts: [true/false]
  - hasServices: [true/false]

✅ [QuoteForm] Création premier article avec type: [product/service]
```

---

### 2. Chargement des produits/services (ligne 143-184)

```
🔄 [QuoteForm] Chargement des produits/services...

✅ [QuoteForm] Produits/Services chargés:
  - products: [nombre de produits]
  - services: [nombre de services]
  - productsData: [{ id, name }...]
  - servicesData: [{ id, name }...]

❌ [QuoteForm] Erreur chargement produits: [erreur]
```

---

## 📁 OrderForm.tsx

### 1. Initialisation du premier article (ligne 70-96)

```
🔍 [OrderForm] Init premier article:
  - itemsLength: [nombre]
  - order: [true/false]
  - hasProducts: [true/false]
  - hasServices: [true/false]

✅ [OrderForm] Création premier article avec type: [product/service]
```

---

### 2. Chargement des produits (ligne 167-201)

```
🔄 [OrderForm] Chargement des produits...

✅ [OrderForm] Produits chargés:
  - total: [nombre total]
  - products: [nombre de produits]
  - services: [nombre de services]
  - data: [{ id, type, name }...]

❌ [OrderForm] Erreur chargement produits: [erreur]
```

---

## 🔍 Comment utiliser ces logs

### Étapes pour diagnostiquer :

1. **Ouvrir la console du navigateur** (F12 → Onglet Console)

2. **Cliquer sur "Nouvelle facture"** (ou Devis/Commande)

3. **Observer l'ordre des logs :**

   #### ✅ Scénario normal (tout fonctionne)
   ```
   1. 🔄 [InvoiceForm] Chargement des produits/services...
   2. ✅ [InvoiceForm] Produits/Services chargés: { services: 5, ... }
   3. 🔍 [InvoiceForm] Init premier article: { hasServices: true, hasProducts: false }
   4. ✅ [InvoiceForm] Création premier article avec type: service
   5. 🔍 [InvoiceForm] Article 0 - Select Rendu: { availableItems: 5, ... }
   ```

   #### ❌ Scénario problématique (article vide)
   ```
   1. 🔍 [InvoiceForm] Init premier article: { hasServices: false, hasProducts: false }
   2. ✅ [InvoiceForm] Création premier article avec type: product
   3. 🔍 [InvoiceForm] Article 0 - Select Rendu: { availableItems: 0 }
   4. 🔄 [InvoiceForm] Chargement des produits/services...
   5. ✅ [InvoiceForm] Produits/Services chargés: { services: 5 }
   ```

   **Problème :** Le premier article est créé **AVANT** le chargement des données !

---

## 🎯 Points clés à vérifier

### 1. **Ordre d'exécution**
Le useEffect de chargement des données doit se déclencher **AVANT** le useEffect de création du premier article.

### 2. **Modules de l'entreprise**
Vérifier que `hasProducts()` et `hasServices()` retournent les bonnes valeurs :
- Si entreprise de services uniquement → `hasServices: true, hasProducts: false`
- Si entreprise mixte → `hasServices: true, hasProducts: true`

### 3. **Données chargées**
Vérifier que les produits/services sont bien récupérés de la base de données :
- `productsData` et `servicesData` ne doivent pas être vides
- Vérifier les IDs et noms affichés

### 4. **Type du premier article**
Le type doit correspondre aux modules :
- Entreprise services → `type: 'service'`
- Entreprise produits → `type: 'product'`
- Entreprise mixte → `type: 'product'` (par défaut)

### 5. **Rendu du select**
Le nombre d'items disponibles doit correspondre aux données chargées :
- Si `type: 'service'` → `availableItems` doit être égal au nombre de services
- Si `type: 'product'` → `availableItems` doit être égal au nombre de produits

---

## 🔧 Solutions potentielles selon les logs

### Si le premier article est créé avant le chargement
**Problème :** Les useEffect ne se déclenchent pas dans le bon ordre.

**Solution :** Modifier les dépendances du useEffect ou attendre que les données soient chargées avant de créer le premier article.

---

### Si hasProducts/hasServices retourne false alors qu'il y a des données
**Problème :** Le hook `useCompanyModules` ne détecte pas correctement les modules.

**Solution :** Vérifier que `company_modules` existe dans la base de données et contient les bons modules.

---

### Si productsData/servicesData sont vides
**Problème :** Aucun produit/service actif dans la base de données.

**Solution :** Vérifier que :
- Des produits/services existent dans la table `products`
- `is_active = true`
- `type = 'product'` ou `type = 'service'`
- `company_id` correspond à l'entreprise de l'utilisateur

---

### Si availableItems = 0 malgré des données chargées
**Problème :** Le type du premier article ne correspond pas aux données chargées.

**Solution :** Vérifier que le type est correctement déterminé selon les modules et que les bonnes données (produits ou services) sont affichées.

---

## 📊 Exemple de logs complets

### Entreprise de services (fonctionnel)

```
🔄 [InvoiceForm] Chargement des produits/services...
✅ [InvoiceForm] Produits/Services chargés: {
  products: 0,
  services: 3,
  servicesData: [
    { id: '123', name: 'Consultation' },
    { id: '456', name: 'Formation' },
    { id: '789', name: 'Audit' }
  ]
}

🔍 [InvoiceForm] Init premier article: {
  defaultVatRate: 18,
  itemsLength: 0,
  invoice: false,
  hasProducts: false,
  hasServices: true
}

✅ [InvoiceForm] Création premier article avec type: service

🔍 [InvoiceForm] Article 0 - Select Rendu: {
  itemType: 'service',
  availableItems: 3,
  items: [
    { id: '123', name: 'Consultation' },
    { id: '456', name: 'Formation' },
    { id: '789', name: 'Audit' }
  ]
}
```

---

## ⚠️ Note importante

Une fois le diagnostic terminé et le problème résolu, **pensez à désactiver ces logs** pour la production en utilisant :

```bash
npm run remove-logs
```

Ou manuellement en supprimant tous les `console.log` ajoutés.
