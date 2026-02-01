# ✅ Widgets Tidio et Axeptio - Guide complet avec correction CSP

**Date mise à jour:** 22 janvier 2026
**Problème résolu:** Content Security Policy bloquant les scripts

---

## 🚨 Problème identifié et résolu

### Erreurs constatées dans la console

```
Loading the script 'https://code.tidio.co/zpksgv9spazmw8vhrpexiuxrjkywglcu.js'
violates the following Content Security Policy directive:
"script-src 'self' 'unsafe-inline' 'unsafe-eval' https://challenges.cloudflare.com"
```

```
Loading the script 'https://static.axept.io/sdk.js'
violates the following Content Security Policy directive:
"script-src 'self' 'unsafe-inline' 'unsafe-eval' https://challenges.cloudflare.com"
```

### Cause racine

La **Content Security Policy (CSP)** était définie dans **`index.html`** (ligne 45) avec une directive très restrictive qui bloquait tous les domaines externes sauf Cloudflare.

---

## ✅ Solution appliquée

### Fichier `index.html` corrigé (LIGNE 45)

**❌ AVANT (restrictif) :**
```html
<meta http-equiv="Content-Security-Policy"
  content="script-src 'self' 'unsafe-inline' 'unsafe-eval' https://challenges.cloudflare.com; ...">
```

**✅ APRÈS (avec Tidio et Axeptio autorisés) :**
```html
<meta http-equiv="Content-Security-Policy"
  content="script-src 'self' 'unsafe-inline' 'unsafe-eval'
    https://challenges.cloudflare.com
    https://static.cloudflareinsights.com
    https://code.tidio.co
    https://*.tidio.co
    https://static.axept.io
    https://*.axept.io;
  ...">
```

### Domaines ajoutés aux directives CSP

| Directive | Domaines ajoutés |
|-----------|------------------|
| `script-src` | `https://code.tidio.co` `https://*.tidio.co` `https://static.axept.io` `https://*.axept.io` |
| `style-src` | `https://*.tidio.co` |
| `font-src` | `https://*.tidio.co` |
| `connect-src` | `https://*.tidio.co` `wss://*.tidio.co` `https://*.axept.io` |
| `frame-src` | `https://*.tidio.co` `https://*.axept.io` |
| `child-src` | `https://*.tidio.co` |

---

## 🚀 Déploiement

### Fichiers CRITIQUES à transférer

```
dist/index.html          ← ESSENTIEL (contient la CSP corrigée)
dist/assets/*            ← Fichiers JavaScript et CSS mis à jour
.htaccess                ← CSP serveur (recommandé)
public/diagnostic-tidio.html ← Page de diagnostic
public/test-tidio.html   ← Page de test simple
```

### Commandes de déploiement

```bash
# Transférer le dossier dist complet
rsync -avz dist/ user@lengo360.com:/var/www/lengo360/

# Transférer le .htaccess
rsync -avz .htaccess user@lengo360.com:/var/www/lengo360/

# Transférer les pages de test
rsync -avz public/diagnostic-tidio.html user@lengo360.com:/var/www/lengo360/public/
rsync -avz public/test-tidio.html user@lengo360.com:/var/www/lengo360/public/
```

---

## 🧪 Tests après déploiement

### Étape 1 : Vider TOUS les caches

**Cache serveur :**
- Cloudflare : "Caching" → "Purge Everything"
- Apache : `sudo systemctl restart apache2`
- CDN : Invalider le cache

**Cache navigateur :**
```
Ctrl + Shift + Delete (Windows/Linux)
Cmd + Shift + Delete (Mac)
```

### Étape 2 : Page de diagnostic

```
https://lengo360.com/diagnostic-tidio.html
```

Cette page va :
- ✅ Vérifier la CSP actuelle
- ✅ Tester le chargement des scripts
- ✅ Détecter les widgets dans le DOM
- ✅ Générer un rapport complet

### Étape 3 : Console du navigateur (F12)

**Ce que vous DEVEZ voir :**
```javascript
✅ Tidio script loaded successfully
✅ Axeptio script loaded successfully
```

