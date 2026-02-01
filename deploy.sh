#!/bin/bash

# Configuration
SERVER_IP="VOTRE_ADRESSE_IP_SERVEUR"
SERVER_USER="root"

# Couleurs
GREEN='\033[0;32m'
BLUE='\033[0;34m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo -e "${BLUE}╔════════════════════════════════════════╗${NC}"
echo -e "${BLUE}║   Déploiement LENGO 360 - Multi-App   ║${NC}"
echo -e "${BLUE}╚════════════════════════════════════════╝${NC}\n"

# Vérifier la configuration
if [ "$SERVER_IP" = "VOTRE_ADRESSE_IP_SERVEUR" ]; then
    echo -e "${RED}❌ ERREUR: Veuillez configurer SERVER_IP dans deploy.sh${NC}"
    echo -e "${YELLOW}   Éditez le fichier et remplacez 'VOTRE_ADRESSE_IP_SERVEUR' par votre IP${NC}"
    exit 1
fi

# 1. Build Landing (lengo360.com)
echo -e "${GREEN}[1/9] Build lengo360.com (Landing)...${NC}"
cp .env.production.landing .env.production
npm run build
if [ $? -ne 0 ]; then
    echo -e "${RED}❌ Erreur lors du build landing${NC}"
    exit 1
fi
cd dist && tar -czf ../lengo360-landing.tar.gz . && cd ..
echo -e "${GREEN}   ✓ Build landing terminé${NC}\n"

# 2. Build App (app.lengo360.com)
echo -e "${GREEN}[2/9] Build app.lengo360.com (Application)...${NC}"
cp .env.production.app .env.production
npm run build
if [ $? -ne 0 ]; then
    echo -e "${RED}❌ Erreur lors du build app${NC}"
    exit 1
fi
cd dist && tar -czf ../lengo360-app.tar.gz . && cd ..
echo -e "${GREEN}   ✓ Build app terminé${NC}\n"

# 3. Build Portal (portal.lengo360.com)
echo -e "${GREEN}[3/9] Build portal.lengo360.com (Admin)...${NC}"
cp .env.production.portal .env.production
npm run build
if [ $? -ne 0 ]; then
    echo -e "${RED}❌ Erreur lors du build portal${NC}"
    exit 1
fi
cd dist && tar -czf ../lengo360-portal.tar.gz . && cd ..
echo -e "${GREEN}   ✓ Build portal terminé${NC}\n"

# 4. Vérifier les archives
echo -e "${GREEN}[4/9] Vérification des archives...${NC}"
if [ ! -f "lengo360-landing.tar.gz" ] || [ ! -f "lengo360-app.tar.gz" ] || [ ! -f "lengo360-portal.tar.gz" ]; then
    echo -e "${RED}❌ Erreur: Archives manquantes${NC}"
    exit 1
fi
echo -e "${GREEN}   ✓ Archives créées${NC}"
echo -e "     - lengo360-landing.tar.gz: $(du -h lengo360-landing.tar.gz | cut -f1)"
echo -e "     - lengo360-app.tar.gz:     $(du -h lengo360-app.tar.gz | cut -f1)"
echo -e "     - lengo360-portal.tar.gz:  $(du -h lengo360-portal.tar.gz | cut -f1)\n"

# 5. Upload archives
echo -e "${GREEN}[5/9] Upload des archives vers le serveur...${NC}"
scp lengo360-landing.tar.gz ${SERVER_USER}@${SERVER_IP}:/tmp/
scp lengo360-app.tar.gz ${SERVER_USER}@${SERVER_IP}:/tmp/
scp lengo360-portal.tar.gz ${SERVER_USER}@${SERVER_IP}:/tmp/
if [ $? -ne 0 ]; then
    echo -e "${RED}❌ Erreur lors de l'upload${NC}"
    exit 1
fi
echo -e "${GREEN}   ✓ Archives uploadées${NC}\n"

# 6. Upload .htaccess
echo -e "${GREEN}[6/9] Upload des fichiers .htaccess...${NC}"
scp .htaccess ${SERVER_USER}@${SERVER_IP}:/tmp/htaccess-landing
scp .htaccess-app ${SERVER_USER}@${SERVER_IP}:/tmp/htaccess-app
scp .htaccess-portal ${SERVER_USER}@${SERVER_IP}:/tmp/htaccess-portal
if [ $? -ne 0 ]; then
    echo -e "${RED}❌ Erreur lors de l'upload des .htaccess${NC}"
    exit 1
fi
echo -e "${GREEN}   ✓ Fichiers .htaccess uploadés${NC}\n"

