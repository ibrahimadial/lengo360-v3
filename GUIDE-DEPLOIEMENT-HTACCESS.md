# Guide de Déploiement - Configuration .htaccess

## Problème 404 en Production

Si vous voyez "Not Found - 404" sur `app.lengo360.com` ou `portal.lengo360.com`, c'est que les fichiers `.htaccess` ne sont pas correctement configurés.

---

## Solution : Configuration des fichiers .htaccess par domaine

Vous devez copier le bon fichier `.htaccess` selon le domaine :

### 1. Pour lengo360.com (Landing Page)

```bash
# Dans le dossier racine de lengo360.com
cp .htaccess-landing .htaccess
```

Ou utilisez directement le fichier `.htaccess` présent dans le build.

### 2. Pour app.lengo360.com (Application Principale)

```bash
# Dans le dossier racine de app.lengo360.com
cp .htaccess-app .htaccess
```

**Contenu du fichier pour app.lengo360.com :**
```apache
# Enable Rewrite Engine
<IfModule mod_rewrite.c>
    RewriteEngine On
    RewriteBase /

    # Force HTTPS
    RewriteCond %{HTTPS} off
    RewriteRule ^(.*)$ https://%{HTTP_HOST}%{REQUEST_URI} [L,R=301]

    # Handle Single Page Application (SPA) Routing
    RewriteCond %{REQUEST_FILENAME} !-f
    RewriteCond %{REQUEST_FILENAME} !-d
    RewriteRule ^ index.html [L]
</IfModule>

# Custom Error Pages
ErrorDocument 404 /index.html
ErrorDocument 500 /index.html
```

### 3. Pour portal.lengo360.com (Portail Admin)

```bash
# Dans le dossier racine de portal.lengo360.com
cp .htaccess-portal .htaccess
```

**Contenu du fichier pour portal.lengo360.com :**
```apache
# Enable Rewrite Engine
<IfModule mod_rewrite.c>
    RewriteEngine On
    RewriteBase /

    # Force HTTPS
    RewriteCond %{HTTPS} off
    RewriteRule ^(.*)$ https://%{HTTP_HOST}%{REQUEST_URI} [L,R=301]

    # Handle Single Page Application (SPA) Routing
    RewriteCond %{REQUEST_FILENAME} !-f
    RewriteCond %{REQUEST_FILENAME} !-d
    RewriteRule ^ index.html [L]
</IfModule>

# Custom Error Pages
ErrorDocument 403 /portal-login
ErrorDocument 404 /portal-login
```

---

## Vérification de la Configuration

### Étape 1 : Vérifier que mod_rewrite est activé

```bash
# Sur Apache, vérifiez que mod_rewrite est activé
apache2ctl -M | grep rewrite
# Devrait afficher : rewrite_module (shared)
```

Si non activé :
```bash
sudo a2enmod rewrite
sudo systemctl restart apache2
```

### Étape 2 : Vérifier les permissions

```bash
# Le fichier .htaccess doit être lisible
chmod 644 .htaccess
```

### Étape 3 : Vérifier la configuration Apache

Dans votre VirtualHost, assurez-vous que `AllowOverride` est activé :

```apache
<Directory /var/www/html/app.lengo360.com>
    Options -Indexes +FollowSymLinks
    AllowOverride All
    Require all granted
</Directory>
```

### Étape 4 : Tester la configuration

```bash
# Testez la configuration Apache
sudo apache2ctl configtest

# Rechargez Apache
sudo systemctl reload apache2
```

---

## Structure des Fichiers sur le Serveur

```
Serveur Web
├── lengo360.com/
│   ├── index.html
│   ├── .htaccess (copie de .htaccess)
│   └── assets/
│
├── app.lengo360.com/
│   ├── index.html
│   ├── .htaccess (copie de .htaccess-app)
│   └── assets/
│
└── portal.lengo360.com/
    ├── index.html
    ├── .htaccess (copie de .htaccess-portal)
    └── assets/
```

---

## Déploiement Automatique via FTP/SSH

### Option 1 : Déploiement Manuel

1. Buildez le projet : `npm run build`
2. Uploadez le contenu de `dist/` vers votre serveur
3. Copiez le bon fichier `.htaccess-*` et renommez-le en `.htaccess`

### Option 2 : Script de Déploiement

Créez un script `deploy-app.sh` :

```bash
#!/bin/bash

# Build le projet
npm run build

# Copie vers app.lengo360.com
rsync -avz --delete \
  --exclude='.htaccess' \
  dist/ user@server:/var/www/app.lengo360.com/

# Copie le bon .htaccess
scp .htaccess-app user@server:/var/www/app.lengo360.com/.htaccess

echo "✅ Déploiement terminé sur app.lengo360.com"
```

Créez un script `deploy-portal.sh` :

```bash
#!/bin/bash

# Build le projet
npm run build

# Copie vers portal.lengo360.com
rsync -avz --delete \
  --exclude='.htaccess' \
  dist/ user@server:/var/www/portal.lengo360.com/

# Copie le bon .htaccess
scp .htaccess-portal user@server:/var/www/portal.lengo360.com/.htaccess

echo "✅ Déploiement terminé sur portal.lengo360.com"
```

---

## Dépannage

### Erreur : "Internal Server Error 500"

- Vérifiez les logs Apache : `tail -f /var/log/apache2/error.log`
- Le problème peut être une directive non supportée dans `.htaccess`
- Vérifiez que `mod_rewrite` est activé

### Erreur : "404 Not Found" persiste

1. Vérifiez que le fichier `.htaccess` existe dans le bon dossier :
   ```bash
   ls -la /var/www/app.lengo360.com/.htaccess
   ```

2. Vérifiez le contenu du fichier :
   ```bash
   cat /var/www/app.lengo360.com/.htaccess
   ```

3. Vérifiez la configuration Apache AllowOverride :
   ```bash
   grep -r "AllowOverride" /etc/apache2/sites-enabled/
   ```

### Erreur : "403 Forbidden"

- Vérifiez les permissions des fichiers :
  ```bash
  chmod 644 /var/www/app.lengo360.com/.htaccess
  chmod 755 /var/www/app.lengo360.com/
  ```

---

## Contact Support

Si le problème persiste :
1. Vérifiez les logs Apache
2. Testez avec un `.htaccess` minimal
3. Contactez votre hébergeur pour vérifier la configuration du serveur