**Ce que vous NE DEVEZ PLUS voir :**
```javascript
❌ violates the following Content Security Policy directive
```

### Étape 4 : Test visuel

Visitez : `https://lengo360.com`

**Résultat attendu :**
- Widget Tidio visible en **bas à gauche** (2-3 secondes)
- Bannière Axeptio visible en **bas à droite**

---

## 🔧 Configuration des widgets

### 1. Tidio Chat

#### Obtenir la clé publique

1. Créez un compte sur [tidio.com](https://www.tidio.com)
2. Settings → Channels → Live Chat
3. **Activez le widget** (toggle VERT)
4. Copiez le code d'installation :
   ```html
   <script src="//code.tidio.co/VOTRE_CLE.js" async></script>
   ```
5. Extrayez la clé (entre `tidio.co/` et `.js`)

**Clé actuelle configurée :**
```
zpksgv9spazmw8vhrpexiuxrjkywglcu
```

#### Configuration dans Lengo360

1. Portail Admin → Paramètres → Plateforme
2. Onglet **Communication** → Sous-onglet **Widgets**
3. Collez la clé dans le champ **Tidio Chat**
4. Sauvegardez

#### Important pour Tidio

⚠️ **Le widget doit être ACTIVÉ dans votre compte Tidio** :
- Allez sur https://www.tidio.com/panel
- Settings → Channels → Live Chat
- Toggle en VERT (activé)
- "Show on all pages" coché
- Ajoutez `lengo360.com` aux domaines autorisés

### 2. Axeptio Cookies

#### Obtenir l'ID client

1. Créez un compte sur [admin.axeptio.eu](https://admin.axeptio.eu)
2. Créez ou sélectionnez votre projet
3. Allez dans **Intégration**
4. Copiez le **clientId**

**ID actuel configuré :**
```
696f9909d36f2062d16451e2
```

#### Configuration dans Lengo360

1. Portail Admin → Paramètres → Plateforme
2. Onglet **Communication** → Sous-onglet **Widgets**
3. Collez l'ID dans le champ **Axeptio Cookies**
4. Sauvegardez

---

## 🔍 Vérifications techniques

### Vérifier la CSP active

```javascript
// Dans la console du navigateur (F12)
document.querySelector('meta[http-equiv="Content-Security-Policy"]').content
```

Vous devez voir `https://code.tidio.co` et `https://static.axept.io` dans la directive `script-src`.

### Vérifier le chargement des widgets

```javascript
// Tidio chargé ?
window.tidioChatApi
// Devrait afficher un objet (pas "undefined")

// Axeptio chargé ?
window.axeptioSettings
// Devrait afficher un objet (pas "undefined")
```

---

## ⚠️ Dépannage

### Problème 1 : Erreurs CSP persistent

**Cause :** Le fichier `dist/index.html` n'a pas été transféré sur le serveur

**Solution :**
1. Vérifiez que `dist/index.html` est bien sur le serveur
2. Vérifiez la date de modification du fichier
3. Videz le cache serveur ET navigateur
4. Testez en navigation privée (Ctrl+Shift+N)

### Problème 2 : Script chargé mais widget invisible

**Cause :** Widget non activé dans votre compte Tidio

**Solution :**
1. Connectez-vous à https://www.tidio.com/panel
2. Settings → Channels → Live Chat
3. **Activez le toggle** (doit être VERT)
4. Choisissez "Show on all pages"
5. Ajoutez `lengo360.com` aux domaines autorisés
6. Sauvegardez et attendez 2-3 minutes

### Problème 3 : Cloudflare écrase la CSP

**Cause :** Cloudflare applique ses propres règles CSP

**Solution :**
1. Connectez-vous à Cloudflare
2. Security → Page Rules
3. Vérifiez qu'aucune règle ne modifie les headers CSP
4. Si oui, ajoutez les domaines Tidio et Axeptio dans la règle

### Problème 4 : Cache navigateur persistant

**Solution :**
1. Videz complètement le cache (Ctrl+Shift+Delete)
2. Cochez TOUTES les options (cache, cookies, données)
3. Testez en navigation privée
4. Testez sur un autre navigateur

---

## 📁 Fichiers modifiés dans le projet

### Corrections CSP
- `index.html` (ligne 45) - Meta tag CSP ← **CRUCIAL**
- `.htaccess` (ligne 43) - Header CSP Apache

### Composants
- `src/components/landing/Widgets.tsx` - Chargement des scripts
- `src/pages/Landing.tsx` - Page d'accueil
- `src/pages/Contact.tsx` - Page de contact
- `src/pages/About.tsx` - À propos
- `src/pages/Services.tsx` - Services
- `src/pages/Tarifs.tsx` - Tarifs
- `src/pages/Blog.tsx` - Blog
- `src/pages/BlogDetail.tsx` - Article de blog
- `src/pages/LegalNotice.tsx` - Mentions légales
- `src/pages/PrivacyPolicy.tsx` - Politique de confidentialité

### Pages de diagnostic
- `public/diagnostic-tidio.html` - Diagnostic complet
- `public/test-tidio.html` - Test simple

### Documentation
- `TIDIO-PROBLEME-RESOLU.md` - Résolution du problème
- `ACTIVER-TIDIO-GUIDE.md` - Guide d'activation Tidio

---

## 📊 Configuration actuelle

### Informations Tidio
- Clé publique : `zpksgv9spazmw8vhrpexiuxrjkywglcu`
- URL du script : `https://code.tidio.co/zpksgv9spazmw8vhrpexiuxrjkywglcu.js`
- Position : Bas à gauche
- Panneau : https://www.tidio.com/panel

### Informations Axeptio
- ID client : `696f9909d36f2062d16451e2`
- URL du script : `https://static.axept.io/sdk.js`
- Position : Bas à droite
- Panneau : https://admin.axeptio.eu

---

## 📝 Checklist de déploiement final

- [ ] Fichier `dist/index.html` transféré (CRITIQUE)
- [ ] Fichiers `dist/assets/*` transférés
- [ ] Fichier `.htaccess` transféré
- [ ] Pages de diagnostic transférées
- [ ] Cache Cloudflare purgé (si applicable)
- [ ] Cache Apache redémarré
- [ ] Cache navigateur vidé
- [ ] Test sur `diagnostic-tidio.html` OK
- [ ] Console sans erreurs CSP
- [ ] Widget Tidio activé dans le panneau
- [ ] Widget Tidio visible sur le site
- [ ] Bannière Axeptio visible
- [ ] Test en navigation privée OK
- [ ] Test sur mobile OK
- [ ] Test sur plusieurs navigateurs OK

---

## 🎯 Résumé de la solution

**Le problème était dans `index.html`, pas dans `.htaccess` !**

1. ✅ CSP restrictive dans `index.html` (ligne 45) bloquait TOUT
2. ✅ Ajout des domaines `*.tidio.co` et `*.axept.io` à toutes les directives
3. ✅ Rebuild avec `npm run build` pour mettre à jour `dist/index.html`
4. ✅ Transfert de `dist/index.html` sur le serveur
5. ✅ Vidage de tous les caches (serveur + navigateur)
6. ✅ Activation du widget dans le panneau Tidio
7. ✅ Test avec `diagnostic-tidio.html`

---

## 📞 Support

**Tidio :**
- Documentation : https://www.tidio.com/docs
- Support : https://www.tidio.com/support
- Email : support@tidio.com

**Axeptio :**
- Documentation : https://developers.axept.io
- Support : https://www.axeptio.eu/support
- Email : support@axeptio.eu

**Lengo360 :**
- Portail : https://lengo360.com/portal-admin
- Support : Via le système de tickets VIP

---

## 🎉 Résultat final

Après avoir suivi toutes les étapes :

✅ **CSP corrigée** - Scripts autorisés
✅ **Widget Tidio** - Chat en direct fonctionnel
✅ **Widget Axeptio** - Gestion des cookies RGPD
✅ **Conformité légale** - Respect du RGPD
✅ **Support client** - Temps réel
✅ **Expérience utilisateur** - Optimale

Les deux widgets coexistent harmonieusement sur le site vitrine sans conflit, chevauchement ni erreur CSP !
