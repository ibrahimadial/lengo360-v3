# 🚨 Fix URGENT : CSP bloque Tidio et Axeptio

## 🎯 Le Problème

Les scripts **Tidio** et **Axeptio** sont **bloqués** par la Content Security Policy (CSP) au niveau serveur (Cloudflare).

## ✅ La Solution (5 minutes)

### 1️⃣ Aller sur Cloudflare

1. Connexion : https://dash.cloudflare.com
2. Sélectionnez **lengo360.com**
3. Cliquez sur **Rules** → **Transform Rules** → **Modify Response Header**

### 2️⃣ Ajouter/Modifier la Règle CSP

**Nom de la règle** : `Lengo360 CSP - Widgets`

**Condition** : `All incoming requests`

**Action** : `Set static`

**Header name** : `Content-Security-Policy`

**Value** : (copiez-collez exactement)

```
default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://code.tidio.co https://*.tidio.co https://widget-v4.tidio.co https://static.axept.io https://*.axept.io https://challenges.cloudflare.com https://static.cloudflareinsights.com; connect-src 'self' https://*.supabase.co wss://*.supabase.co https://*.tidio.co wss://*.tidio.co https://api-visitor.tidio.co https://*.axept.io https://static.axept.io https://challenges.cloudflare.com https://cloudflareinsights.com https://openrouter.ai https://api.z.ai https://ipapi.co https://api.lengopay.com; frame-src 'self' https://*.tidio.co https://widget-v4.tidio.co https://*.axept.io https://axeptio.eu https://challenges.cloudflare.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://*.tidio.co; font-src 'self' data: https://fonts.gstatic.com https://*.tidio.co; img-src 'self' data: https: blob:; media-src 'self' https://*.tidio.co blob: data:; worker-src 'self' blob:; child-src 'self' https://*.tidio.co blob:; object-src 'none';
```

### 3️⃣ Sauvegarder et Vider le Cache

1. Cliquez sur **Deploy** ou **Save**
2. Allez dans **Caching** → **Configuration**
3. Cliquez sur **Purge Everything**
4. Attendez 2-3 minutes

### 4️⃣ Tester

**Option A : Terminal**

```bash
./test-csp.sh
```

ou

```bash
curl -I https://lengo360.com | grep -i "content-security"
```

**Option B : Navigateur**

Ouvrez `test-csp.html` dans votre navigateur pour un test complet.

---

## 📋 Checklist

- [ ] Connecté à Cloudflare
- [ ] Règle CSP créée/modifiée
- [ ] Valeur CSP copiée-collée
- [ ] Règle sauvegardée
- [ ] Cache vidé (Purge Everything)
- [ ] Attendu 2-3 minutes
- [ ] Testé avec curl ou test-csp.html
- [ ] Aucune erreur CORS dans la console
- [ ] Tidio et Axeptio visibles

---

## 📁 Fichiers Disponibles

| Fichier | Description |
|---------|-------------|
| `CSP-CLOUDFLARE-URGENT.md` | Guide complet et détaillé |
| `test-csp.sh` | Script de test terminal |
| `test-csp.html` | Page de test visuelle |
| `README-CSP-FIX.md` | Ce fichier (résumé rapide) |

---

## 🆘 Aide Rapide

### "Je ne trouve pas Transform Rules"

Cherchez dans :
- **Rules** → **Transform Rules**
- OU **Security** → **Settings**

### "Ça ne marche toujours pas"

1. Vérifiez que la règle est **Active** (toggle vert)
2. Videz le cache : **Caching** → **Purge Everything**
3. Fermez et rouvrez le navigateur
4. Testez en navigation privée

### "J'ai besoin d'aide"

Consultez `CSP-CLOUDFLARE-URGENT.md` pour le guide complet.

---

## 💡 Résumé Technique

**Problème** : CSP serveur bloque les scripts externes

**Cause** : Header HTTP `Content-Security-Policy` trop restrictif

**Solution** : Ajouter domaines Tidio/Axeptio à la CSP via Cloudflare

**Temps** : 5 minutes

**Impact** : Débloque tous les widgets immédiatement

---

**Date** : 26 Janvier 2026
**Priorité** : 🔴 URGENTE
**Action** : Configurer CSP sur Cloudflare maintenant
