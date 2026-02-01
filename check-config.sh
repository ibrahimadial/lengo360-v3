#!/bin/bash

# Couleurs
GREEN='\033[0;32m'
BLUE='\033[0;34m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo -e "${BLUE}╔════════════════════════════════════════╗${NC}"
echo -e "${BLUE}║   Vérification Configuration LENGO 360  ║${NC}"
echo -e "${BLUE}╚════════════════════════════════════════╝${NC}\n"

ERRORS=0

# 1. Vérifier les fichiers .env
echo -e "${BLUE}[1] Vérification des fichiers .env...${NC}"

if [ -f ".env.production.landing" ]; then
    echo -e "${GREEN}   ✓ .env.production.landing existe${NC}"
else
    echo -e "${RED}   ✗ .env.production.landing manquant${NC}"
    ERRORS=$((ERRORS + 1))
fi

if [ -f ".env.production.app" ]; then
    echo -e "${GREEN}   ✓ .env.production.app existe${NC}"
else
    echo -e "${RED}   ✗ .env.production.app manquant${NC}"
    ERRORS=$((ERRORS + 1))
fi

if [ -f ".env.production.portal" ]; then
    echo -e "${GREEN}   ✓ .env.production.portal existe${NC}"
else
    echo -e "${RED}   ✗ .env.production.portal manquant${NC}"
    ERRORS=$((ERRORS + 1))
fi

# 2. Vérifier les fichiers .htaccess
echo -e "\n${BLUE}[2] Vérification des fichiers .htaccess...${NC}"

if [ -f ".htaccess" ]; then
    echo -e "${GREEN}   ✓ .htaccess existe${NC}"
else
    echo -e "${RED}   ✗ .htaccess manquant${NC}"
    ERRORS=$((ERRORS + 1))
fi

if [ -f ".htaccess-app" ]; then
    echo -e "${GREEN}   ✓ .htaccess-app existe${NC}"
else
    echo -e "${RED}   ✗ .htaccess-app manquant${NC}"
    ERRORS=$((ERRORS + 1))
fi

if [ -f ".htaccess-portal" ]; then
    echo -e "${GREEN}   ✓ .htaccess-portal existe${NC}"
else
    echo -e "${RED}   ✗ .htaccess-portal manquant${NC}"
    ERRORS=$((ERRORS + 1))
fi

# 3. Vérifier le script de déploiement
echo -e "\n${BLUE}[3] Vérification du script de déploiement...${NC}"

if [ -f "deploy.sh" ]; then
    echo -e "${GREEN}   ✓ deploy.sh existe${NC}"

    if [ -x "deploy.sh" ]; then
        echo -e "${GREEN}   ✓ deploy.sh est exécutable${NC}"
    else
        echo -e "${YELLOW}   ⚠ deploy.sh n'est pas exécutable${NC}"
        echo -e "${YELLOW}     Exécutez: chmod +x deploy.sh${NC}"
    fi

    # Vérifier si l'IP est configurée
    if grep -q "VOTRE_ADRESSE_IP_SERVEUR" "deploy.sh"; then
        echo -e "${RED}   ✗ SERVER_IP non configuré dans deploy.sh${NC}"
        echo -e "${YELLOW}     Éditez deploy.sh et remplacez 'VOTRE_ADRESSE_IP_SERVEUR'${NC}"
        ERRORS=$((ERRORS + 1))
    else
        echo -e "${GREEN}   ✓ SERVER_IP configuré${NC}"
    fi
else
    echo -e "${RED}   ✗ deploy.sh manquant${NC}"
    ERRORS=$((ERRORS + 1))
fi

# 4. Vérifier les dépendances
echo -e "\n${BLUE}[4] Vérification des dépendances...${NC}"

if command -v npm &> /dev/null; then
    echo -e "${GREEN}   ✓ npm installé ($(npm --version))${NC}"
else
    echo -e "${RED}   ✗ npm non installé${NC}"
    ERRORS=$((ERRORS + 1))
fi

if command -v node &> /dev/null; then
    echo -e "${GREEN}   ✓ node installé ($(node --version))${NC}"
else
    echo -e "${RED}   ✗ node non installé${NC}"
    ERRORS=$((ERRORS + 1))
fi

if [ -d "node_modules" ]; then
    echo -e "${GREEN}   ✓ node_modules existe${NC}"
else
    echo -e "${YELLOW}   ⚠ node_modules manquant${NC}"
    echo -e "${YELLOW}     Exécutez: npm install${NC}"
fi

# 5. Vérifier la connexion SSH (optionnel)
echo -e "\n${BLUE}[5] Test connexion SSH (optionnel)...${NC}"

if [ -f "deploy.sh" ] && ! grep -q "VOTRE_ADRESSE_IP_SERVEUR" "deploy.sh"; then
    SERVER_IP=$(grep "SERVER_IP=" deploy.sh | cut -d'"' -f2)
    SERVER_USER=$(grep "SERVER_USER=" deploy.sh | cut -d'"' -f2)

    echo -e "${YELLOW}   Test de connexion à ${SERVER_USER}@${SERVER_IP}...${NC}"

    if ssh -o ConnectTimeout=5 -o BatchMode=yes ${SERVER_USER}@${SERVER_IP} exit 2>/dev/null; then
        echo -e "${GREEN}   ✓ Connexion SSH réussie${NC}"
    else
        echo -e "${YELLOW}   ⚠ Impossible de se connecter en SSH${NC}"
        echo -e "${YELLOW}     Vérifiez vos clés SSH ou la connectivité réseau${NC}"
    fi
else
    echo -e "${YELLOW}   ⊘ Test ignoré (SERVER_IP non configuré)${NC}"
fi

# 6. Vérifier les guides
echo -e "\n${BLUE}[6] Vérification des guides...${NC}"

if [ -f "DEPLOY-SERVER-GUIDE.md" ]; then
    echo -e "${GREEN}   ✓ DEPLOY-SERVER-GUIDE.md existe${NC}"
else
    echo -e "${YELLOW}   ⚠ DEPLOY-SERVER-GUIDE.md manquant${NC}"
fi

if [ -f "QUICK-START.md" ]; then
    echo -e "${GREEN}   ✓ QUICK-START.md existe${NC}"
else
    echo -e "${YELLOW}   ⚠ QUICK-START.md manquant${NC}"
fi

# Résumé
echo -e "\n${BLUE}╔════════════════════════════════════════╗${NC}"
if [ $ERRORS -eq 0 ]; then
    echo -e "${BLUE}║${GREEN}     Configuration prête!              ${BLUE}║${NC}"
    echo -e "${BLUE}╚════════════════════════════════════════╝${NC}\n"
    echo -e "${GREEN}Tout est en ordre! Vous pouvez lancer:${NC}"
    echo -e "  ${YELLOW}./deploy.sh${NC}\n"
    exit 0
else
    echo -e "${BLUE}║${RED}     ${ERRORS} erreur(s) trouvée(s)            ${BLUE}║${NC}"
    echo -e "${BLUE}╚════════════════════════════════════════╝${NC}\n"
    echo -e "${RED}Corrigez les erreurs ci-dessus avant de déployer.${NC}\n"
    exit 1
fi
