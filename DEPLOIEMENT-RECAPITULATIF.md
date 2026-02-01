# Récapitulatif Configuration Multi-Domaines LENGO 360

## Architecture Actuelle

```
┌─────────────────────────────────────────────────────────┐
│                    LENGO 360 Platform                    │
├─────────────────────────────────────────────────────────┤
│                                                           │
│  lengo360.com           → Site vitrine / Landing page    │
│  app.lengo360.com       → Application utilisateurs       │
│  portal.lengo360.com    → Portail administration         │
│                                                           │
│  Backend: Supabase                                       │
│  Hébergement: Votre serveur distant                      │
│  SSL: Let's Encrypt (Certbot)                            │
│                                                           │
└─────────────────────────────────────────────────────────┘
```

## Fichiers Créés

### Configuration Production

| Fichier | Description |
|---------|-------------|
| `.env.production.landing` | Variables pour lengo360.com |
| `.env.production.app` | Variables pour app.lengo360.com |
| `.env.production.portal` | Variables pour portal.lengo360.com |

### Configuration Serveur

| Fichier | Utilisation |
|---------|-------------|
| `.htaccess` | Configuration pour lengo360.com |
| `.htaccess-app` | Configuration pour app.lengo360.com |
| `.htaccess-portal` | Configuration pour portal.lengo360.com |
| `.htaccess-security` | Headers de sécurité supplémentaires |

### Scripts et Documentation

| Fichier | Description |
|---------|-------------|
| `deploy.sh` | Script de déploiement automatique |
| `DEPLOY-SERVER-GUIDE.md` | Guide complet de déploiement |
| `QUICK-START.md` | Guide de démarrage rapide |
| `DEPLOIEMENT-RECAPITULATIF.md` | Ce fichier |

## Étapes de Déploiement

### 1. Configuration DNS

Ajouter chez votre registrar:

```
A      @        [IP_SERVEUR]
A      app      [IP_SERVEUR]
A      portal   [IP_SERVEUR]
```

Temps de propagation: 1-24 heures

### 2. Configuration Serveur (Une fois)

```bash
# Installer Apache, modules, certificats SSL
# Créer les VirtualHosts pour les 3 domaines
# Configurer les répertoires et permissions

# Voir: DEPLOY-SERVER-GUIDE.md section 2-4
```

### 3. Déploiement Application (À chaque mise à jour)

```bash
# Sur votre machine locale
./deploy.sh
```

Le script fait automatiquement:
- Build des 3 applications avec les bonnes variables
- Upload vers le serveur
- Extraction et configuration
- Application des permissions

## URLs de Production

| Application | URL | Description |
|-------------|-----|-------------|
| Landing | https://lengo360.com | Page d'accueil publique |
| App | https://app.lengo360.com | Application clients |
| Portal | https://portal.lengo360.com | Admin plateforme |

## Variables d'Environnement

### Communes à tous les domaines

```bash
VITE_SUPABASE_URL=https://hqhxrjpunbazunkvvfuj.supabase.co
VITE_SUPABASE_ANON_KEY=eyJh...Awk
```

### Spécifiques par domaine

**Landing (lengo360.com):**
```bash
VITE_PUBLIC_URL=https://lengo360.com
VITE_APP_URL=https://app.lengo360.com
VITE_PORTAL_URL=https://portal.lengo360.com
```

**App (app.lengo360.com):**
```bash
VITE_PUBLIC_URL=https://app.lengo360.com
VITE_APP_URL=https://app.lengo360.com
VITE_PORTAL_URL=https://portal.lengo360.com
VITE_LANDING_URL=https://lengo360.com
```

**Portal (portal.lengo360.com):**
```bash
VITE_PUBLIC_URL=https://portal.lengo360.com
VITE_APP_URL=https://app.lengo360.com
VITE_PORTAL_URL=https://portal.lengo360.com
VITE_LANDING_URL=https://lengo360.com
```

## Sécurité

### Features Activées

