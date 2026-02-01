# Guide de Démarrage Rapide - LENGO 360

## Configuration DNS

Ajoutez ces enregistrements DNS chez votre registrar:

```
Type   Nom      Valeur
──────────────────────────────────────
A      @        [VOTRE_IP_SERVEUR]
A      app      [VOTRE_IP_SERVEUR]
A      portal   [VOTRE_IP_SERVEUR]
```

## Installation sur le Serveur

```bash
# 1. Connexion SSH
ssh root@[VOTRE_IP_SERVEUR]

# 2. Installer Apache et les modules
sudo apt update
sudo apt install apache2 -y
sudo a2enmod rewrite headers deflate expires ssl
sudo systemctl restart apache2

# 3. Créer les répertoires
sudo mkdir -p /var/www/lengo360.com/{dist,logs}
sudo mkdir -p /var/www/app.lengo360.com/{dist,logs}
sudo mkdir -p /var/www/portal.lengo360.com/{dist,logs}

# 4. Créer les VirtualHosts
# Copiez le contenu des sections 3.1, 3.2, 3.3 du DEPLOY-SERVER-GUIDE.md

# 5. Activer les sites
sudo a2ensite lengo360.conf app.lengo360.conf portal.lengo360.conf
sudo a2dissite 000-default.conf
sudo apache2ctl configtest
sudo systemctl restart apache2

# 6. Installer les certificats SSL
sudo apt install certbot python3-certbot-apache -y
sudo certbot --apache -d lengo360.com -d www.lengo360.com
sudo certbot --apache -d app.lengo360.com -d www.app.lengo360.com
sudo certbot --apache -d portal.lengo360.com -d www.portal.lengo360.com
```

## Déploiement depuis votre Machine Locale

```bash
# 1. Configurer le script de déploiement
nano deploy.sh
# Remplacer: SERVER_IP="VOTRE_ADRESSE_IP_SERVEUR"

# 2. Rendre le script exécutable
chmod +x deploy.sh

# 3. Lancer le déploiement
./deploy.sh
```

Le script va automatiquement:
- Builder les 3 applications
- Uploader vers le serveur
- Extraire et configurer les fichiers
- Appliquer les permissions

## Vérification

Testez les 3 domaines dans votre navigateur:

- https://lengo360.com
- https://app.lengo360.com
- https://portal.lengo360.com

## En cas de problème

```bash
# Voir les logs Apache
ssh root@[VOTRE_IP_SERVEUR]
sudo tail -f /var/log/apache2/error.log

# Voir les logs de l'application
sudo tail -f /var/www/lengo360.com/logs/error.log
sudo tail -f /var/www/app.lengo360.com/logs/error.log
sudo tail -f /var/www/portal.lengo360.com/logs/error.log

# Tester la configuration Apache
sudo apache2ctl configtest

# Redémarrer Apache
sudo systemctl restart apache2
```

## Prochaines Étapes

1. Configurer le firewall (UFW)
2. Installer Fail2Ban pour la sécurité
3. Configurer les backups automatiques
4. Optimiser les performances Apache

Consultez le fichier `DEPLOY-SERVER-GUIDE.md` pour plus de détails.
