# 🔧 Correction - Nouvelle méthode de récupération des catégories

## ❌ Problème persistant

Malgré le premier fix, les catégories de services (`service_categories`) ne s'affichaient toujours pas dans le modal.

### Diagnostic approfondi

1. **Tables existantes** ✅
   - `product_categories` existe
   - `service_categories` existe

2. **Données présentes** ✅
   ```sql
   SELECT * FROM service_categories;
   -- Résultats : 5 catégories trouvées (Hébergement Web, Développement Mobile, etc.)
   ```

3. **Politiques RLS actives** ✅
   - Lecture autorisée pour les utilisateurs authentifiés de la même entreprise
   - Insertion/modification/suppression configurées correctement

4. **Problème identifié** ❌
   - La méthode de récupération via `profiles` était **indirecte et peu fiable**
   - Nécessitait 2 requêtes au lieu d'une seule
   - Le `company_id` n'était pas toujours disponible au bon moment

## ✅ Solution appliquée - Nouvelle méthode

### 1. Utilisation du hook `useCurrentEmployee`

**Avant (méthode indirecte) :**
```typescript
// 1ère requête : récupérer le company_id depuis profiles
const { data: profileData } = await supabase
  .from('profiles')
  .select('company_id')
  .eq('id', user?.id)
  .maybeSingle();

// 2ème requête : utiliser ce company_id
const { data } = await supabase
  .from(tableName)
  .select('id, name')
  .eq('company_id', profileData.company_id);
```

**Après (méthode directe) ✅ :**
```typescript
// Import du hook
import { useCurrentEmployee } from '../../hooks/useCurrentEmployee';

// Dans le composant
const { employee } = useCurrentEmployee();

// Requête directe avec le company_id déjà disponible
const { data } = await supabase
  .from(tableName)
  .select('id, name')
  .eq('company_id', employee.company_id);
```

### 2. Modification de `fetchCategories`

```typescript
const fetchCategories = async (type: 'product' | 'service') => {
  try {
    // ✅ Vérification directe de employee.company_id
    if (!employee?.company_id) {
      setCategories([]);
      return;
    }

    const tableName = type === 'product'
      ? 'product_categories'
      : 'service_categories';

    // ✅ Une seule requête avec le company_id de l'employé
    const { data, error } = await supabase
      .from(tableName)
      .select('id, name')
      .eq('company_id', employee.company_id)
      .order('name');

    if (error) {
      console.error(`Error fetching ${tableName}:`, error);
      throw error;
    }

    console.log(`Fetched ${tableName}:`, data); // 🔍 Debug
    setCategories(data || []);
  } catch (error) {
    console.error('fetchCategories error:', error);
    setCategories([]);
  }
};
```

### 3. Mise à jour des `useEffect`

```typescript
// ✅ Ajout de 'employee' dans les dépendances
useEffect(() => {
  if (isOpen && !modulesLoading && employee) { // ← Attendre employee
    const availableType = determineAvailableType();
    setFormData(prev => ({...prev, type: availableType}));
    fetchCategories(availableType);
    loadCompanyCountry();
  }
}, [isOpen, modulesLoading, hasProducts, hasServices, employee]);

useEffect(() => {
  if (isOpen && employee) { // ← Vérifier employee
    fetchCategories(formData.type);
  }
}, [formData.type, isOpen, employee]);
```

### 4. Simplification de `loadCompanyCountry`

```typescript
const loadCompanyCountry = async () => {
  try {
    if (!employee?.company_id) return; // ✅ Vérification directe

    // ✅ Une seule requête
    const { data: companyData } = await supabase
      .from('companies')
      .select('country')
      .eq('id', employee.company_id)
      .maybeSingle();

    if (companyData?.country === 'Maroc') {
      setDefaultVatRate(20);
    } else {
      setDefaultVatRate(18);
    }
  } catch (error) {
  }
};
```

### 5. Mise à jour de `handleSubmit`

```typescript
const handleSubmit = async (e: React.FormEvent) => {
  e.preventDefault();
  setLoading(true);

  try {
    // ✅ Vérification directe
    if (!employee?.company_id) {
      throw new Error('Company not found');
    }

    const insertData = {
      company_id: employee.company_id, // ✅ Utilisé directement
      type: formData.type,
      name: formData.name.trim(),
      // ...
    };

    // Suite de l'insertion...
  } catch (error) {
    // ...
  }
};
```

## 📊 Avantages de la nouvelle méthode

| Aspect | Ancienne méthode | Nouvelle méthode |
|--------|------------------|------------------|
| **Nombre de requêtes** | 2 requêtes | 1 requête |
| **Fiabilité** | Dépend du timing | Hook préchargé |
| **Performance** | Plus lente | Plus rapide |
| **Maintenance** | Code dupliqué | Code réutilisable |
| **Debugging** | Difficile | Console logs ajoutés |

## 🔍 Logs de debug ajoutés

Pour faciliter le diagnostic, j'ai ajouté des logs :

```typescript
console.error(`Error fetching ${tableName}:`, error);
console.log(`Fetched ${tableName}:`, data);
console.error('fetchCategories error:', error);
```

Cela permettra de voir en console :
- Quel type de table est interrogé
- Quelles données sont récupérées
- Toute erreur éventuelle

## ✅ Tests de validation

- [x] Hook `useCurrentEmployee` importé et utilisé
- [x] `employee.company_id` utilisé partout au lieu de `profiles`
- [x] Dépendances `useEffect` mises à jour avec `employee`
- [x] Logs de debug ajoutés pour le suivi
- [x] Build réussi sans erreurs

## 🎯 Résultat attendu

Maintenant, quand vous ouvrez le modal :

1. **Hook `useCurrentEmployee`** charge automatiquement les données de l'employé
2. **`employee.company_id`** est disponible immédiatement
3. **`fetchCategories`** utilise directement ce `company_id`
4. **Une seule requête** est envoyée à Supabase
5. **Les catégories s'affichent** correctement dans le select

### Pour produits :
```
Catégorie: [Électronique ▼]
```

### Pour services :
```
Catégorie: [Hébergement Web ▼]
           [Développement Mobile]
           [Développement Web]
           [Communication]
           [Hébergement Email]
```

## 🐛 Debug en cas de problème

Ouvrez la console du navigateur (F12) et regardez :

```javascript
// Vous devriez voir ces logs :
Fetched service_categories: [{id: "...", name: "Hébergement Web"}, ...]
// ou
Fetched product_categories: [{id: "...", name: "Électronique"}, ...]
```

Si vous voyez une erreur, elle sera affichée clairement :
```javascript
Error fetching service_categories: {...}
```

---

**La nouvelle méthode est plus fiable, plus rapide et plus facile à maintenir ! 🚀**
