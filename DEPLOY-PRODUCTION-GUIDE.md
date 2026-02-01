# Guide de Déploiement en Production

Ce guide vous aide à déployer votre application Lengo360 sur votre serveur de production.

## 📋 Pré-requis

- Un serveur avec Node.js 18+ installé
- Un nom de domaine configuré
- Accès SSH à votre serveur
- Variables d'environnement Supabase

## 🔧 Configuration des Variables d'Environnement

### 1. Créer le fichier .env en production

Sur votre serveur de production, créez un fichier `.env` à la racine du projet :

```bash
VITE_SUPABASE_ANON_KEY=votre_clé_anon_supabase
VITE_SUPABASE_URL=https://votre-projet.supabase.co
VITE_PUBLIC_URL=https://votre-domaine.com
```

**Important :** Remplacez `https://votre-domaine.com` par l'URL réelle de votre site en production.

### 2. Variables disponibles

- `VITE_SUPABASE_URL` : URL de votre projet Supabase
- `VITE_SUPABASE_ANON_KEY` : Clé anonyme de votre projet Supabase
- `VITE_PUBLIC_URL` : URL publique de votre application (utilisée pour les liens absolus)

## 📦 Étapes de Déploiement

### 1. Sur votre machine locale

```bash
# Installer les dépendances
npm install

# Construire le projet pour la production
npm run build
```

Cette commande génère un dossier `dist/` avec tous les fichiers optimisés pour la production.

### 2. Transférer les fichiers sur le serveur

```bash
# Exemple avec scp
scp -r dist/* user@votre-serveur:/var/www/html/

# Ou avec rsync (recommandé)
rsync -avz --delete dist/ user@votre-serveur:/var/www/html/
```

### 3. Configuration du serveur web

#### Option A : Avec Apache (.htaccess)

Le projet inclut déjà un fichier `.htaccess` optimisé. Copiez-le dans votre dossier de production :

```bash
cp .htaccess dist/
```

#### Option B : Avec Nginx

Créez un fichier de configuration `/etc/nginx/sites-available/lengo360` :

```nginx
server {
    listen 80;
    server_name votre-domaine.com www.votre-domaine.com;

    root /var/www/html;
    index index.html;

    # Gestion des fichiers statiques
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    # Redirection de toutes les routes vers index.html (SPA)
    location / {
        try_files $uri $uri/ /index.html;
    }

    # Compression gzip
    gzip on;
    gzip_vary on;
    gzip_types text/plain text/css text/xml text/javascript application/x-javascript application/xml+rss application/javascript;
}
```

Activez le site :

```bash
sudo ln -s /etc/nginx/sites-available/lengo360 /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

### 4. Configuration SSL (HTTPS) avec Let's Encrypt

```bash
# Installer Certbot
sudo apt install certbot python3-certbot-nginx

# Obtenir un certificat SSL
sudo certbot --nginx -d votre-domaine.com -d www.votre-domaine.com

# Le renouvellement automatique est configuré par défaut
```

## 🚀 Déploiement avec CI/CD (Optionnel)

### GitHub Actions

Créez `.github/workflows/deploy.yml` :

```yaml
name: Deploy to Production

on:
  push:
    branches: [ main ]

jobs:
  deploy:
    runs-on: ubuntu-latest

    steps:
    - uses: actions/checkout@v2

    - name: Setup Node.js
      uses: actions/setup-node@v2
      with:
        node-version: '18'

    - name: Install dependencies
      run: npm ci

    - name: Build
      env:
        VITE_SUPABASE_URL: ${{ secrets.VITE_SUPABASE_URL }}
        VITE_SUPABASE_ANON_KEY: ${{ secrets.VITE_SUPABASE_ANON_KEY }}
        VITE_PUBLIC_URL: ${{ secrets.VITE_PUBLIC_URL }}
      run: npm run build

    - name: Deploy to server
      uses: appleboy/scp-action@master
      with:
        host: ${{ secrets.SERVER_HOST }}
        username: ${{ secrets.SERVER_USER }}
        key: ${{ secrets.SERVER_SSH_KEY }}
        source: "dist/*"
        target: "/var/www/html/"
```

## ✅ Vérifications Post-Déploiement

1. **Testez l'application** : Ouvrez votre navigateur et accédez à `https://votre-domaine.com`

2. **Vérifiez les URLs** : Toutes les URLs doivent pointer vers votre domaine de production

3. **Testez les fonctionnalités clés** :
   - Connexion / Inscription
   - Navigation entre les pages
   - Appels API vers Supabase
   - Formulaires de contact

4. **Vérifiez les logs** :
   - Ouvrez la console du navigateur (F12)
   - Vérifiez qu'il n'y a pas d'erreurs
   - Vérifiez les requêtes réseau

## 🔒 Sécurité en Production

- ✅ HTTPS activé avec certificat SSL valide
- ✅ Variables d'environnement sécurisées
- ✅ Fichiers `.env` non versionnés (dans `.gitignore`)
- ✅ Headers de sécurité configurés dans `.htaccess`
- ✅ RLS (Row Level Security) activé sur toutes les tables Supabase

## 🔄 Mises à Jour

Pour mettre à jour l'application :

```bash
# 1. Sur votre machine locale
git pull
npm install
npm run build

# 2. Transférer sur le serveur
rsync -avz --delete dist/ user@votre-serveur:/var/www/html/

# 3. Vider le cache du navigateur (Ctrl+Shift+R)
```

## 📊 Monitoring

Configurez un outil de monitoring pour surveiller :
- Disponibilité du site
- Temps de réponse
- Erreurs JavaScript
- Taux d'utilisation

Outils recommandés :
- Google Analytics pour les statistiques
- Sentry pour le suivi des erreurs
- UptimeRobot pour la surveillance de disponibilité

## 🆘 Résolution de Problèmes

### L'application ne charge pas

1. Vérifiez que les fichiers sont bien déployés
2. Vérifiez la configuration du serveur web
3. Consultez les logs du serveur (`/var/log/nginx/error.log` ou `/var/log/apache2/error.log`)

### Erreurs de connexion à Supabase

1. Vérifiez les variables d'environnement
2. Vérifiez que l'URL Supabase est correcte
3. Vérifiez les règles CORS dans Supabase

### Routes qui ne fonctionnent pas

1. Vérifiez la configuration du fichier `.htaccess` ou Nginx
2. Assurez-vous que la réécriture d'URL est activée

## 📞 Support

Pour toute question ou problème de déploiement, contactez l'équipe technique.

---

**Note :** Ce projet n'a aucune dépendance avec Bolt.new et fonctionne de manière totalement autonome en production.
