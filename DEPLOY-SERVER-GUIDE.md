# Guide de Déploiement Serveur - LENGO 360

## Architecture des Domaines

```
lengo360.com           → Site vitrine (Landing page)
app.lengo360.com       → Application principale utilisateurs
portal.lengo360.com    → Portail administration
```

---

## 1. Configuration DNS

Ajoutez ces enregistrements dans votre gestionnaire DNS:

```dns
# Domaine principal
A      @                  → [ADRESSE_IP_SERVEUR]
A      lengo360.com       → [ADRESSE_IP_SERVEUR]

# Sous-domaines
A      app                → [ADRESSE_IP_SERVEUR]
A      portal             → [ADRESSE_IP_SERVEUR]

# Redirection www (optionnel)
CNAME  www                → lengo360.com
CNAME  www.app            → app.lengo360.com
CNAME  www.portal         → portal.lengo360.com
```

**Remplacez** `[ADRESSE_IP_SERVEUR]` par votre IP réelle.

---

## 2. Structure des Répertoires sur le Serveur

Créez cette structure sur votre serveur:

```bash
/var/www/
├── lengo360.com/
│   ├── dist/                 # Build de lengo360.com
│   ├── .htaccess             # Utiliser .htaccess du projet
│   └── logs/
│
├── app.lengo360.com/
│   ├── dist/                 # Build de app.lengo360.com
│   ├── .htaccess             # Utiliser .htaccess-app
│   └── logs/
│
└── portal.lengo360.com/
    ├── dist/                 # Build de portal.lengo360.com
    ├── .htaccess             # Utiliser .htaccess-portal
    └── logs/
```

### Commandes pour créer la structure:

```bash
# Connexion SSH à votre serveur
ssh root@[ADRESSE_IP_SERVEUR]

# Créer les répertoires
sudo mkdir -p /var/www/lengo360.com/{dist,logs}
sudo mkdir -p /var/www/app.lengo360.com/{dist,logs}
sudo mkdir -p /var/www/portal.lengo360.com/{dist,logs}

# Définir les permissions
sudo chown -R www-data:www-data /var/www/lengo360.com
sudo chown -R www-data:www-data /var/www/app.lengo360.com
sudo chown -R www-data:www-data /var/www/portal.lengo360.com

sudo chmod -R 755 /var/www/lengo360.com
sudo chmod -R 755 /var/www/app.lengo360.com
sudo chmod -R 755 /var/www/portal.lengo360.com
```

---

## 3. Configuration Apache (VirtualHost)

### A. Activer les modules nécessaires

```bash
sudo a2enmod rewrite
sudo a2enmod headers
sudo a2enmod deflate
sudo a2enmod expires
sudo a2enmod ssl
sudo systemctl restart apache2
```

### B. Créer les VirtualHosts

#### 3.1. lengo360.com

Créez le fichier: `/etc/apache2/sites-available/lengo360.conf`

```apache
<VirtualHost *:80>
    ServerName lengo360.com
    ServerAlias www.lengo360.com
    DocumentRoot /var/www/lengo360.com/dist

    <Directory /var/www/lengo360.com/dist>
        Options -Indexes +FollowSymLinks
        AllowOverride All
        Require all granted
    </Directory>

    ErrorLog /var/www/lengo360.com/logs/error.log
    CustomLog /var/www/lengo360.com/logs/access.log combined

    # Redirection HTTP vers HTTPS
    RewriteEngine On
    RewriteCond %{HTTPS} off
    RewriteRule ^(.*)$ https://%{HTTP_HOST}%{REQUEST_URI} [L,R=301]
</VirtualHost>

<VirtualHost *:443>
    ServerName lengo360.com
    ServerAlias www.lengo360.com
    DocumentRoot /var/www/lengo360.com/dist

    SSLEngine on
    SSLCertificateFile /etc/letsencrypt/live/lengo360.com/fullchain.pem
    SSLCertificateKeyFile /etc/letsencrypt/live/lengo360.com/privkey.pem

    <Directory /var/www/lengo360.com/dist>
        Options -Indexes +FollowSymLinks
        AllowOverride All
        Require all granted
    </Directory>

    ErrorLog /var/www/lengo360.com/logs/error.log
    CustomLog /var/www/lengo360.com/logs/access.log combined
</VirtualHost>
```

