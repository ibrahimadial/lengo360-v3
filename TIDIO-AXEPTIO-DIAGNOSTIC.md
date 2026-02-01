# 🔍 Diagnostic Tidio & Axeptio

## ✅ Vérifications Effectuées

### 1. Base de Données
**Statut** : ✅ OK

Les clés sont bien présentes dans `platform_settings` :
- **Tidio** : `zpksgv9spazmw8vhrpexiuxrjkywglcu`
- **Axeptio** : `696f9909d36f2062d16451e2`

```sql
SELECT tidio_public_key, axeptio_client_id FROM platform_settings;
```

---

### 2. RLS (Row Level Security)
**Statut** : ✅ OK

La politique permet la lecture publique :
```sql
CREATE POLICY "Anyone can read platform settings"
  ON platform_settings FOR SELECT
  TO public
  USING (true);
```

Migration : `20260120145900_fix_platform_settings_rls_conflicts.sql`

---

### 3. Content Security Policy (CSP)
**Statut** : ✅ OK

Les domaines Tidio et Axeptio sont autorisés dans `index.html` :
- ✅ `script-src` : `https://code.tidio.co`, `https://*.tidio.co`, `https://static.axept.io`, `https://*.axept.io`
- ✅ `connect-src` : `https://*.tidio.co`, `wss://*.tidio.co`, `https://*.axept.io`
- ✅ `frame-src` : `https://*.tidio.co`, `https://*.axept.io`
- ✅ `style-src` : `https://*.tidio.co`
- ✅ `child-src` : `https://*.tidio.co`

---

### 4. Composant Widgets
**Statut** : ⚠️ PROBLÈME IDENTIFIÉ

Le composant `Widgets.tsx` charge correctement les scripts :
```typescript
// Tidio
<script src="https://code.tidio.co/{tidioKey}.js" />

// Axeptio
window.axeptioSettings = { clientId: axeptioId, cookiesVersion: "lengo360-fr" };
<script src="https://static.axept.io/sdk.js" />
```

**MAIS** : Le composant n'est chargé que sur les pages publiques :
- ✅ Landing
- ✅ About
- ✅ Blog
- ✅ Contact
- ✅ Services
- ✅ Tarifs
- ✅ Legal Notice
- ✅ Privacy Policy

**❌ Pas chargé sur** :
- Dashboard
- Profile
- Workspace
- Autres pages de l'app

---

## 🐛 Problème Identifié

### Cause Principale

Le composant `Widgets` n'est **pas chargé globalement** dans `App.tsx`.

Il est seulement importé et utilisé dans chaque page publique individuellement.

### Impact

- ✅ Les widgets fonctionnent sur les pages publiques (Landing, About, Contact, etc.)
- ❌ Les widgets ne fonctionnent PAS sur les pages de l'application (Dashboard, Profile, etc.)
- ❌ Si l'utilisateur navigue directement vers `/dashboard`, aucun widget ne se charge

---

## 🔧 Solution

### Option 1 : Charger Globalement (Recommandé)

Importer `Widgets` dans `App.tsx` pour qu'il soit chargé sur toutes les pages :

```typescript
// src/App.tsx
import Widgets from './components/landing/Widgets';

function App() {
  return (
    <AuthProvider>
      <NotificationProvider>
        <Widgets /> {/* Charge globalement */}
        <Router />
      </NotificationProvider>
    </AuthProvider>
  );
}
```

**Avantages** :
- ✅ Fonctionne sur toutes les pages
- ✅ Un seul chargement des scripts
- ✅ Pas besoin de modifier chaque page

---

### Option 2 : Charger Conditionnellement

Charger seulement sur certains domaines :

```typescript
// src/App.tsx
import Widgets from './components/landing/Widgets';

function App() {
  const shouldLoadWidgets = !window.location.hostname.includes('portal');

  return (
    <AuthProvider>
      <NotificationProvider>
        {shouldLoadWidgets && <Widgets />}
        <Router />
      </NotificationProvider>
    </AuthProvider>
  );
}
```

**Avantages** :
- ✅ Contrôle précis
- ✅ Évite de charger sur le Portal Admin
- ✅ Réduit les requêtes inutiles

---

### Option 3 : Configuration par Domaine

Créer un système de configuration par domaine :

```typescript
const WIDGET_CONFIG = {
  'lengo360.com': { tidio: true, axeptio: true },
  'app.lengo360.com': { tidio: true, axeptio: false },
  'portal.lengo360.com': { tidio: false, axeptio: false }
};
```

---

## 📋 Checklist de Correction

- [ ] Importer `Widgets` dans `App.tsx`
- [ ] Placer `<Widgets />` au bon endroit
- [ ] Vérifier que les scripts se chargent
- [ ] Tester sur toutes les pages
- [ ] Vérifier la console pour les erreurs
- [ ] Tester en production

---

## 🧪 Tests à Effectuer

### 1. Page Landing
```
1. Aller sur https://lengo360.com
2. Ouvrir la console (F12)
3. Vérifier que les scripts Tidio et Axeptio sont chargés
4. Vérifier que le chat Tidio apparaît en bas à droite
5. Vérifier que le widget Axeptio apparaît (cookies)
```

### 2. Page Dashboard
```
1. Se connecter et aller sur /dashboard
2. Vérifier que les widgets apparaissent
```

### 3. Console Browser
```
1. Ouvrir la console
2. Taper : window.tidioChat
3. Devrait retourner un objet (pas undefined)
4. Taper : window.axeptioSettings
5. Devrait retourner { clientId: "...", cookiesVersion: "..." }
```

---

## 🔍 Commandes de Diagnostic

### Vérifier les Scripts Chargés

```javascript
// Dans la console browser
console.log('Tidio script:', document.querySelector('script[src*="tidio.co"]'));
console.log('Axeptio script:', document.querySelector('script[src*="axept.io"]'));
console.log('Tidio widget:', document.getElementById('tidio-chat'));
console.log('Axeptio settings:', window.axeptioSettings);
```

### Vérifier les Requêtes Réseau

```
1. Ouvrir DevTools (F12)
2. Onglet Network
3. Filtrer par "tidio" et "axept"
4. Vérifier que les scripts sont chargés avec status 200
```

---

## 📊 Résumé

| Composant | Statut Actuel | Action Requise |
|-----------|---------------|----------------|
| Base de données | ✅ OK | Aucune |
| RLS Policies | ✅ OK | Aucune |
| CSP Headers | ✅ OK | Aucune |
| Composant Widgets | ⚠️ Partiel | Import global |
| Pages publiques | ✅ OK | Aucune |
| Pages app | ❌ NOK | Ajout widgets |

---

## 🎯 Prochaine Étape

**Importer Widgets globalement dans App.tsx** pour que Tidio et Axeptio fonctionnent sur toutes les pages.

---

**Date** : 26 Janvier 2026
**Statut** : 🔧 Correction requise