# 7. Backup sur le serveur
echo -e "${GREEN}[7/9] Backup des anciennes versions sur le serveur...${NC}"
ssh ${SERVER_USER}@${SERVER_IP} << 'ENDSSH'
BACKUP_DIR="/backup/lengo360"
DATE=$(date +%Y%m%d-%H%M%S)

mkdir -p ${BACKUP_DIR}

# Backup si les répertoires existent
if [ -d "/var/www/lengo360.com/dist" ] && [ "$(ls -A /var/www/lengo360.com/dist)" ]; then
    tar -czf ${BACKUP_DIR}/landing-${DATE}.tar.gz -C /var/www/lengo360.com dist
fi

if [ -d "/var/www/app.lengo360.com/dist" ] && [ "$(ls -A /var/www/app.lengo360.com/dist)" ]; then
    tar -czf ${BACKUP_DIR}/app-${DATE}.tar.gz -C /var/www/app.lengo360.com dist
fi

if [ -d "/var/www/portal.lengo360.com/dist" ] && [ "$(ls -A /var/www/portal.lengo360.com/dist)" ]; then
    tar -czf ${BACKUP_DIR}/portal-${DATE}.tar.gz -C /var/www/portal.lengo360.com dist
fi

# Garder seulement les 7 derniers backups
ls -t ${BACKUP_DIR}/*.tar.gz 2>/dev/null | tail -n +8 | xargs rm -f 2>/dev/null

echo "Backup créé dans ${BACKUP_DIR}"
ENDSSH
echo -e "${GREEN}   ✓ Backup terminé${NC}\n"

# 8. Extraction et déploiement
echo -e "${GREEN}[8/9] Extraction et déploiement sur le serveur...${NC}"
ssh ${SERVER_USER}@${SERVER_IP} << 'ENDSSH'
# Créer les répertoires si nécessaire
mkdir -p /var/www/lengo360.com/{dist,logs}
mkdir -p /var/www/app.lengo360.com/{dist,logs}
mkdir -p /var/www/portal.lengo360.com/{dist,logs}

# Landing (lengo360.com)
echo "Déploiement de lengo360.com..."
cd /var/www/lengo360.com/dist
rm -rf *
tar -xzf /tmp/lengo360-landing.tar.gz
cp /tmp/htaccess-landing .htaccess

# App (app.lengo360.com)
echo "Déploiement de app.lengo360.com..."
cd /var/www/app.lengo360.com/dist
rm -rf *
tar -xzf /tmp/lengo360-app.tar.gz
cp /tmp/htaccess-app .htaccess

# Portal (portal.lengo360.com)
echo "Déploiement de portal.lengo360.com..."
cd /var/www/portal.lengo360.com/dist
rm -rf *
tar -xzf /tmp/lengo360-portal.tar.gz
cp /tmp/htaccess-portal .htaccess

# Permissions
echo "Application des permissions..."
chown -R www-data:www-data /var/www/lengo360.com/dist
chown -R www-data:www-data /var/www/app.lengo360.com/dist
chown -R www-data:www-data /var/www/portal.lengo360.com/dist

chmod -R 755 /var/www/lengo360.com/dist
chmod -R 755 /var/www/app.lengo360.com/dist
chmod -R 755 /var/www/portal.lengo360.com/dist

# Nettoyage
echo "Nettoyage des fichiers temporaires..."
rm /tmp/lengo360-*.tar.gz /tmp/htaccess-*

echo "Déploiement terminé!"
ENDSSH
echo -e "${GREEN}   ✓ Déploiement terminé${NC}\n"

# 9. Nettoyage local
echo -e "${GREEN}[9/9] Nettoyage local...${NC}"
rm lengo360-*.tar.gz
echo -e "${GREEN}   ✓ Nettoyage terminé${NC}\n"

# Résumé
echo -e "${BLUE}╔════════════════════════════════════════╗${NC}"
echo -e "${BLUE}║    Déploiement terminé avec succès!    ║${NC}"
echo -e "${BLUE}╚════════════════════════════════════════╝${NC}\n"
echo -e "${GREEN}Sites déployés:${NC}"
echo -e "  ${BLUE}→${NC} Landing: ${YELLOW}https://lengo360.com${NC}"
echo -e "  ${BLUE}→${NC} App:     ${YELLOW}https://app.lengo360.com${NC}"
echo -e "  ${BLUE}→${NC} Portal:  ${YELLOW}https://portal.lengo360.com${NC}\n"
echo -e "${GREEN}Pour voir les logs:${NC}"
echo -e "  ssh ${SERVER_USER}@${SERVER_IP} 'tail -f /var/www/*/logs/error.log'\n"