#### 3.2. app.lengo360.com

Créez le fichier: `/etc/apache2/sites-available/app.lengo360.conf`

```apache
<VirtualHost *:80>
    ServerName app.lengo360.com
    ServerAlias www.app.lengo360.com
    DocumentRoot /var/www/app.lengo360.com/dist

    <Directory /var/www/app.lengo360.com/dist>
        Options -Indexes +FollowSymLinks
        AllowOverride All
        Require all granted
    </Directory>

    ErrorLog /var/www/app.lengo360.com/logs/error.log
    CustomLog /var/www/app.lengo360.com/logs/access.log combined

    # Redirection HTTP vers HTTPS
    RewriteEngine On
    RewriteCond %{HTTPS} off
    RewriteRule ^(.*)$ https://%{HTTP_HOST}%{REQUEST_URI} [L,R=301]
</VirtualHost>

<VirtualHost *:443>
    ServerName app.lengo360.com
    ServerAlias www.app.lengo360.com
    DocumentRoot /var/www/app.lengo360.com/dist

    SSLEngine on
    SSLCertificateFile /etc/letsencrypt/live/app.lengo360.com/fullchain.pem
    SSLCertificateKeyFile /etc/letsencrypt/live/app.lengo360.com/privkey.pem

    <Directory /var/www/app.lengo360.com/dist>
        Options -Indexes +FollowSymLinks
        AllowOverride All
        Require all granted
    </Directory>

    ErrorLog /var/www/app.lengo360.com/logs/error.log
    CustomLog /var/www/app.lengo360.com/logs/access.log combined
</VirtualHost>
```

#### 3.3. portal.lengo360.com

Créez le fichier: `/etc/apache2/sites-available/portal.lengo360.conf`

```apache
<VirtualHost *:80>
    ServerName portal.lengo360.com
    ServerAlias www.portal.lengo360.com
    DocumentRoot /var/www/portal.lengo360.com/dist

    <Directory /var/www/portal.lengo360.com/dist>
        Options -Indexes +FollowSymLinks
        AllowOverride All
        Require all granted
    </Directory>

    ErrorLog /var/www/portal.lengo360.com/logs/error.log
    CustomLog /var/www/portal.lengo360.com/logs/access.log combined

    # Redirection HTTP vers HTTPS
    RewriteEngine On
    RewriteCond %{HTTPS} off
    RewriteRule ^(.*)$ https://%{HTTP_HOST}%{REQUEST_URI} [L,R=301]
</VirtualHost>

<VirtualHost *:443>
    ServerName portal.lengo360.com
    ServerAlias www.portal.lengo360.com
    DocumentRoot /var/www/portal.lengo360.com/dist

    SSLEngine on
    SSLCertificateFile /etc/letsencrypt/live/portal.lengo360.com/fullchain.pem
    SSLCertificateKeyFile /etc/letsencrypt/live/portal.lengo360.com/privkey.pem

    <Directory /var/www/portal.lengo360.com/dist>
        Options -Indexes +FollowSymLinks
        AllowOverride All
        Require all granted
    </Directory>

    ErrorLog /var/www/portal.lengo360.com/logs/error.log
    CustomLog /var/www/portal.lengo360.com/logs/access.log combined
</VirtualHost>
```

### C. Activer les sites

```bash
# Activer les 3 sites
sudo a2ensite lengo360.conf
sudo a2ensite app.lengo360.conf
sudo a2ensite portal.lengo360.conf

# Désactiver le site par défaut
sudo a2dissite 000-default.conf

# Tester la configuration
sudo apache2ctl configtest

# Redémarrer Apache
sudo systemctl restart apache2
```

---

## 4. Installation des Certificats SSL (Let's Encrypt)

