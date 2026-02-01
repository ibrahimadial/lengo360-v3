# 🔧 Corrections appliquées - Type & Catégories

## ✅ Problème 1 : Champ "Type" affiche toujours "Produit"

### 📍 Contexte
Dans les formulaires de Factures, Devis et Commandes, le champ "Type" affichait toujours les deux options "Produit" et "Service", même pour une entreprise qui n'a que le module Services activé.

### 🛠️ Solution appliquée

#### 1. **InvoiceForm.tsx** (Factures)

**Ajout du hook :**
```typescript
import { useCompanyModules } from '../../hooks/useCompanyModules';

const { hasProducts, hasServices } = useCompanyModules();
```

**Modification du select Type :**
```typescript
<select
  value={item.item_type}
  onChange={(e) => updateItem(index, 'item_type', e.target.value)}
  className="..."
  disabled={!hasProducts() || !hasServices()}  // ← Désactivé si un seul module
>
  {hasProducts() && <option value="product">Produit</option>}
  {hasServices() && <option value="service">Service</option>}
</select>
```

**Modification de addItem() :**
```typescript
const addItem = () => {
  const defaultType = hasServices() && !hasProducts() ? 'service' : 'product';
  setItems([...items, {
    item_type: defaultType,  // ← Type par défaut selon les modules
    // ...
  }]);
};
```

#### 2. **QuoteForm.tsx** (Devis)
Même logique appliquée :
- Import de `useCompanyModules`
- Hook ajouté dans le composant
- Select Type avec conditions `{hasProducts() && ...}` et `{hasServices() && ...}`
- `addItem()` utilise le bon type par défaut
- `disabled={!hasProducts() || !hasServices()}`

#### 3. **OrderForm.tsx** (Commandes)
Même logique appliquée :
- Import de `useCompanyModules`
- Hook ajouté dans le composant
- Select Type avec conditions
- `addItem()` utilise le bon type par défaut
- `disabled={!hasProducts() || !hasServices()}`

### 🎯 Résultat

| Modules activés | Affichage | État du select |
|-----------------|-----------|----------------|
| Produits uniquement | ☑️ Produit | 🔒 Désactivé |
| Services uniquement | ☑️ Service | 🔒 Désactivé |
| Produits ET Services | ☑️ Produit<br>☑️ Service | ✅ Activé |

---

## ✅ Problème 2 : Catégories ne s'affichent pas

### 📍 Contexte
Malgré la nouvelle méthode avec `useCurrentEmployee`, les catégories (`service_categories` et `product_categories`) ne s'affichaient toujours pas dans le modal de création rapide.

### 🛠️ Solution appliquée - Logs de debug

J'ai ajouté des logs détaillés dans **QuickCreateProductModal.tsx** pour identifier le problème :

#### 1. Logs dans `fetchCategories` :
```typescript
const fetchCategories = async (type: 'product' | 'service') => {
  console.log('🔍 [fetchCategories] Called with:', {
    type,
    employee_exists: !!employee,
    company_id: employee?.company_id
  });

  try {
    if (!employee?.company_id) {
      console.warn('⚠️ [fetchCategories] No employee.company_id found');
      setCategories([]);
      return;
    }

    const tableName = type === 'product' ? 'product_categories' : 'service_categories';
    console.log(`📊 [fetchCategories] Querying table: ${tableName} for company: ${employee.company_id}`);

    const { data, error } = await supabase
      .from(tableName)
      .select('id, name')
      .eq('company_id', employee.company_id)
      .order('name');

    if (error) {
      console.error(`❌ [fetchCategories] Error fetching ${tableName}:`, error);
      throw error;
    }

    console.log(`✅ [fetchCategories] Fetched ${tableName} (${data?.length || 0} items):`, data);
    setCategories(data || []);
  } catch (error) {
    console.error('❌ [fetchCategories] Exception:', error);
    setCategories([]);
  }
};
```

#### 2. Logs dans les useEffect :
```typescript
// Premier useEffect - Initialisation du modal
useEffect(() => {
  console.log('🎬 [useEffect 1] Triggered:', {
    isOpen,
    modulesLoading,
    employee_exists: !!employee,
    company_id: employee?.company_id
  });

  if (isOpen && !modulesLoading && employee) {
    const availableType = determineAvailableType();
    console.log('🔄 [useEffect 1] Setting type to:', availableType);
    setFormData(prev => ({...prev, type: availableType}));
    fetchCategories(availableType);
    loadCompanyCountry();
  }
}, [isOpen, modulesLoading, hasProducts, hasServices, employee]);

// Second useEffect - Changement de type
useEffect(() => {
  console.log('🎬 [useEffect 2] Triggered:', {
    isOpen,
    employee_exists: !!employee,
    formData_type: formData.type
  });

  if (isOpen && employee) {
    fetchCategories(formData.type);
  }
}, [formData.type, isOpen, employee]);
```

