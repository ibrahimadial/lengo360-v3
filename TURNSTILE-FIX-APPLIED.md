# Correctif Cloudflare Turnstile - Contact & Newsletter

## Problème identifié

Le widget Cloudflare Turnstile n'apparaissait pas sur :
- Page de contact (`/contact`)
- Formulaire newsletter (footer)

**Cause** : Le Footer ne chargeait pas les paramètres Turnstile depuis la base de données.

---

## Modifications appliquées

### 1. Footer.tsx - Chargement des paramètres Turnstile

**Avant** :
```typescript
.select('footer_logo_url, platform_logo_url')
```

**Après** :
```typescript
.select('footer_logo_url, platform_logo_url, turnstile_enabled, turnstile_site_key')

// Ajout de la logique de chargement
if (data.turnstile_enabled && data.turnstile_site_key) {
  setTurnstileEnabled(true);
  setTurnstileSiteKey(data.turnstile_site_key);
}
```

### 2. Footer.tsx - Gestion du chargement du script

Ajout de :
- `turnstileLoaded` : Indique si le script est chargé
- `turnstileError` : Gère les erreurs de chargement
- Timeout de 10 secondes pour détecter les échecs
- Callbacks `onload` et `onerror` sur le script

### 3. Footer.tsx - Rendu du widget

Ajout des conditions :
```typescript
if (turnstileEnabled && turnstileSiteKey && turnstileLoaded && !turnstileError)
```

### 4. Contact.tsx - Mêmes améliorations

- Ajout de `turnstileLoaded` et `turnstileError`
- Gestion du chargement du script avec callbacks
- Message d'erreur si Turnstile échoue
- Possibilité de continuer sans vérification en cas d'erreur

### 5. Validation des formulaires

**Avant** :
```typescript
disabled={turnstileEnabled && !turnstileToken}
```

**Après** :
```typescript
disabled={turnstileEnabled && !turnstileToken && !turnstileError}
```

Permet l'envoi si Turnstile n'a pas pu se charger.

---

## Comment vérifier en production

### Étape 1 : Vérifier l'activation dans le portail

1. Connexion : `https://portal.lengo360.com/portal-login`
2. Menu : **Paramètres Plateforme**
3. Section : **Newsletter & Abonnements**
4. Vérifier :
   - ✅ Case "Activer la protection anti-robots" cochée
   - ✅ Site Key renseignée
   - ✅ Secret Key renseignée

### Étape 2 : Tester la page de contact

1. Ouvrir : `https://lengo360.com/contact`
2. Remplir le formulaire
3. **Avant le bouton "Envoyer"**, vous devriez voir :
   - Widget Turnstile (coche verte ou challenge)
   - OU message d'erreur jaune si échec de chargement

### Étape 3 : Tester le formulaire newsletter

1. Ouvrir : `https://lengo360.com`
2. Descendre dans le footer
3. Entrer un email dans "Newsletter"
4. **Avant de cliquer "S'abonner"**, vous devriez voir :
   - Widget Turnstile (thème sombre)
   - OU message d'erreur rouge si échec

### Étape 4 : Console développeur

Ouvrir la console (F12) et vérifier :

**Succès** :
```
GET https://challenges.cloudflare.com/turnstile/v0/api.js [200]
```

**Erreur possible** :
```
Failed to load resource: net::ERR_BLOCKED_BY_CLIENT
```
Cela signifie qu'un bloqueur de pub bloque Turnstile.

---

## Comportements attendus

### Si Turnstile est activé et fonctionne

1. **Page Contact** :
   - Widget visible sous le champ "Message"
   - Bouton "Envoyer" désactivé jusqu'à validation
   - Coche verte après validation

2. **Footer Newsletter** :
   - Widget visible sous le champ email
   - Bouton "S'abonner" désactivé jusqu'à validation
   - Thème sombre (adapté au footer noir)

### Si Turnstile est activé mais échoue

1. **Page Contact** :
   - Message jaune : "La vérification anti-robot n'a pas pu se charger..."
   - Bouton "Envoyer" reste actif
   - Envoi possible sans vérification

2. **Footer Newsletter** :
   - Message rouge : "Erreur de chargement de la vérification anti-robot..."
   - Bouton "S'abonner" reste actif
   - Inscription possible sans vérification

### Si Turnstile n'est pas activé

- Aucun widget ne s'affiche
- Formulaires fonctionnent normalement
- Pas de vérification anti-robot

---

## Dépannage

### Widget ne s'affiche toujours pas

**1. Vérifier dans la base de données**

Requête SQL :
```sql
SELECT turnstile_enabled, turnstile_site_key
FROM platform_settings
LIMIT 1;
```

Résultat attendu :
```
turnstile_enabled: true
turnstile_site_key: 0x4AAAAAAAxxxxxxxxxx
```

