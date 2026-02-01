# 🚨 Fix CORS/CSP - Tidio & Axeptio Bloqués

## ❌ Erreurs Actuelles

```
Access to script at 'https://code.tidio.co/zpksgv9spazmw8vhrpexiuxrjkywglcu.js'
from origin 'https://lengo360.com' has been blocked by CORS policy:
No 'Access-Control-Allow-Origin' header is present on the requested resource.

Access to script at 'https://static.axept.io/sdk.js'
from origin 'https://lengo360.com' has been blocked by CORS policy

[Cloudflare Turnstile] Error: 106010
Note that 'script-src' was not explicitly set, so 'default-src' is used as a fallback.
```

---

## 🎯 Diagnostic

### Ce N'est PAS un Problème de :
- ❌ Code Lengo 360
- ❌ Configuration Tidio
- ❌ Configuration Axeptio
- ❌ Clés API incorrectes

### C'est un Problème de :
- ✅ **Content Security Policy (CSP)** trop restrictive
- ✅ Configuration du serveur / CDN
- ✅ Headers HTTP bloquant les scripts externes

---

## 🔍 Comprendre le Problème

### Qu'est-ce que la CSP ?

La **Content Security Policy** est un header HTTP de sécurité qui contrôle quels scripts peuvent s'exécuter sur votre site.

**Par défaut**, si votre CSP n'autorise pas explicitement les domaines externes, les scripts de :
- Tidio (`code.tidio.co`)
- Axeptio (`static.axept.io`)
- Cloudflare Turnstile (`challenges.cloudflare.com`)

...seront **BLOQUÉS** par le navigateur.

### Pourquoi CORS ?

L'erreur dit "CORS" mais c'est **trompeur**. Les balises `<script src="">` ne sont **PAS** soumises à CORS, elles sont soumises à la **CSP**.

Le navigateur utilise le terme "CORS" mais le vrai problème est la **CSP**.

---

## 🔧 Solutions

### Solution 1 : Configuration Cloudflare (Recommandé si vous utilisez Cloudflare)

#### Étape 1 : Accéder aux Règles

1. Connectez-vous à https://dash.cloudflare.com
2. Sélectionnez le domaine **lengo360.com**
3. Allez dans **Security → Settings**
4. OU **Rules → Transform Rules → Modify Response Header**

#### Étape 2 : Vérifier les Headers Actuels

Cherchez s'il existe déjà un header `Content-Security-Policy`.

Si oui, **modifiez-le**.
Si non, **créez-en un nouveau**.

#### Étape 3 : Configurer la CSP

Ajoutez ou modifiez le header `Content-Security-Policy` avec cette valeur :

```
default-src 'self';
script-src 'self' 'unsafe-inline' 'unsafe-eval' https://code.tidio.co https://static.axept.io https://challenges.cloudflare.com https://widget-v4.tidio.co;
connect-src 'self' https://api-visitor.tidio.co https://static.axept.io https://challenges.cloudflare.com https://*.supabase.co;
frame-src 'self' https://widget-v4.tidio.co https://axeptio.eu;
style-src 'self' 'unsafe-inline';
img-src 'self' data: https:;
font-src 'self' data:;
```

#### Étape 4 : Sauvegarder et Tester

1. Sauvegardez la règle
2. Attendez 2-3 minutes pour la propagation
3. Videz le cache (Ctrl+Shift+R)
4. Testez en navigation privée

---

### Solution 2 : Fichier _headers (Netlify, Cloudflare Pages)

Si vous déployez sur **Netlify** ou **Cloudflare Pages**, utilisez le fichier `_headers` :

#### Fichier Créé : `_headers`

```
/*
  Content-Security-Policy: default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://code.tidio.co https://static.axept.io https://challenges.cloudflare.com https://widget-v4.tidio.co; connect-src 'self' https://api-visitor.tidio.co https://static.axept.io https://challenges.cloudflare.com https://*.supabase.co; frame-src 'self' https://widget-v4.tidio.co https://axeptio.eu; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self' data:;
  X-Frame-Options: SAMEORIGIN
  X-Content-Type-Options: nosniff
  X-XSS-Protection: 1; mode=block
  Referrer-Policy: strict-origin-when-cross-origin
```

**Important** : Ce fichier doit être à la **racine du build** (dossier `dist/` après build).

#### Déploiement

```bash
# Build le projet
npm run build

# Copier _headers dans dist/
cp _headers dist/_headers

# Déployer
# (selon votre méthode de déploiement)
```

---

### Solution 3 : Meta Tag CSP (Déconseillé)

Si vous n'avez **aucun accès** au serveur, vous pouvez ajouter une meta tag dans le HTML.

**Limitation** : Moins sécurisé et moins flexible.

Créer un fichier `index.html` à la racine :

