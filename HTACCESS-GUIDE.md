# Guide de Configuration .htaccess pour Lengo 360

## Architecture Multi-Domaines

Lengo 360 utilise **3 domaines distincts** pour séparer les différentes parties de la plateforme :

### 1. **Site Principal (Landing Page)**
- **Domaine** : `lengo360.com`
- **Fichier** : `.htaccess`
- **Utilisateurs** : Visiteurs publics
- **Routes** : `/`, `/about`, `/services`, `/pricing`, `/contact`, `/blog`
- **Contenu** : Page d'accueil, présentation, tarifs, blog

### 2. **Application Utilisateur**
- **Domaine** : `app.lengo360.com`
- **Fichier** : `.htaccess-app` (à renommer en `.htaccess`)
- **Utilisateurs** : Clients, entreprises enregistrées
- **Routes** : `/login`, `/register`, `/dashboard`, `/crm`, `/invoices`, etc.
- **Contenu** : Application complète de gestion

### 3. **Portail Administrateur**
- **Domaine** : `portal.lengo360.com`
- **Fichier** : `.htaccess-portal` (à renommer en `.htaccess`)
- **Utilisateurs** : Administrateurs plateforme uniquement
- **Routes** : `/portal-login`, `/platform-admin`
- **Contenu** : Administration de la plateforme

---

## Installation

### Pour le Site Principal (lengo360.com)

```bash
# Le fichier .htaccess est déjà en place
# Déployez-le sur lengo360.com
npm run build
cp .htaccess dist/
rsync -avz dist/ user@server:/var/www/lengo360.com/
```

### Pour l'Application Utilisateur (app.lengo360.com)

```bash
# 1. Build l'application
npm run build

# 2. Utilisez le fichier .htaccess-app
cp .htaccess-app dist/.htaccess

# 3. Déployez sur app.lengo360.com
rsync -avz dist/ user@server:/var/www/app.lengo360.com/
```

### Pour le Portail Admin (portal.lengo360.com)

```bash
# 1. Build l'application (même build que app)
npm run build

# 2. Utilisez le fichier .htaccess-portal
cp .htaccess-portal dist/.htaccess

# 3. Déployez sur portal.lengo360.com
rsync -avz dist/ user@server:/var/www/portal.lengo360.com/
```

---

## Comparaison des Configurations

| Fonctionnalité | Site Principal | App Utilisateur | Portail Admin |
|----------------|----------------|-----------------|---------------|
| **Usage** | Landing page | Application | Administration |
| **X-Frame-Options** | `SAMEORIGIN` | `SAMEORIGIN` | `DENY` ⭐ |
| **Referrer Policy** | `cross-origin` | `cross-origin` | `strict-origin` ⭐ |
| **HSTS** | ❌ | ❌ | ✅ 1 an ⭐ |
| **Cache Images** | 1 an | 1 an | 1 mois ⭐ |
| **Cache CSS/JS** | 1 mois | 1 mois | 1 semaine ⭐ |
| **Error Pages** | Default | Default | → `/portal-login` ⭐ |
| **Routes bloquées** | Portal routes | Portal routes | Non-portal ⭐ |
| **Rate Limiting** | ❌ | ❌ | ✅ 100/10s ⭐ |
| **IP Restriction** | ❌ | ❌ | Optionnel ⭐ |
| **CORS** | Standard | Standard | Strict ⭐ |

---

## Architecture des Routes

### Site Principal (lengo360.com)
```
✅ /                    → Page d'accueil
✅ /about               → À propos
✅ /services            → Services
✅ /pricing             → Tarifs
✅ /contact             → Contact
✅ /blog                → Blog
❌ /login               → Redirige vers app.lengo360.com/login
❌ /portal-login        → Redirige vers portal.lengo360.com/portal-login
```

### Application (app.lengo360.com)
```
✅ /login               → Connexion utilisateur
✅ /register            → Inscription
✅ /dashboard           → Tableau de bord
✅ /crm                 → CRM
✅ /invoices            → Factures
✅ /quotes              → Devis
✅ /products            → Produits
✅ /clients             → Clients
✅ ... (toutes les routes de l'app)
❌ /portal-login        → Redirige vers portal.lengo360.com/portal-login
❌ /platform-admin      → Redirige vers portal.lengo360.com/platform-admin
```

### Portail Admin (portal.lengo360.com)
```
✅ /portal-login        → Connexion admin
✅ /platform-admin      → Dashboard admin
❌ Toute autre route    → Redirige vers /portal-login
```

---

## Sécurité Renforcée du Portail

Le portail admin a des mesures de sécurité supplémentaires :

### 1. **Headers de Sécurité Additionnels**
```apache
Header always set Strict-Transport-Security "max-age=31536000; includeSubDomains; preload"
Header always set X-Permitted-Cross-Domain-Policies "none"
Header always set Cross-Origin-Embedder-Policy "require-corp"
Header always set Cross-Origin-Opener-Policy "same-origin"
Header always set Cross-Origin-Resource-Policy "same-origin"
```