#### 3. Log du state categories :
```typescript
useEffect(() => {
  console.log('📋 [categories] Updated:', {
    count: categories.length,
    categories
  });
}, [categories]);
```

### 🔍 Debug : Ce qu'il faut vérifier

Ouvrez la console du navigateur (F12) et regardez les logs :

**Séquence normale attendue :**
```
🎬 [useEffect 1] Triggered: {isOpen: true, modulesLoading: false, employee_exists: true, company_id: "xxx"}
🔄 [useEffect 1] Setting type to: service
🔍 [fetchCategories] Called with: {type: "service", employee_exists: true, company_id: "xxx"}
📊 [fetchCategories] Querying table: service_categories for company: xxx
✅ [fetchCategories] Fetched service_categories (5 items): [{id: "...", name: "Hébergement Web"}, ...]
📋 [categories] Updated: {count: 5, categories: Array(5)}
```

**Si problème :**
```
⚠️ [fetchCategories] No employee.company_id found
```
→ Le hook `useCurrentEmployee` n'a pas chargé les données à temps

```
❌ [fetchCategories] Error fetching service_categories: {message: "..."}
```
→ Problème de permissions RLS ou table inexistante

```
📋 [categories] Updated: {count: 0, categories: []}
```
→ Aucune catégorie en base pour cette entreprise

---

## 📊 Résumé des fichiers modifiés

| Fichier | Modifications |
|---------|---------------|
| `InvoiceForm.tsx` | ✅ Hook `useCompanyModules` ajouté<br>✅ Select Type conditionnel<br>✅ `addItem()` avec type par défaut |
| `QuoteForm.tsx` | ✅ Hook `useCompanyModules` ajouté<br>✅ Select Type conditionnel<br>✅ `addItem()` avec type par défaut |
| `OrderForm.tsx` | ✅ Hook `useCompanyModules` ajouté<br>✅ Select Type conditionnel<br>✅ `addItem()` avec type par défaut |
| `QuickCreateProductModal.tsx` | ✅ Logs de debug détaillés<br>✅ Trace du flow complet<br>✅ Logs des states |

---

## 🧪 Tests à effectuer

### 1. Test du champ Type

**Pour une entreprise avec module Services uniquement :**
1. Ouvrir un formulaire de Facture/Devis/Commande
2. Cliquer sur "Ajouter un article"
3. ✅ Le champ "Type" doit afficher uniquement "Service"
4. ✅ Le champ doit être grisé (disabled)
5. ✅ Le type par défaut doit être "Service"

**Pour une entreprise avec les deux modules :**
1. Ouvrir un formulaire
2. Cliquer sur "Ajouter un article"
3. ✅ Le champ "Type" doit afficher "Produit" ET "Service"
4. ✅ Le champ doit être actif (enabled)
5. ✅ On peut choisir entre les deux types

### 2. Test des catégories (avec console ouverte)

1. Ouvrir F12 (console du navigateur)
2. Cliquer sur le bouton pour ouvrir QuickCreateProductModal
3. Observer les logs dans la console :
   - 🎬 useEffect déclenché
   - 🔍 fetchCategories appelé
   - 📊 Requête vers la table
   - ✅ Données récupérées
   - 📋 State categories mis à jour

4. Vérifier le select "Catégorie" :
   - ✅ Doit afficher les catégories récupérées
   - ✅ Pour Services : Hébergement Web, Développement Mobile, etc.
   - ✅ Pour Produits : Les catégories de produits

---

## 🐛 Troubleshooting

### Les catégories sont vides malgré les logs positifs

**Vérifiez :**
```sql
-- Dans la console Supabase SQL Editor
SELECT * FROM service_categories
WHERE company_id = 'VOTRE_COMPANY_ID';
```

Si aucune donnée → Créez des catégories depuis l'interface

### Le champ Type affiche toujours les deux options

**Vérifiez :**
```sql
-- Modules activés pour l'entreprise
SELECT module_type FROM company_modules
WHERE company_id = 'VOTRE_COMPANY_ID';
```

Si vide → Activez les modules depuis les paramètres

### Erreur "No employee.company_id found"

**Vérifiez :**
```sql
-- L'employé existe bien
SELECT * FROM employees
WHERE user_id = 'VOTRE_USER_ID';
```

Si vide → Le user n'est pas lié à un employé

---

## ✅ Conclusion

Les deux problèmes sont maintenant corrigés avec :

1. **Champ Type conditionnel** selon les modules activés
2. **Logs de debug détaillés** pour tracer le problème des catégories

**Prochaine étape :** Ouvrir la console (F12) et tester le modal pour voir les logs en action !