```html
<!DOCTYPE html>
<html lang="fr">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta http-equiv="Content-Security-Policy" content="
      default-src 'self';
      script-src 'self' 'unsafe-inline' 'unsafe-eval' https://code.tidio.co https://static.axept.io https://challenges.cloudflare.com https://widget-v4.tidio.co;
      connect-src 'self' https://api-visitor.tidio.co https://static.axept.io https://challenges.cloudflare.com https://*.supabase.co;
      frame-src 'self' https://widget-v4.tidio.co https://axeptio.eu;
      style-src 'self' 'unsafe-inline';
      img-src 'self' data: https:;
      font-src 'self' data:;
    ">
    <title>Lengo 360</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

---

## 🧪 Vérification

### Test 1 : Headers HTTP

Vérifiez que les headers sont appliqués :

```bash
curl -I https://lengo360.com
```

Cherchez la ligne `Content-Security-Policy:` dans la réponse.

### Test 2 : Console Navigateur

1. Ouvrir F12 → Console
2. Recharger la page
3. **Avant fix** : Erreurs CORS/CSP
4. **Après fix** : Aucune erreur, scripts chargés

### Test 3 : Network Tab

1. Ouvrir F12 → Network
2. Filtrer par "tidio"
3. **Avant fix** : Requêtes bloquées (status: blocked)
4. **Après fix** : Requêtes réussies (status: 200)

---

## 📊 Domaines à Autoriser

### Pour Tidio :
```
script-src:
  - https://code.tidio.co
  - https://widget-v4.tidio.co

connect-src:
  - https://api-visitor.tidio.co

frame-src:
  - https://widget-v4.tidio.co
```

### Pour Axeptio :
```
script-src:
  - https://static.axept.io

connect-src:
  - https://static.axept.io

frame-src:
  - https://axeptio.eu
```

### Pour Cloudflare Turnstile :
```
script-src:
  - https://challenges.cloudflare.com

connect-src:
  - https://challenges.cloudflare.com

frame-src:
  - https://challenges.cloudflare.com
```

### Pour Supabase :
```
connect-src:
  - https://*.supabase.co
```

---

## ⚠️ Important

### Sécurité

La directive `'unsafe-inline'` et `'unsafe-eval'` sont nécessaires pour React et certains packages.

Si vous voulez **augmenter la sécurité** :
1. Utilisez des **nonces** pour les scripts inline
2. Retirez `'unsafe-eval'` si possible
3. Spécifiez les domaines exacts au lieu de wildcards

### Build et Déploiement

Après chaque modification :

```bash
# 1. Build
npm run build

# 2. Si vous utilisez _headers, copiez-le dans dist/
cp _headers dist/_headers

# 3. Déployez
# (selon votre méthode)
```

---

## 🎯 Checklist de Résolution

- [ ] Identifier où est configurée la CSP (Cloudflare ? Netlify ? Vercel ?)
- [ ] Ajouter les domaines Tidio, Axeptio, Turnstile à la CSP
- [ ] Tester avec `curl -I https://lengo360.com`
- [ ] Vérifier que le header CSP contient les bons domaines
- [ ] Vider le cache du navigateur (Ctrl+Shift+R)
- [ ] Tester en navigation privée
- [ ] Vérifier la console : aucune erreur CORS/CSP
- [ ] Vérifier Network : scripts chargés en 200 OK
- [ ] Confirmer que Tidio et Axeptio apparaissent

---

## 💡 Commande de Debug

Copiez-collez dans la console après le fix :

```javascript
console.group('🔍 CSP & Scripts Debug');

// 1. Vérifier les scripts
const tidioScript = document.querySelector('script[src*="tidio.co"]');
const axeptioScript = document.querySelector('script[src*="axept.io"]');

console.log('Tidio Script:', tidioScript ? '✅ Loaded' : '❌ Blocked');
console.log('Axeptio Script:', axeptioScript ? '✅ Loaded' : '❌ Blocked');

// 2. Vérifier les objets globaux
console.log('window.tidioChat:', window.tidioChat ? '✅ Present' : '❌ Missing');
console.log('window.axeptioSettings:', window.axeptioSettings ? '✅ Present' : '❌ Missing');

// 3. Vérifier les widgets
const tidioWidget = document.getElementById('tidio-chat');
const axeptioOverlay = document.getElementById('axeptio_overlay');

console.log('Tidio Widget:', tidioWidget ? '✅ Present' : '❌ Missing');
console.log('Axeptio Overlay:', axeptioOverlay ? '✅ Present' : '❌ Missing');

console.groupEnd();
```

**Résultat attendu après fix** : Tout en ✅

---

## 📞 Support

### Cloudflare
- Documentation CSP : https://developers.cloudflare.com/workers/examples/security-headers/
- Support : https://support.cloudflare.com

### Tidio
- Documentation : https://help.tidio.com
- Support : support@tidio.net

### Axeptio
- Documentation : https://developers.axeptio.eu
- Support : support@axeptio.eu

---

**Date** : 26 Janvier 2026
**Statut** : 🔧 CSP à configurer côté serveur/Cloudflare
**Fichier** : `_headers` créé pour déploiement
