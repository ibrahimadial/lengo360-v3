#!/bin/bash

# Script de test CSP pour Lengo 360
# Usage: ./test-csp.sh [domain]
# Exemple: ./test-csp.sh lengo360.com

# Couleurs
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Domaine par défaut
DOMAIN="${1:-lengo360.com}"
URL="https://${DOMAIN}"

echo ""
echo "🔍 Test CSP - Lengo 360"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "🌐 URL testée : ${URL}"
echo ""

# Test 1 : Vérifier si le site répond
echo "📡 Test 1 : Connexion au site..."
if curl -s -o /dev/null -w "%{http_code}" "${URL}" | grep -q "200\|301\|302"; then
    echo -e "${GREEN}✅ Site accessible${NC}"
else
    echo -e "${RED}❌ Site inaccessible${NC}"
    exit 1
fi
echo ""

# Test 2 : Récupérer les headers
echo "📋 Test 2 : Récupération des headers HTTP..."
HEADERS=$(curl -sI "${URL}")
echo -e "${GREEN}✅ Headers récupérés${NC}"
echo ""

# Test 3 : Vérifier CSP
echo "🔐 Test 3 : Vérification Content-Security-Policy..."
CSP=$(echo "$HEADERS" | grep -i "content-security-policy:" | cut -d ':' -f 2-)

if [ -z "$CSP" ]; then
    echo -e "${RED}❌ Aucun header CSP trouvé !${NC}"
    echo ""
    echo -e "${YELLOW}⚠️  La CSP n'est pas configurée sur Cloudflare.${NC}"
    echo ""
    echo "👉 Actions requises :"
    echo "   1. Connectez-vous à Cloudflare"
    echo "   2. Sélectionnez ${DOMAIN}"
    echo "   3. Allez dans Rules → Transform Rules"
    echo "   4. Ajoutez le header Content-Security-Policy"
    echo ""
    echo "📖 Consultez : CSP-CLOUDFLARE-URGENT.md"
    echo ""
    exit 1
else
    echo -e "${GREEN}✅ Header CSP trouvé !${NC}"
    echo ""
fi

# Test 4 : Vérifier les domaines autorisés
echo "🔍 Test 4 : Vérification des domaines autorisés..."
echo ""

# Tidio
if echo "$CSP" | grep -q "tidio.co"; then
    echo -e "${GREEN}✅ Tidio (tidio.co) : AUTORISÉ${NC}"
else
    echo -e "${RED}❌ Tidio (tidio.co) : BLOQUÉ${NC}"
fi

# Axeptio
if echo "$CSP" | grep -q "axept.io"; then
    echo -e "${GREEN}✅ Axeptio (axept.io) : AUTORISÉ${NC}"
else
    echo -e "${RED}❌ Axeptio (axept.io) : BLOQUÉ${NC}"
fi

# Cloudflare Turnstile
if echo "$CSP" | grep -q "cloudflare"; then
    echo -e "${GREEN}✅ Cloudflare (challenges.cloudflare.com) : AUTORISÉ${NC}"
else
    echo -e "${RED}❌ Cloudflare (challenges.cloudflare.com) : BLOQUÉ${NC}"
fi

# Supabase
if echo "$CSP" | grep -q "supabase"; then
    echo -e "${GREEN}✅ Supabase (*.supabase.co) : AUTORISÉ${NC}"
else
    echo -e "${YELLOW}⚠️  Supabase (*.supabase.co) : NON TROUVÉ${NC}"
fi

echo ""

# Test 5 : Afficher la CSP complète
echo "📜 CSP complète :"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "$CSP" | fold -w 80
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

# Résumé
echo "📊 Résumé :"
TIDIO_OK=$(echo "$CSP" | grep -q "tidio.co" && echo "1" || echo "0")
AXEPTIO_OK=$(echo "$CSP" | grep -q "axept.io" && echo "1" || echo "0")
CLOUDFLARE_OK=$(echo "$CSP" | grep -q "cloudflare" && echo "1" || echo "0")

TOTAL=$((TIDIO_OK + AXEPTIO_OK + CLOUDFLARE_OK))

if [ $TOTAL -eq 3 ]; then
    echo -e "${GREEN}✅ Configuration CSP complète ! (3/3)${NC}"
    echo ""
    echo "🎉 Tous les widgets devraient fonctionner."
elif [ $TOTAL -gt 0 ]; then
    echo -e "${YELLOW}⚠️  Configuration CSP partielle (${TOTAL}/3)${NC}"
    echo ""
    echo "📝 Domaines manquants à ajouter :"
    [ $TIDIO_OK -eq 0 ] && echo "   - https://code.tidio.co et https://*.tidio.co"
    [ $AXEPTIO_OK -eq 0 ] && echo "   - https://static.axept.io et https://*.axept.io"
    [ $CLOUDFLARE_OK -eq 0 ] && echo "   - https://challenges.cloudflare.com"
else
    echo -e "${RED}❌ Configuration CSP incomplète (0/3)${NC}"
    echo ""
    echo "👉 Vous devez ajouter ces domaines à la CSP :"
    echo "   - https://code.tidio.co et https://*.tidio.co"
    echo "   - https://static.axept.io et https://*.axept.io"
    echo "   - https://challenges.cloudflare.com"
fi

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "💡 Pour plus d'infos : Consultez CSP-CLOUDFLARE-URGENT.md"
echo "🌐 Pour tester visuellement : Ouvrez test-csp.html dans votre navigateur"
echo ""
