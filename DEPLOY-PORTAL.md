# Guide de Déploiement - Portail Admin

## 🎯 Problème Résolu

L'URL `https://portal.lengo360.com/portal/login` était incorrecte et causait une erreur 401.

### ✅ URL Correcte
- **AVANT** : `https://portal.lengo360.com/portal/login` ❌
- **APRÈS** : `https://portal.lengo360.com/portal-login` ✅

Le fichier `.htaccess-portal` a été mis à jour pour rediriger automatiquement les anciennes URLs vers la bonne.

## 🔐 Identifiants Admin

### Compte 1 : Super Admin
- **Username** : `admin`
- **Password** : `Admin@Lengo360`
- **Email** : admin@lengo360.com
- **Rôle** : Super Admin

### Compte 2 : Admin Ibrahima
- **Username** : `ibrahima`
- **Password** : `Lengo360@2024`
- **Email** : ibrahima@lengo360.com
- **Rôle** : Super Admin

## 📦 Déploiement sur portal.lengo360.com

### Étape 1 : Build de l'application
```bash
npm run build
```

### Étape 2 : Copier le bon fichier .htaccess
```bash
# Dans le dossier dist/
cp .htaccess-portal dist/.htaccess
```

### Étape 3 : Déployer sur le serveur
```bash
# Méthode 1 : Via rsync (recommandé)
rsync -avz --delete dist/ user@server:/var/www/portal.lengo360.com/

# Méthode 2 : Via FTP
# Uploadez tout le contenu du dossier dist/ vers la racine de portal.lengo360.com
# N'oubliez pas le fichier .htaccess !
```

### Étape 4 : Vérifier les permissions
```bash
# Sur le serveur
cd /var/www/portal.lengo360.com
chmod 644 .htaccess
chmod 644 index.html
chmod -R 755 assets/
```

### Étape 5 : Redémarrer Apache (si nécessaire)
```bash
sudo systemctl restart apache2
```

## 🔧 Configuration Apache

Assurez-vous que ces modules sont activés :

```bash
sudo a2enmod rewrite
sudo a2enmod headers
sudo a2enmod deflate
sudo systemctl restart apache2
```

## 🧪 Tests Post-Déploiement

### Test 1 : Vérifier les redirections
```bash
# Test redirection /portal/login → /portal-login
curl -I https://portal.lengo360.com/portal/login
# Doit retourner : 301 → /portal-login

# Test redirection root → /portal-login
curl -I https://portal.lengo360.com/
# Doit retourner : 301 → /portal-login
```

### Test 2 : Tester la connexion
1. Ouvrez `https://portal.lengo360.com/portal-login`
2. Utilisez les identifiants admin
3. Vous devriez être redirigé vers `/portal`

### Test 3 : Vérifier l'API
```bash
curl -X POST "https://hqhxrjpunbazunkvvfuj.supabase.co/functions/v1/portal-admin-login" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer votre-anon-key" \
  -d '{"username":"admin","password":"Admin@Lengo360"}'
```

Réponse attendue :
```json
{
  "success": true,
  "admin": {
    "id": "...",
    "username": "admin",
    "email": "admin@lengo360.com",
    "full_name": "Super Administrateur",
    "role": "super_admin",
    "permissions": ["all"]
  }
}
```

## 🚨 Dépannage

### Problème : 404 sur toutes les routes
**Cause** : Le fichier .htaccess n'est pas présent ou mod_rewrite n'est pas activé

**Solution** :
```bash
# Vérifier que .htaccess existe
ls -la /var/www/portal.lengo360.com/.htaccess

# Activer mod_rewrite
sudo a2enmod rewrite
sudo systemctl restart apache2
```

### Problème : Erreur 401 Invalid credentials
**Causes possibles** :
1. Mot de passe incorrect (vérifiez la casse)
2. Espaces dans le username/password
3. Problème de connexion à Supabase

**Solution** :
- Utilisez EXACTEMENT : `admin` / `Admin@Lengo360`
- Pas d'espaces avant ou après
- Ouvrez la console (F12) pour voir les logs de debug

### Problème : Headers de sécurité non appliqués
**Solution** :
```bash
sudo a2enmod headers
sudo systemctl restart apache2
```

### Problème : Compression non active
**Solution** :
```bash
sudo a2enmod deflate
sudo systemctl restart apache2
```

## 📊 URLs de l'Écosystème

| Service | URL | Fichier .htaccess |
|---------|-----|-------------------|
| Site principal | https://lengo360.com | `.htaccess` |
| Application | https://app.lengo360.com | `.htaccess-app` |
| **Portail Admin** | **https://portal.lengo360.com** | **`.htaccess-portal`** |

## 🔒 Sécurité

Le portail admin dispose de sécurités renforcées :
- ✅ HSTS activé (1 an)
- ✅ X-Frame-Options: DENY
- ✅ Strict CSP
- ✅ Rate limiting (100 req/10s)
- ✅ Redirections automatiques
- ✅ Protection fichiers sensibles

### IP Restriction (Optionnelle mais recommandée)

Pour limiter l'accès au portail à certaines IPs :

1. Éditez `.htaccess-portal` lignes 187-193
2. Décommentez les lignes
3. Ajoutez vos IPs autorisées
4. Redéployez

```apache
<Limit GET POST PUT DELETE>
    Order deny,allow
    Deny from all
    Allow from 123.456.789.0/24  # Votre bureau
    Allow from 98.76.54.32        # Votre VPN
</Limit>
```

## 📝 Checklist Finale

Avant de valider le déploiement :

- [ ] Build exécuté sans erreur
- [ ] Fichier `.htaccess-portal` copié comme `.htaccess` dans dist/
- [ ] Fichiers uploadés sur portal.lengo360.com
- [ ] Permissions correctes (644 pour .htaccess)
- [ ] Modules Apache activés (rewrite, headers, deflate)
- [ ] Apache redémarré
- [ ] Test connexion avec compte admin : ✅
- [ ] Test connexion avec compte ibrahima : ✅
- [ ] Logs Apache vérifiés (pas d'erreur)
- [ ] HTTPS forcé
- [ ] Redirections fonctionnent

## 📞 Support

En cas de problème :
1. Vérifiez les logs Apache : `tail -f /var/log/apache2/portal.lengo360.com-error.log`
2. Vérifiez les logs Supabase : Dashboard → Edge Functions → portal-admin-login → Logs
3. Ouvrez la console navigateur (F12) et copiez les erreurs

---

**Date de mise à jour** : 2025-11-24
**Version** : 2.0
**Status** : ✅ Testé et fonctionnel