### 2. **Redirection Automatique**
- Toute route non autorisée → `/portal-login`
- Erreurs 403/404 → `/portal-login`

### 3. **Restriction IP (Optionnelle)**
```apache
# Dans .htaccess-portal, décommentez et ajoutez vos IPs
<Limit GET POST PUT DELETE>
    Order deny,allow
    Deny from all
    Allow from 123.456.789.0/24  # Votre réseau de bureau
    Allow from 98.76.54.32        # Votre VPN
</Limit>
```

### 4. **Rate Limiting**
```apache
# Limite automatique : 100 requêtes / 10 secondes
SetOutputFilter RATE_LIMIT
SetEnv rate-limit 100
SetEnv rate-interval 10
```

---

## Configuration DNS

### Configuration Complète
```dns
# Site principal (landing page)
Type: A
Host: @
Value: 123.456.789.10
TTL: 3600

# Application utilisateur
Type: A
Host: app
Value: 123.456.789.20
TTL: 3600

# Portail administrateur (serveur séparé recommandé)
Type: A
Host: portal
Value: 98.765.432.10
TTL: 3600
```

**Recommandation** :
- `lengo360.com` et `app.lengo360.com` peuvent être sur le même serveur
- `portal.lengo360.com` DOIT être sur un serveur séparé pour plus de sécurité

---

## Build et Déploiement

### Approche Recommandée : Build Unique, Déploiements Séparés

```bash
# 1. Build unique
npm run build

# 2. Déployer sur site principal (lengo360.com)
mkdir -p deploy/main
cp -r dist/* deploy/main/
cp .htaccess deploy/main/
rsync -avz deploy/main/ user@main-server:/var/www/lengo360.com/

# 3. Déployer sur app utilisateur (app.lengo360.com)
mkdir -p deploy/app
cp -r dist/* deploy/app/
cp .htaccess-app deploy/app/.htaccess
rsync -avz deploy/app/ user@app-server:/var/www/app.lengo360.com/

# 4. Déployer sur portail admin (portal.lengo360.com)
mkdir -p deploy/portal
cp -r dist/* deploy/portal/
cp .htaccess-portal deploy/portal/.htaccess
rsync -avz deploy/portal/ user@portal-server:/var/www/portal.lengo360.com/
```

---

## Variables d'Environnement

### Site Principal (.env)
```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
VITE_APP_URL=https://app.lengo360.com
VITE_PORTAL_URL=https://portal.lengo360.com
VITE_MAIN_URL=https://lengo360.com
```

### Application (.env.app)
```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
VITE_APP_URL=https://app.lengo360.com
VITE_PORTAL_URL=https://portal.lengo360.com
VITE_MAIN_URL=https://lengo360.com
```

### Portail Admin (.env.portal)
```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
VITE_APP_URL=https://app.lengo360.com
VITE_PORTAL_URL=https://portal.lengo360.com
VITE_MAIN_URL=https://lengo360.com
```

---

## Tests Locaux

### Simuler les 3 domaines en local

Ajoutez à `/etc/hosts` (macOS/Linux) ou `C:\Windows\System32\drivers\etc\hosts` (Windows) :
```
127.0.0.1 lengo360.local
127.0.0.1 app.lengo360.local
127.0.0.1 portal.lengo360.local
```

### Tester Site Principal
```bash
npm run dev
# Visitez : http://lengo360.local:5173/
```

### Tester Application
```bash
npm run dev
# Visitez : http://app.lengo360.local:5173/login
```

### Tester Portail Admin
```bash
npm run dev
# Visitez : http://portal.lengo360.local:5173/portal-login
```

---

## Maintenance

### Mise à Jour du Site Principal
```bash
git pull
npm install
npm run build
cp .htaccess dist/
rsync -avz dist/ user@main-server:/var/www/lengo360.com/
```

### Mise à Jour de l'Application
```bash
git pull
npm install
npm run build
cp .htaccess-app dist/.htaccess
rsync -avz dist/ user@app-server:/var/www/app.lengo360.com/
```

### Mise à Jour du Portail Admin
```bash
git pull
npm install
npm run build
cp .htaccess-portal dist/.htaccess
rsync -avz dist/ user@portal-server:/var/www/portal.lengo360.com/
```

---

## Flux de Redirection

### Scénario 1 : Utilisateur visite le site
```
lengo360.com
    ↓ Clique sur "Connexion"
    ↓
app.lengo360.com/login
    ↓ Se connecte
    ↓
app.lengo360.com/dashboard
```

### Scénario 2 : Admin accède au portail
```
portal.lengo360.com
    ↓ Redirige automatiquement vers
    ↓
portal.lengo360.com/portal-login
    ↓ Authentification admin
    ↓
portal.lengo360.com/platform-admin
```

