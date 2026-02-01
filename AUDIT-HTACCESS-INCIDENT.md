# Audit de l'Incident .htaccess - 26 Janvier 2026

## Résumé de l'Incident

Le fichier `.htaccess` principal a été corrompu et remplacé par un message d'erreur HTML au lieu de contenir la configuration Apache valide.

---

## Diagnostic

### Fichier Corrompu

**Fichier:** `.htaccess` (racine du projet)

**Contenu trouvé:**
```
Not Found - 404

The requested URL was not found on this server.
```

**Impact:** Ce fichier invalide a causé l'erreur 404 sur tous les domaines après le déploiement.

---

## Cause Probable

Le fichier `.htaccess` a été écrasé accidentellement avec le contenu d'une page d'erreur 404 HTML. Cela a pu se produire de plusieurs façons :

1. **Copie accidentelle** : Lors d'une tentative de résolution d'une erreur 404, le message d'erreur a été copié dans le fichier
2. **Éditeur de texte** : Ouverture simultanée du message d'erreur et du fichier .htaccess
3. **Script automatique** : Un processus ou script qui a mal interprété une erreur
4. **Manipulation manuelle** : Édition directe du fichier pendant le debugging

---

## Actions Correctives Appliquées

### 1. Restauration du Fichier Principal

Le fichier `.htaccess` a été restauré avec la configuration correcte :
- Support SPA routing (RewriteRule vers index.html)
- Headers de sécurité (CSP, X-Frame-Options, etc.)
- Compression GZIP
- Cache navigateur
- ErrorDocument 404/500 vers /index.html
- Protection des fichiers sensibles

### 2. Vérification des Fichiers Spécifiques

Les fichiers suivants sont intacts et corrects :
- `.htaccess-app` (pour app.lengo360.com) ✅
- `.htaccess-portal` (pour portal.lengo360.com) ✅
- `.htaccess-security` (configuration de sécurité) ✅

### 3. Rebuild Complet

Un nouveau build a été effectué avec le fichier .htaccess corrigé.

---

## Configuration Correcte par Domaine

### lengo360.com (Landing Page)
Utilisez le fichier `.htaccess` (maintenant restauré)

### app.lengo360.com
Utilisez le fichier `.htaccess-app`
- Bloque les routes portal
- Redirige vers app.lengo360.com

### portal.lengo360.com
Utilisez le fichier `.htaccess-portal`
- ErrorDocument pointe vers /portal-login
- Sécurité renforcée pour admin
- Headers HSTS strictes

---

## Recommandations pour Éviter la Récurrence

### 1. Sauvegarde Automatique

Créez un script de backup avant chaque déploiement :

```bash
#!/bin/bash
# backup-htaccess.sh

DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="backups/htaccess"

mkdir -p $BACKUP_DIR

cp .htaccess "$BACKUP_DIR/.htaccess.$DATE"
cp .htaccess-app "$BACKUP_DIR/.htaccess-app.$DATE"
cp .htaccess-portal "$BACKUP_DIR/.htaccess-portal.$DATE"

echo "✅ Sauvegarde créée dans $BACKUP_DIR"
```

### 2. Validation Avant Déploiement

Ajoutez un script de validation :

```bash
#!/bin/bash
# validate-htaccess.sh

echo "🔍 Validation des fichiers .htaccess..."

# Vérifie que ce n'est pas un message d'erreur HTML
if grep -q "Not Found" .htaccess; then
    echo "❌ ERREUR: .htaccess contient un message d'erreur!"
    exit 1
fi

# Vérifie la présence des directives essentielles
if ! grep -q "RewriteEngine On" .htaccess; then
    echo "❌ ERREUR: RewriteEngine manquant!"
    exit 1
fi

if ! grep -q "RewriteRule" .htaccess; then
    echo "❌ ERREUR: RewriteRule manquant!"
    exit 1
fi

echo "✅ Validation réussie!"
```

### 3. Protection en Lecture Seule (Optionnel)

Après déploiement, protégez le fichier :

```bash
chmod 444 .htaccess
```

### 4. Versionning Git

Assurez-vous que `.htaccess` est bien versionné dans Git :

```bash
# Vérifiez que .htaccess n'est pas dans .gitignore
grep -v "^#" .gitignore | grep htaccess

# Si trouvé, retirez-le de .gitignore
```

### 5. Monitoring Post-Déploiement

Ajoutez un test automatique après déploiement :

```bash
#!/bin/bash
# test-deployment.sh

echo "🧪 Test du déploiement..."

# Test lengo360.com
HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" https://lengo360.com)
if [ $HTTP_CODE -eq 200 ]; then
    echo "✅ lengo360.com OK"
else
    echo "❌ lengo360.com retourne $HTTP_CODE"
fi

# Test app.lengo360.com
HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" https://app.lengo360.com)
if [ $HTTP_CODE -eq 200 ]; then
    echo "✅ app.lengo360.com OK"
else
    echo "❌ app.lengo360.com retourne $HTTP_CODE"
fi

# Test portal.lengo360.com
HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" https://portal.lengo360.com/portal-login)
if [ $HTTP_CODE -eq 200 ]; then
    echo "✅ portal.lengo360.com OK"
else
    echo "❌ portal.lengo360.com retourne $HTTP_CODE"
fi
```

---

## Procédure de Déploiement Sécurisée

### Avant Chaque Déploiement

1. **Sauvegarde**
   ```bash
   ./backup-htaccess.sh
   ```

2. **Validation**
   ```bash
   ./validate-htaccess.sh
   ```

3. **Build**
   ```bash
   npm run build
   ```

4. **Déploiement**
   - Pour landing : copier `.htaccess`
   - Pour app : copier `.htaccess-app` et renommer en `.htaccess`
   - Pour portal : copier `.htaccess-portal` et renommer en `.htaccess`

5. **Test Post-Déploiement**
   ```bash
   ./test-deployment.sh
   ```

---

## État Actuel

| Fichier | État | Action |
|---------|------|--------|
| `.htaccess` | ✅ Restauré | Prêt pour déploiement |
| `.htaccess-app` | ✅ Correct | Prêt pour déploiement |
| `.htaccess-portal` | ✅ Correct | Prêt pour déploiement |
| `dist/` | ✅ Rebuild | Build avec .htaccess corrigé |

---

## Actions Immédiates sur le Serveur

### Si l'erreur 404 persiste sur le serveur :

1. **Vérifiez le contenu du .htaccess sur le serveur**
   ```bash
   cat /var/www/app.lengo360.com/.htaccess
   ```

2. **Si corrompu, remplacez immédiatement**
   ```bash
   # Sauvegardez d'abord
   cp /var/www/app.lengo360.com/.htaccess /var/www/app.lengo360.com/.htaccess.corrupted

   # Uploadez le bon fichier depuis votre build
   scp .htaccess-app user@server:/var/www/app.lengo360.com/.htaccess
   ```

3. **Rechargez Apache**
   ```bash
   sudo systemctl reload apache2
   ```

4. **Testez immédiatement**
   ```bash
   curl -I https://app.lengo360.com
   ```

---

## Contact

En cas de problème persistant :
1. Vérifiez les logs Apache : `/var/log/apache2/error.log`
2. Vérifiez la configuration Apache : `AllowOverride All`
3. Vérifiez que mod_rewrite est activé : `a2enmod rewrite`

---

**Incident résolu le:** 26 Janvier 2026
**Fichiers restaurés:** `.htaccess`
**Status:** ✅ Corrigé et prêt pour redéploiement