```bash
# Installer Certbot
sudo apt update
sudo apt install certbot python3-certbot-apache -y

# Obtenir les certificats pour les 3 domaines
sudo certbot --apache -d lengo360.com -d www.lengo360.com
sudo certbot --apache -d app.lengo360.com -d www.app.lengo360.com
sudo certbot --apache -d portal.lengo360.com -d www.portal.lengo360.com

# Tester le renouvellement automatique
sudo certbot renew --dry-run
```

---

## 5. Build et Déploiement

### A. Sur votre machine locale

#### 5.1. Build pour lengo360.com (Landing)

```bash
# Créer .env.production.landing
cat > .env.production.landing << 'EOF'
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhxaHhyanB1bmJhenVua3Z2ZnVqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjE5MDk5NjQsImV4cCI6MjA3NzQ4NTk2NH0.a8xGihvpRH2vGcCBC5dwCHUYgLkODmV7CqrxJBi7Awk
VITE_SUPABASE_URL=https://hqhxrjpunbazunkvvfuj.supabase.co
VITE_PUBLIC_URL=https://lengo360.com
VITE_APP_URL=https://app.lengo360.com
VITE_PORTAL_URL=https://portal.lengo360.com
EOF

# Build
cp .env.production.landing .env.production
npm run build

# Créer l'archive
cd dist
tar -czf ../lengo360-landing.tar.gz .
cd ..
```

#### 5.2. Build pour app.lengo360.com

```bash
# Créer .env.production.app
cat > .env.production.app << 'EOF'
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhxaHhyanB1bmJhenVua3Z2ZnVqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjE5MDk5NjQsImV4cCI6MjA3NzQ4NTk2NH0.a8xGihvpRH2vGcCBC5dwCHUYgLkODmV7CqrxJBi7Awk
VITE_SUPABASE_URL=https://hqhxrjpunbazunkvvfuj.supabase.co
VITE_PUBLIC_URL=https://app.lengo360.com
VITE_APP_URL=https://app.lengo360.com
VITE_PORTAL_URL=https://portal.lengo360.com
VITE_LANDING_URL=https://lengo360.com
EOF

# Build
cp .env.production.app .env.production
npm run build

# Créer l'archive
cd dist
tar -czf ../lengo360-app.tar.gz .
cd ..
```

#### 5.3. Build pour portal.lengo360.com

```bash
# Créer .env.production.portal
cat > .env.production.portal << 'EOF'
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhxaHhyanB1bmJhenVua3Z2ZnVqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjE5MDk5NjQsImV4cCI6MjA3NzQ4NTk2NH0.a8xGihvpRH2vGcCBC5dwCHUYgLkODmV7CqrxJBi7Awk
VITE_SUPABASE_URL=https://hqhxrjpunbazunkvvfuj.supabase.co
VITE_PUBLIC_URL=https://portal.lengo360.com
VITE_APP_URL=https://app.lengo360.com
VITE_PORTAL_URL=https://portal.lengo360.com
VITE_LANDING_URL=https://lengo360.com
EOF

# Build
cp .env.production.portal .env.production
npm run build

# Créer l'archive
cd dist
tar -czf ../lengo360-portal.tar.gz .
cd ..
```

### B. Upload vers le serveur

```bash
# Upload des 3 archives
scp lengo360-landing.tar.gz root@[ADRESSE_IP_SERVEUR]:/tmp/
scp lengo360-app.tar.gz root@[ADRESSE_IP_SERVEUR]:/tmp/
scp lengo360-portal.tar.gz root@[ADRESSE_IP_SERVEUR]:/tmp/

# Upload des fichiers .htaccess
scp .htaccess root@[ADRESSE_IP_SERVEUR]:/tmp/htaccess-landing
scp .htaccess-app root@[ADRESSE_IP_SERVEUR]:/tmp/htaccess-app
scp .htaccess-portal root@[ADRESSE_IP_SERVEUR]:/tmp/htaccess-portal
```

### C. Extraction sur le serveur