### Scénario 3 : Utilisateur essaie d'accéder au portail
```
app.lengo360.com
    ↓ Tape /portal-login
    ↓ Redirige automatiquement vers
    ↓
portal.lengo360.com/portal-login
```

---

## Troubleshooting

### Problème : Routes SPA ne fonctionnent pas
**Solution** : Vérifiez que mod_rewrite est activé
```bash
sudo a2enmod rewrite
sudo systemctl restart apache2
```

### Problème : Headers de sécurité non appliqués
**Solution** : Activez mod_headers
```bash
sudo a2enmod headers
sudo systemctl restart apache2
```

### Problème : Compression non active
**Solution** : Activez mod_deflate
```bash
sudo a2enmod deflate
sudo systemctl restart apache2
```

### Problème : Redirections entre domaines ne fonctionnent pas
**Solution** : Vérifiez la configuration DNS et les règles de rewrite
```bash
# Testez la résolution DNS
nslookup lengo360.com
nslookup app.lengo360.com
nslookup portal.lengo360.com

# Testez les redirections
curl -I https://app.lengo360.com/portal-login
# Doit retourner : Location: https://portal.lengo360.com/portal-login
```

---

## Checklist de Sécurité

### Site Principal (lengo360.com)
- [ ] HTTPS forcé
- [ ] Fichiers sensibles protégés
- [ ] Compression activée
- [ ] Cache navigateur configuré
- [ ] CSP configuré
- [ ] Directory browsing désactivé
- [ ] Redirections portail configurées

### Application (app.lengo360.com)
- [ ] Toutes les sécurités du site principal
- [ ] Routes portail bloquées
- [ ] Redirections vers portal.lengo360.com
- [ ] Session management sécurisé
- [ ] RLS Supabase activé

### Portail Admin (portal.lengo360.com)
- [ ] Toutes les sécurités de l'application
- [ ] HSTS activé
- [ ] X-Frame-Options en mode DENY
- [ ] Routes non-portail bloquées
- [ ] Rate limiting activé
- [ ] IP restriction (optionnel mais recommandé)
- [ ] Monitoring des accès activé
- [ ] Backups automatiques configurés
- [ ] Authentification 2FA pour admins
- [ ] Logs d'audit activés

---

## Monitoring et Logs

### Logs à surveiller

#### Site Principal
```bash
# Logs Apache
tail -f /var/log/apache2/lengo360.com-access.log
tail -f /var/log/apache2/lengo360.com-error.log
```

#### Application
```bash
# Logs Apache
tail -f /var/log/apache2/app.lengo360.com-access.log
tail -f /var/log/apache2/app.lengo360.com-error.log
```

#### Portail Admin (CRITIQUE)
```bash
# Logs Apache
tail -f /var/log/apache2/portal.lengo360.com-access.log
tail -f /var/log/apache2/portal.lengo360.com-error.log

# Surveiller les tentatives d'accès
grep "portal-login" /var/log/apache2/portal.lengo360.com-access.log

# Alertes sur tentatives suspectes
grep "403\|404" /var/log/apache2/portal.lengo360.com-access.log | wc -l
```

---

## Performance

### Benchmark Attendu

| Métrique | Site Principal | Application | Portail |
|----------|----------------|-------------|---------|
| **First Paint** | < 1s | < 1.5s | < 1s |
| **Interactive** | < 2s | < 3s | < 2s |
| **Bundle Size** | ~500 KB | ~2.5 MB | ~2 MB |
| **Gzip Size** | ~150 KB | ~520 KB | ~450 KB |
| **Lighthouse** | 90+ | 85+ | 90+ |

### Optimisations

```apache
# Déjà incluses dans les .htaccess :
✅ Compression Gzip (70% réduction)
✅ Cache navigateur (images 1 an)
✅ ETags désactivés
✅ Headers minifiés

# Recommandations supplémentaires :
- CDN pour assets statiques
- Lazy loading des images
- Code splitting React
- Service Workers (PWA)
```

---

## Support

Pour toute question sur la configuration :
- **Documentation Apache** : https://httpd.apache.org/docs/
- **Support Lengo 360** : support@lengo360.com
- **Guide Supabase Security** : https://supabase.com/docs/guides/platform/security
- **Guide CSP** : https://developer.mozilla.org/en-US/docs/Web/HTTP/CSP

---

## Résumé des Fichiers

| Fichier | Domaine | Usage |
|---------|---------|-------|
| `.htaccess` | lengo360.com | Site principal (landing) |
| `.htaccess-app` | app.lengo360.com | Application utilisateur |
| `.htaccess-portal` | portal.lengo360.com | Portail administrateur |

**Chaque domaine a son propre fichier `.htaccess` avec des règles spécifiques !**
