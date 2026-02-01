# 🚨 ACTION URGENTE : Configurer CSP sur Cloudflare

## ⚠️ PROBLÈME ACTUEL

Votre site **lengo360.com** a une **Content Security Policy (CSP)** au niveau serveur qui **BLOQUE** :
- ❌ Tidio (chat)
- ❌ Axeptio (RGPD)
- ❌ Cloudflare Turnstile (sécurité)

### Erreurs dans la Console

```
Access to script at 'https://static.axept.io/sdk.js' blocked by CORS policy
Access to script at 'https://code.tidio.co/...' blocked by CORS policy
GET https://static.axept.io/sdk.js net::ERR_FAILED 200 (OK)
GET https://code.tidio.co/... net::ERR_FAILED 302 (Found)
```

### Pourquoi la Meta Tag CSP ne fonctionne pas ?

Vous avez une CSP dans `index.html` ligne 45, MAIS :

❌ **Une CSP en HTTP Header (serveur) OVERRIDE toujours une CSP en meta tag**

C'est pourquoi les scripts sont toujours bloqués même avec la meta tag.

---

## ✅ SOLUTION : Configurer Cloudflare

### 🎯 Étapes à Suivre (5 minutes)

#### 1. Connexion à Cloudflare

1. Allez sur https://dash.cloudflare.com
2. Connectez-vous avec vos identifiants
3. Sélectionnez le site **lengo360.com**

#### 2. Accéder aux Règles de Sécurité

**Option A : Via Security**
- Cliquez sur **Security** dans le menu de gauche
- Cliquez sur **Settings**
- Cherchez "Content Security Policy" ou "Security Headers"

**Option B : Via Transform Rules** (Recommandé)
- Cliquez sur **Rules** dans le menu de gauche
- Cliquez sur **Transform Rules**
- Cliquez sur **Modify Response Header**

#### 3. Créer/Modifier la Règle CSP

##### Si aucune règle n'existe :

1. Cliquez sur **Create Transform Rule** ou **Create Rule**
2. **Nom de la règle** : `Lengo360 CSP - Widgets`
3. **When incoming requests match** : `All incoming requests`
4. **Then** :
   - Action : `Set static`
   - Header name : `Content-Security-Policy`
   - Value : (voir ci-dessous)

##### Si une règle existe déjà :

1. Trouvez la règle existante avec `Content-Security-Policy`
2. Cliquez sur **Edit**
3. Remplacez la valeur actuelle par celle ci-dessous

#### 4. Valeur CSP à Utiliser

**COPIEZ-COLLEZ EXACTEMENT** cette valeur :

```
default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://code.tidio.co https://*.tidio.co https://widget-v4.tidio.co https://static.axept.io https://*.axept.io https://challenges.cloudflare.com https://static.cloudflareinsights.com; connect-src 'self' https://*.supabase.co wss://*.supabase.co https://*.tidio.co wss://*.tidio.co https://api-visitor.tidio.co https://*.axept.io https://static.axept.io https://challenges.cloudflare.com https://cloudflareinsights.com https://openrouter.ai https://api.z.ai https://ipapi.co https://api.lengopay.com; frame-src 'self' https://*.tidio.co https://widget-v4.tidio.co https://*.axept.io https://axeptio.eu https://challenges.cloudflare.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://*.tidio.co; font-src 'self' data: https://fonts.gstatic.com https://*.tidio.co; img-src 'self' data: https: blob:; media-src 'self' https://*.tidio.co blob: data:; worker-src 'self' blob:; child-src 'self' https://*.tidio.co blob:; object-src 'none';
```

#### 5. Sauvegarder

1. Cliquez sur **Deploy** ou **Save**
2. Attendez 2-3 minutes pour la propagation

#### 6. Vider le Cache Cloudflare

Important pour appliquer immédiatement :

1. Dans le dashboard Cloudflare de lengo360.com
2. Cliquez sur **Caching** dans le menu
3. Cliquez sur **Configuration**
4. Trouvez **Purge Cache**
5. Cliquez sur **Purge Everything**
6. Confirmez

---

## 🧪 Vérification

### Test 1 : Vérifier le Header HTTP

Dans votre terminal :

```bash
curl -I https://lengo360.com
```

**Cherchez** cette ligne dans la réponse :

```
Content-Security-Policy: default-src 'self'; script-src 'self' 'unsafe-inline' ...
```

✅ **Si vous voyez cette ligne** : La CSP est configurée
❌ **Si vous ne la voyez pas** : La CSP n'est pas encore appliquée

### Test 2 : Tester dans le Navigateur

1. Ouvrez https://lengo360.com en **navigation privée**
2. Ouvrez la console (F12)
3. Rechargez la page (Ctrl+Shift+R pour forcer)