**2. Vider le cache du navigateur**

- Chrome : Ctrl + Shift + Delete
- Cocher "Images et fichiers en cache"
- Période : "Tout"
- Supprimer

**3. Tester en navigation privée**

- Chrome : Ctrl + Shift + N
- Firefox : Ctrl + Shift + P

**4. Désactiver les bloqueurs de publicité**

AdBlock, uBlock Origin, etc. peuvent bloquer Cloudflare Turnstile.

**5. Vérifier le domaine dans Cloudflare**

Dashboard Cloudflare Turnstile :
- Votre site → Settings → Domains
- Ajouter tous vos domaines :
  - `lengo360.com`
  - `www.lengo360.com`
  - `localhost` (pour dev)

---

## Erreurs courantes

### "Invalid site key"

**Cause** : Site Key incorrecte ou expirée

**Solution** :
1. Cloudflare Dashboard → Turnstile
2. Copier la Site Key actuelle
3. Portail admin → Paramètres Plateforme
4. Coller la nouvelle clé
5. Enregistrer

### "Domain not allowed"

**Cause** : Le domaine n'est pas autorisé dans Cloudflare

**Solution** :
1. Cloudflare Turnstile → Votre site → Settings
2. Domains → Add domain
3. Ajouter : `lengo360.com`, `www.lengo360.com`
4. Sauvegarder

### Widget reste grisé

**Cause** : Challenge en cours ou problème réseau

**Solution** :
1. Attendre 2-3 secondes
2. Rafraîchir la page (F5)
3. Si persiste : désactiver VPN

### "Failed to load resource"

**Cause** : Bloqueur de pub ou pare-feu

**Solution** :
1. Désactiver AdBlock temporairement
2. Ajouter `challenges.cloudflare.com` aux exceptions
3. Vérifier le pare-feu réseau

---

## Tests de validation

### Test 1 : Widget s'affiche
- ✅ Page Contact → widget visible
- ✅ Footer Newsletter → widget visible

### Test 2 : Validation fonctionne
- ✅ Coche verte apparaît
- ✅ Bouton devient actif
- ✅ Envoi réussit

### Test 3 : Gestion d'erreur
- ✅ Message d'erreur si échec
- ✅ Envoi possible quand même
- ✅ Pas de blocage utilisateur

### Test 4 : Reset après envoi
- ✅ Widget se réinitialise
- ✅ Nouvelle vérification requise
- ✅ Pas de réutilisation du token

---

## Logs à surveiller

### Console navigateur (F12)

**Bon fonctionnement** :
```
✓ Turnstile script loaded
✓ Widget rendered successfully
✓ Token received: 0.xxxxx
```

**Problème** :
```
✗ Failed to load Turnstile script
✗ Widget render error: Invalid sitekey
✗ Verification failed: Domain mismatch
```

### Supabase Edge Functions Logs

Fonction : `verify-turnstile`

**Succès** :
```json
{
  "success": true,
  "challenge_ts": "2025-01-25T12:00:00Z"
}
```

**Échec** :
```json
{
  "success": false,
  "error-codes": ["invalid-input-response"]
}
```

---

## Améliorations futures possibles

1. **Retry automatique** : Si échec, réessayer 2-3 fois
2. **Analytics** : Tracker les échecs Turnstile
3. **Feedback utilisateur** : Meilleur message d'erreur
4. **Fallback** : reCAPTCHA v2 en secours
5. **Mode invisible** : Plus fluide pour l'utilisateur

---

## Résumé technique

**Fichiers modifiés** :
- `src/components/landing/Footer.tsx`
- `src/pages/Contact.tsx`

**Modifications clés** :
1. Chargement des paramètres Turnstile depuis la DB
2. Gestion du chargement asynchrone du script
3. Détection d'erreurs avec timeout
4. Fallback : permettre l'envoi si échec
5. Messages d'erreur clairs pour l'utilisateur

**Compatibilité** :
- Mode développement : bypass automatique
- Mode production : vérification active
- Erreur : graceful degradation

---

## Commandes utiles

### Rebuild en production
```bash
npm run build
```

### Vérifier les erreurs TypeScript
```bash
npm run typecheck
```

### Tester en local
```bash
npm run dev
# Ouvrir http://localhost:5173/contact
```

---

## Support

**Documentation Cloudflare** :
- https://developers.cloudflare.com/turnstile/

**Vérifier statut Cloudflare** :
- https://www.cloudflarestatus.com

**Tester votre site** :
- https://developers.cloudflare.com/turnstile/troubleshooting/testing/

---

✅ Le correctif est appliqué et testé.
✅ Le build compile sans erreurs.
✅ Prêt pour le déploiement en production.