```bash
# Connexion SSH
ssh root@[ADRESSE_IP_SERVEUR]

# Extraire lengo360.com
cd /var/www/lengo360.com/dist
sudo tar -xzf /tmp/lengo360-landing.tar.gz
sudo cp /tmp/htaccess-landing .htaccess

# Extraire app.lengo360.com
cd /var/www/app.lengo360.com/dist
sudo tar -xzf /tmp/lengo360-app.tar.gz
sudo cp /tmp/htaccess-app .htaccess

# Extraire portal.lengo360.com
cd /var/www/portal.lengo360.com/dist
sudo tar -xzf /tmp/lengo360-portal.tar.gz
sudo cp /tmp/htaccess-portal .htaccess

# Définir les permissions
sudo chown -R www-data:www-data /var/www/lengo360.com/dist
sudo chown -R www-data:www-data /var/www/app.lengo360.com/dist
sudo chown -R www-data:www-data /var/www/portal.lengo360.com/dist

sudo chmod -R 755 /var/www/lengo360.com/dist
sudo chmod -R 755 /var/www/app.lengo360.com/dist
sudo chmod -R 755 /var/www/portal.lengo360.com/dist

# Nettoyer les fichiers temporaires
sudo rm /tmp/lengo360-*.tar.gz
sudo rm /tmp/htaccess-*
```

---

## 6. Script de Déploiement Automatique

Créez un script `deploy.sh` pour automatiser:

```bash
#!/bin/bash

# Configuration
SERVER_IP="[ADRESSE_IP_SERVEUR]"
SERVER_USER="root"

# Couleurs
GREEN='\033[0;32m'
BLUE='\033[0;34m'
RED='\033[0;31m'
NC='\033[0m'

echo -e "${BLUE}=== Déploiement LENGO 360 ===${NC}\n"

# 1. Build Landing
echo -e "${GREEN}[1/6] Build lengo360.com...${NC}"
cp .env.production.landing .env.production
npm run build
cd dist && tar -czf ../lengo360-landing.tar.gz . && cd ..

# 2. Build App
echo -e "${GREEN}[2/6] Build app.lengo360.com...${NC}"
cp .env.production.app .env.production
npm run build
cd dist && tar -czf ../lengo360-app.tar.gz . && cd ..

# 3. Build Portal
echo -e "${GREEN}[3/6] Build portal.lengo360.com...${NC}"
cp .env.production.portal .env.production
npm run build
cd dist && tar -czf ../lengo360-portal.tar.gz . && cd ..

# 4. Upload
echo -e "${GREEN}[4/6] Upload vers le serveur...${NC}"
scp lengo360-landing.tar.gz ${SERVER_USER}@${SERVER_IP}:/tmp/
scp lengo360-app.tar.gz ${SERVER_USER}@${SERVER_IP}:/tmp/
scp lengo360-portal.tar.gz ${SERVER_USER}@${SERVER_IP}:/tmp/
scp .htaccess ${SERVER_USER}@${SERVER_IP}:/tmp/htaccess-landing
scp .htaccess-app ${SERVER_USER}@${SERVER_IP}:/tmp/htaccess-app
scp .htaccess-portal ${SERVER_USER}@${SERVER_IP}:/tmp/htaccess-portal

# 5. Extraction
echo -e "${GREEN}[5/6] Extraction sur le serveur...${NC}"
ssh ${SERVER_USER}@${SERVER_IP} << 'ENDSSH'
# Landing
cd /var/www/lengo360.com/dist
rm -rf *
tar -xzf /tmp/lengo360-landing.tar.gz
cp /tmp/htaccess-landing .htaccess

# App
cd /var/www/app.lengo360.com/dist
rm -rf *
tar -xzf /tmp/lengo360-app.tar.gz
cp /tmp/htaccess-app .htaccess

# Portal
cd /var/www/portal.lengo360.com/dist
rm -rf *
tar -xzf /tmp/lengo360-portal.tar.gz
cp /tmp/htaccess-portal .htaccess

# Permissions
chown -R www-data:www-data /var/www/lengo360.com/dist
chown -R www-data:www-data /var/www/app.lengo360.com/dist
chown -R www-data:www-data /var/www/portal.lengo360.com/dist

chmod -R 755 /var/www/lengo360.com/dist
chmod -R 755 /var/www/app.lengo360.com/dist
chmod -R 755 /var/www/portal.lengo360.com/dist

# Nettoyage
rm /tmp/lengo360-*.tar.gz /tmp/htaccess-*
ENDSSH

# 6. Nettoyage local
echo -e "${GREEN}[6/6] Nettoyage...${NC}"
rm lengo360-*.tar.gz

echo -e "\n${GREEN}✓ Déploiement terminé avec succès!${NC}"
echo -e "${BLUE}URLs:${NC}"
echo -e "  Landing: https://lengo360.com"
echo -e "  App:     https://app.lengo360.com"
echo -e "  Portal:  https://portal.lengo360.com"
```