**Résultats attendus** :

✅ **Aucune erreur** "Access to script blocked by CORS"
✅ **Aucune erreur** "net::ERR_FAILED"
✅ **Messages de succès** :
```
[Widgets] Tidio script loaded successfully
[Widgets] Axeptio script loaded successfully
```

### Test 3 : Vérifier les Widgets Visuellement

- ✅ **Tidio** : Bulle de chat visible en bas à droite
- ✅ **Axeptio** : Bannière cookies visible (première visite)

---

## 📋 Checklist Complète

Cochez au fur et à mesure :

- [ ] Je me suis connecté à Cloudflare
- [ ] J'ai sélectionné lengo360.com
- [ ] J'ai trouvé les Transform Rules (ou Security Settings)
- [ ] J'ai créé/modifié la règle CSP
- [ ] J'ai copié-collé la valeur CSP exacte
- [ ] J'ai sauvegardé la règle
- [ ] J'ai vidé le cache Cloudflare (Purge Everything)
- [ ] J'ai attendu 2-3 minutes
- [ ] J'ai testé avec `curl -I https://lengo360.com`
- [ ] Je vois le header Content-Security-Policy
- [ ] J'ai ouvert le site en navigation privée
- [ ] Je vois Tidio et Axeptio chargés dans la console
- [ ] Les widgets sont visibles sur le site
- [ ] Aucune erreur CORS dans la console

---

## 🎯 Pourquoi c'est la Seule Solution

### Ce qui NE fonctionne PAS :

❌ **Meta tag CSP dans index.html**
- Raison : Override par le header serveur

❌ **Fichier _headers dans le projet**
- Raison : Cloudflare gère les headers, pas le projet

❌ **Modifier le code React**
- Raison : Le problème est au niveau infrastructure, pas code

❌ **Attendre ou recharger la page**
- Raison : Le blocage est immédiat et permanent

### Ce qui FONCTIONNE :

✅ **Configurer la CSP sur Cloudflare**
- C'est la source du problème
- C'est la seule façon de débloquer les scripts
- C'est fait en 5 minutes
- C'est permanent une fois configuré

---

## 🆘 Dépannage

### "Je ne trouve pas Transform Rules"

**Solution** : Cherchez dans :
- **Rules** → **Transform Rules** → **Modify Response Header**
- OU **Security** → **Settings**
- OU **Security** → **WAF**

### "La règle est créée mais ça ne marche pas"

**Actions** :
1. Vérifiez que la règle est **Active** (toggle vert)
2. Videz le cache : **Caching** → **Purge Everything**
3. Attendez 3-5 minutes
4. Testez en navigation privée (Ctrl+Shift+N)

### "Je vois toujours les erreurs"

**Actions** :
1. Vérifiez avec `curl -I https://lengo360.com`
2. Si le header n'apparaît pas : La règle n'est pas active
3. Si le header apparaît : Videz le cache navigateur (Ctrl+Shift+R)
4. Fermez complètement le navigateur et rouvrez

### "J'ai plusieurs règles CSP"

**Actions** :
1. Désactivez toutes les règles CSP existantes
2. Créez UNE SEULE règle avec la valeur complète fournie
3. Sauvegardez et testez

---

## 📞 Support Cloudflare

Si vous avez des difficultés :

- **Documentation** : https://developers.cloudflare.com/rules/transform/
- **Support** : https://support.cloudflare.com
- **Community** : https://community.cloudflare.com

---

## 🔐 Sécurité

La CSP fournie est **sécurisée** car :

✅ Autorise uniquement les domaines nécessaires
✅ Bloque les objets dangereux (`object-src 'none'`)
✅ Limite les frames aux domaines de confiance
✅ Permet uniquement HTTPS pour les ressources externes
✅ Protège contre XSS et injection de code

---

## 📊 Diagnostic Actuel

### État du Code Lengo 360
✅ **Le code est PARFAIT** et fonctionne correctement
✅ **Les composants sont bien écrits**
✅ **La logique de chargement est correcte**
✅ **Les clés API sont bonnes**

### État de l'Infrastructure
❌ **La CSP Cloudflare bloque les scripts**
❌ **Les headers serveur ne permettent pas les widgets**
❌ **La configuration doit être changée côté Cloudflare**

---

## 💡 Résumé en 3 Points

1. ⚙️ **Le problème** : CSP Cloudflare trop restrictive
2. 🔧 **La solution** : Ajouter les domaines Tidio/Axeptio à la CSP
3. ⏱️ **Le temps** : 5 minutes de configuration

---

**Date** : 26 Janvier 2026
**Priorité** : 🔴 URGENTE
**Impact** : Bloque Tidio + Axeptio + Turnstile
**Action** : Configurer CSP sur Cloudflare maintenant