- Force HTTPS (Redirection automatique)
- Certificats SSL Let's Encrypt
- Headers de sécurité (XSS, Clickjacking, etc.)
- Content Security Policy (CSP)
- Protection fichiers sensibles (.env, .git, etc.)
- Compression GZIP
- Cache navigateur optimisé

### Redirections Configurées

| De | Vers |
|----|------|
| http://lengo360.com | https://lengo360.com |
| www.lengo360.com | lengo360.com |
| www.app.lengo360.com | app.lengo360.com |
| www.portal.lengo360.com | portal.lengo360.com |

## Maintenance

### Déployer une Mise à Jour

```bash
# Depuis votre machine locale
./deploy.sh
```

### Voir les Logs

```bash
# Sur le serveur
ssh root@[IP_SERVEUR]
sudo tail -f /var/www/lengo360.com/logs/error.log
sudo tail -f /var/www/app.lengo360.com/logs/error.log
sudo tail -f /var/www/portal.lengo360.com/logs/error.log
```

### Restaurer un Backup

```bash
# Les backups sont dans /backup/lengo360/
ssh root@[IP_SERVEUR]
cd /var/www/lengo360.com/dist
sudo tar -xzf /backup/lengo360/landing-20240101-120000.tar.gz
```

## Checklist Pré-Déploiement

- [ ] DNS configuré et propagé
- [ ] Serveur Apache installé et configuré
- [ ] VirtualHosts créés pour les 3 domaines
- [ ] Certificats SSL installés
- [ ] Firewall (UFW) configuré
- [ ] Script deploy.sh configuré avec l'IP du serveur
- [ ] Fichiers .env.production.* vérifiés

## Checklist Post-Déploiement

- [ ] https://lengo360.com accessible
- [ ] https://app.lengo360.com accessible
- [ ] https://portal.lengo360.com accessible
- [ ] Redirections HTTPS fonctionnelles
- [ ] Certificats SSL valides
- [ ] Login utilisateurs fonctionnel
- [ ] Login admin portal fonctionnel
- [ ] Connexion Supabase OK
- [ ] Logs serveur sans erreurs

## Performance

### Optimisations Actives

- Compression GZIP pour texte, CSS, JS
- Cache navigateur (1 an pour images/fonts, 1 mois pour CSS/JS)
- Minification des assets (via Vite build)
- Headers ETags désactivés
- KeepAlive activé
- Compression Brotli (si disponible)

### Temps de Chargement Attendus

| Page | Temps (3G) | Temps (4G/WiFi) |
|------|-----------|-----------------|
| Landing | < 3s | < 1s |
| App | < 4s | < 1.5s |
| Portal | < 4s | < 1.5s |

## Monitoring

### Métriques à Surveiller

1. Temps de réponse serveur
2. Taux d'erreurs 4xx/5xx
3. Utilisation CPU/RAM
4. Espace disque
5. Trafic réseau

### Outils Recommandés

- Google Analytics (déjà intégré)
- UptimeRobot (monitoring disponibilité)
- LogWatch (analyse logs)
- htop (monitoring ressources)

## Support et Contact

Pour toute question ou problème:

- Documentation complète: `DEPLOY-SERVER-GUIDE.md`
- Guide rapide: `QUICK-START.md`
- Issues GitHub: [votre-repo]/issues

## Notes Importantes

1. **Backups automatiques**: Configurés quotidiennement à 2h
2. **Renouvellement SSL**: Automatique via Certbot
3. **Mises à jour**: Utiliser toujours `deploy.sh`
4. **Modifications**: Ne jamais éditer directement sur le serveur

## Améliorations Futures

- [ ] CDN Cloudflare pour performance globale
- [ ] Monitoring avancé (Prometheus/Grafana)
- [ ] CI/CD avec GitHub Actions
- [ ] Rate limiting avancé
- [ ] WAF (Web Application Firewall)
- [ ] Custom domain Supabase (API)

---

**Date de création:** 2024-12-21
**Version:** 1.0.0
**Statut:** Production Ready
