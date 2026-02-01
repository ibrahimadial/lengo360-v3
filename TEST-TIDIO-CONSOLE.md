# 🧪 Guide de Test Console - Tidio & Axeptio

## 🎯 Objectif

Diagnostiquer pourquoi le message **"Vérification de l'activation du widget"** apparaît.

---

## 📋 Étapes de Test

### 1. Ouvrir la Console

1. Sur le site (lengo360.com ou localhost)
2. Appuyez sur **F12** (ou Ctrl+Shift+I)
3. Allez sur l'onglet **Console**
4. Rechargez la page (**F5**)

---

### 2. Vérifier les Logs de Chargement

Vous devriez voir ces messages :

```
✅ [Widgets] Loading Tidio with key: zpksgv9spazmw8vhrpexiuxrjkywglcu
✅ [Widgets] Tidio script loaded successfully
✅ [Widgets] Loading Axeptio with ID: 696f9909d36f2062d16451e2
✅ [Widgets] Axeptio script loaded successfully
```

**Si vous voyez ces messages** : Le script se charge correctement ✅

**Si vous voyez des erreurs** : Notez le message d'erreur exactement ❌

---

### 3. Vérifier le Script dans le DOM

Dans la console, tapez :

```javascript
document.querySelector('script[src*="tidio.co"]')
```

**Résultat attendu** :
```html
<script src="https://code.tidio.co/zpksgv9spazmw8vhrpexiuxrjkywglcu.js" async="" type="text/javascript" crossorigin="anonymous">
```

**Si null** : Le script ne se charge pas ❌

---

### 4. Vérifier l'Objet Tidio

Dans la console, tapez :

```javascript
window.tidioChat
```

**Résultat attendu** :
```javascript
Object { ... }  // Un objet avec des méthodes
```

**Si undefined** : Tidio ne s'initialise pas ❌

---

### 5. Vérifier le Widget dans le DOM

Dans la console, tapez :

```javascript
document.getElementById('tidio-chat')
```

**Résultat attendu** :
```html
<div id="tidio-chat" data-tidio-loaded="true">...</div>
```

**Si null** : Le widget ne s'affiche pas ❌

---

### 6. Vérifier les iFrames Tidio

Dans la console, tapez :

```javascript
document.querySelectorAll('iframe[id*="tidio"]').length
```

**Résultat attendu** : Un nombre > 0 (ex: 2 ou 3)

**Si 0** : Aucune iframe Tidio n'est créée ❌

---

### 7. Vérifier le Statut du Widget

Dans la console, tapez :

```javascript
window.tidioChatApi?.display
```

**Résultat attendu** :
```javascript
true   // Widget visible
false  // Widget masqué
```

---

### 8. Vérifier les Requêtes Réseau

1. Allez sur l'onglet **Network**
2. Filtrez par **"tidio"**
3. Rechargez la page
4. Vérifiez les statuts :

```
✅ 200 OK - code.tidio.co/zpksgv9spazmw8vhrpexiuxrjkywglcu.js
✅ 200 OK - widget-v4.tidio.co/...
✅ 200 OK - api-visitor.tidio.co/...
```

**Si 403/404/500** : Problème de chargement ❌

---

## 🔍 Interprétation des Résultats

### Scénario 1 : Tout se Charge mais Message "Vérification"

```
✅ Scripts chargés
✅ window.tidioChat existe
✅ iframe créées
❌ Message "Vérification de l'activation du widget"
```

**Cause** : Widget désactivé dans le panneau Tidio

**Solution** : Aller sur https://www.tidio.com/panel/settings/channels et activer le Live Chat

---

### Scénario 2 : Scripts Ne Se Chargent Pas

```
❌ Pas de log [Widgets] Loading Tidio
❌ Script non présent dans le DOM
```

**Cause** : Problème de chargement du composant

**Solution** :
1. Vérifier que vous êtes sur le nouveau build
2. Vider le cache (Ctrl+Shift+R)
3. Vérifier que `shouldLoadWidgets` est true

---

### Scénario 3 : Scripts Chargés mais Widget Invisible

```
✅ Scripts chargés
❌ Pas d'iframe
❌ Widget non visible
```

**Cause** : Erreur d'initialisation Tidio

**Solution** :
1. Vérifier la console pour erreurs JavaScript
2. Vérifier que le domaine est autorisé dans Tidio
3. Tester en navigation privée

---

### Scénario 4 : Erreurs CSP

```
❌ Refused to load script from 'https://code.tidio.co/...'
❌ Content Security Policy
```

**Cause** : CSP bloque Tidio

**Solution** : Vérifier le fichier `index.html` et la CSP

---

## 🧪 Commandes de Debug Complètes

Copiez-collez tout ça dans la console :

```javascript
console.group('🔍 Tidio Debug Report');

// 1. Widgets logs
console.log('1. Check logs above for [Widgets] messages');

// 2. Script présent
const script = document.querySelector('script[src*="tidio.co"]');
console.log('2. Script:', script ? '✅ Present' : '❌ Missing', script?.src);

// 3. Objet Tidio
console.log('3. window.tidioChat:', window.tidioChat ? '✅ Loaded' : '❌ Not loaded');

// 4. Widget DOM
const widget = document.getElementById('tidio-chat');
console.log('4. Widget DOM:', widget ? '✅ Present' : '❌ Missing');

// 5. iFrames
const iframes = document.querySelectorAll('iframe[id*="tidio"]');
console.log('5. Tidio iFrames:', iframes.length);

// 6. Display status
console.log('6. Display:', window.tidioChatApi?.display);

// 7. Axeptio
const axeptioScript = document.querySelector('script[src*="axept.io"]');
console.log('7. Axeptio Script:', axeptioScript ? '✅ Present' : '❌ Missing');
console.log('8. Axeptio Settings:', window.axeptioSettings);

console.groupEnd();
```

---

## 📸 Capture d'Écran Recommandée

1. **Console** avec tous les logs
2. **Network** tab filtré par "tidio"
3. **Elements** tab montrant `<div id="tidio-chat">`
4. **Panneau Tidio** : Settings → Channels → Live Chat

---

## 🎯 Résultat Attendu

Si tout fonctionne correctement :

```
✅ [Widgets] Loading Tidio with key: zpksgv9spazmw8...
✅ [Widgets] Tidio script loaded successfully
✅ Script présent dans le DOM
✅ window.tidioChat est un objet
✅ Widget <div id="tidio-chat"> présent
✅ 2-3 iframes Tidio présentes
✅ Network: tous les fichiers en 200 OK
✅ Widget visible en bas à droite
```

**Si vous voyez tout ça mais le message "Vérification" persiste** :
👉 C'est un réglage Tidio, allez dans votre panneau Tidio et activez le Live Chat !

---

**Date** : 26 Janvier 2026
**Build** : ✅ Avec logs de debug