### Utilisation du script:

```bash
# Rendre le script exécutable
chmod +x deploy.sh

# Modifier l'adresse IP du serveur
nano deploy.sh
# Remplacer [ADRESSE_IP_SERVEUR] par votre IP

# Exécuter le déploiement
./deploy.sh
```

---

## 7. Monitoring et Logs

### Voir les logs en temps réel:

```bash
# Landing
sudo tail -f /var/www/lengo360.com/logs/error.log
sudo tail -f /var/www/lengo360.com/logs/access.log

# App
sudo tail -f /var/www/app.lengo360.com/logs/error.log
sudo tail -f /var/www/app.lengo360.com/logs/access.log

# Portal
sudo tail -f /var/www/portal.lengo360.com/logs/error.log
sudo tail -f /var/www/portal.lengo360.com/logs/access.log

# Apache
sudo tail -f /var/log/apache2/error.log
```

---

## 8. Sécurité et Optimisation

### A. Firewall (UFW)

```bash
sudo ufw allow 22/tcp    # SSH
sudo ufw allow 80/tcp    # HTTP
sudo ufw allow 443/tcp   # HTTPS
sudo ufw enable
sudo ufw status
```

### B. Fail2Ban (Protection contre bruteforce)

```bash
sudo apt install fail2ban -y
sudo systemctl enable fail2ban
sudo systemctl start fail2ban
```

### C. Optimisation Apache

Éditez `/etc/apache2/apache2.conf`:

```apache
# Optimisations de performance
Timeout 60
KeepAlive On
MaxKeepAliveRequests 100
KeepAliveTimeout 5

# Limiter la mémoire
<IfModule mpm_prefork_module>
    StartServers 5
    MinSpareServers 5
    MaxSpareServers 10
    MaxRequestWorkers 150
    MaxConnectionsPerChild 3000
</IfModule>
```

---

## 9. Vérification Finale

Testez tous les domaines:

```bash
# Test HTTPS et redirections
curl -I https://lengo360.com
curl -I https://app.lengo360.com
curl -I https://portal.lengo360.com

# Test redirections www
curl -I https://www.lengo360.com
curl -I https://www.app.lengo360.com
curl -I https://www.portal.lengo360.com

# Test SSL
openssl s_client -connect lengo360.com:443 -servername lengo360.com
```

---

## 10. Maintenance et Mises à Jour

### Déploiement d'une mise à jour:

```bash
# 1. Sur votre machine locale
./deploy.sh

# 2. Vérifier les logs sur le serveur
ssh root@[ADRESSE_IP_SERVEUR]
sudo tail -f /var/www/*/logs/error.log
```

### Backup automatique:

Créez `/root/backup-lengo360.sh`:

```bash
#!/bin/bash
BACKUP_DIR="/backup/lengo360"
DATE=$(date +%Y%m%d-%H%M%S)

mkdir -p ${BACKUP_DIR}

tar -czf ${BACKUP_DIR}/lengo360-${DATE}.tar.gz \
    /var/www/lengo360.com/dist \
    /var/www/app.lengo360.com/dist \
    /var/www/portal.lengo360.com/dist

# Garder seulement les 7 derniers backups
ls -t ${BACKUP_DIR}/lengo360-*.tar.gz | tail -n +8 | xargs rm -f
```

Ajoutez au crontab:

```bash
sudo crontab -e
# Backup quotidien à 2h du matin
0 2 * * * /root/backup-lengo360.sh
```

---

## Support

Pour toute question:
- Email: support@lengo360.com
- Documentation: https://lengo360.com/docs

---

**Version:** 1.0.0
**Dernière mise à jour:** 2024
