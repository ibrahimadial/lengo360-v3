# Système de Rate Limiting et Sécurité Anti-Brute Force

## Vue d'ensemble

Le système de connexion a été renforcé avec un rate limiting strict pour protéger contre les attaques par force brute, applicable au **Portail Administrateur** et à l'**Application Abonnés**.

## Configuration de Sécurité

### 🔒 Rate Limiting pour les Connexions

#### Limites Strictes
- **3 tentatives maximum** par 15 minutes par adresse IP
- **Blocage automatique** de 15 minutes après dépassement
- **5 tentatives échouées** avec les mêmes identifiants = blocage temporaire du compte

#### Compteurs Multiples
1. **Par IP** : Limite globale de tentatives depuis une adresse IP
2. **Par Identifiant** : Limite de tentatives avec un email/téléphone spécifique
3. **Par Combinaison** : IP + Identifiant pour détecter les attaques ciblées

### 📊 Tableau de Bord Sécurité

Toutes les tentatives sont enregistrées dans les tables :
- `portal_security_events` : Événements de sécurité avec sévérité
- `portal_failed_attempts` : Tentatives de connexion échouées
- `portal_rate_limits` : Compteurs de rate limiting

## Implémentation

### 1. Portail Administrateur

**Edge Function** : `portal-admin-secure-login`

```typescript
// Rate limiting : 3 tentatives par 15 minutes
const rateLimitOk = await checkRateLimit(
  ipAddress,
  'ip',
  'portal_login',
  supabase,
  3,  // max 3 tentatives
  15  // fenêtre de 15 minutes
);
```

**Utilisation Frontend** :
```tsx
import { usePortalSecurity } from './contexts/PortalSecurityContext';

const { login } = usePortalSecurity();
const result = await login(username, password);

if (!result.success) {
  // Gérer l'erreur (429 = rate limit, 423 = compte bloqué)
  console.error(result.error);
}
```

### 2. Application Abonnés

**Edge Function** : `secure-app-login`

```typescript
// Rate limiting : 3 tentatives par 15 minutes
const rateLimitOk = await checkRateLimit(
  ipAddress,
  'ip',
  'app_login',
  supabase,
  3,  // max 3 tentatives
  15  // fenêtre de 15 minutes
);
```

**Utilisation Frontend** :
```tsx
import { useSecureLogin } from './hooks/useSecureLogin';

const { login, isLoading, error } = useSecureLogin();

const result = await login({
  email: 'user@example.com',
  password: 'password123'
});

if (result.success) {
  // Connexion réussie
  console.log('Session:', result.session);
  console.log('User:', result.user);
  console.log('Subscription:', result.subscription);
}
```

## Messages d'Erreur

### Codes HTTP

| Code | Signification | Message |
|------|---------------|---------|
| 401 | Identifiants incorrects | "Identifiants incorrects. Attention : après 3 tentatives échouées, votre compte sera bloqué pendant 15 minutes." |
| 423 | Compte bloqué | "Compte temporairement bloqué suite à plusieurs tentatives échouées. Veuillez réessayer dans 15 minutes." |
| 429 | Rate limit dépassé | "Trop de tentatives. Veuillez réessayer dans 15 minutes." |
| 403 | Accès refusé | "Accès refusé" (compte désactivé, IP bloquée, etc.) |

### Progression des Blocages

1. **1ère tentative échouée** : Message d'erreur simple
2. **2ème tentative échouée** : Avertissement sur le rate limiting
3. **3ème tentative échouée** : Blocage IP pour 15 minutes
4. **5 tentatives avec même identifiant** : Blocage compte pour 15 minutes

## Logs de Sécurité

### Événements Enregistrés

#### Connexion Réussie
```json
{
  "event_type": "app_login_success" | "successful_login",
  "severity": "info",
  "ip_address": "192.168.1.1",
  "user_agent": "Mozilla/5.0...",
  "details": {
    "user_id": "uuid",
    "company_id": "uuid",
    "subscription_status": "active"
  }
}
```

#### Tentative Échouée
```json
{
  "username": "user@example.com",
  "ip_address": "192.168.1.1",
  "attempt_type": "login",
  "reason": "Invalid password"
}
```

#### Rate Limit Dépassé
```json
{
  "event_type": "rate_limit_exceeded",
  "severity": "warning",
  "ip_address": "192.168.1.1",
  "resource": "portal_login" | "app_login",
  "details": {
    "requests": 5,
    "max_allowed": 3
  }
}
```

#### Compte Bloqué
```json
{
  "event_type": "account_locked",
  "severity": "critical",
  "details": {
    "username": "user@example.com",
    "failed_attempts": 5,
    "ip_address": "192.168.1.1"
  }
}
```

## Surveillance et Monitoring

### Requêtes SQL Utiles

#### Top IPs avec Tentatives Échouées
```sql
SELECT
  ip_address,
  COUNT(*) as attempts,
  array_agg(DISTINCT username) as usernames
FROM portal_failed_attempts
WHERE created_at > now() - interval '24 hours'
GROUP BY ip_address
ORDER BY attempts DESC
LIMIT 10;
```

#### Comptes Fréquemment Ciblés
```sql
SELECT
  username,
  COUNT(*) as failed_attempts,
  array_agg(DISTINCT ip_address) as attacking_ips
FROM portal_failed_attempts
WHERE created_at > now() - interval '24 hours'
GROUP BY username
HAVING COUNT(*) >= 3
ORDER BY failed_attempts DESC;
```

#### Rate Limits Actifs
```sql
SELECT
  identifier,
  identifier_type,
  endpoint,
  request_count,
  blocked_until,
  created_at
FROM portal_rate_limits
WHERE blocked_until > now()
ORDER BY blocked_until DESC;
```

#### Événements Critiques
```sql
SELECT
  event_type,
  ip_address,
  details,
  created_at
FROM portal_security_events
WHERE severity = 'critical'
  AND created_at > now() - interval '24 hours'
ORDER BY created_at DESC;
```

## Configuration Personnalisée

### Ajuster les Limites

Pour modifier les limites de rate limiting, éditez les Edge Functions :

**Pour le Portail** (`portal-admin-secure-login/index.ts`) :
```typescript
const rateLimitOk = await checkRateLimit(
  ipAddress,
  'ip',
  'portal_login',
  supabase,
  5,  // Modifier : nombre de tentatives
  10  // Modifier : fenêtre en minutes
);
```

**Pour l'Application** (`secure-app-login/index.ts`) :
```typescript
const rateLimitOk = await checkRateLimit(
  ipAddress,
  'ip',
  'app_login',
  supabase,
  5,  // Modifier : nombre de tentatives
  10  // Modifier : fenêtre en minutes
);
```

Après modification, redéployer les fonctions :
```bash
supabase functions deploy portal-admin-secure-login
supabase functions deploy secure-app-login
```

## Déblocage Manuel

### Débloquer une IP
```sql
DELETE FROM portal_rate_limits
WHERE identifier = '192.168.1.1'
  AND blocked_until > now();
```

### Nettoyer les Tentatives Échouées
```sql
DELETE FROM portal_failed_attempts
WHERE username = 'user@example.com'
  AND ip_address = '192.168.1.1';
```

### Débloquer Complètement un Utilisateur
```sql
-- Supprimer les rate limits
DELETE FROM portal_rate_limits
WHERE identifier IN (
  SELECT DISTINCT ip_address
  FROM portal_failed_attempts
  WHERE username = 'user@example.com'
);

-- Supprimer les tentatives échouées
DELETE FROM portal_failed_attempts
WHERE username = 'user@example.com';
```

## Nettoyage Automatique

Les données sont automatiquement nettoyées :
- **Événements de sécurité** : 90 jours
- **Tentatives échouées** : 30 jours
- **Rate limits** : 7 jours
- **Sessions inactives** : 7 jours

Fonction à exécuter quotidiennement :
```sql
SELECT cleanup_old_security_data();
```

## Avantages de cette Approche

✅ **Protection contre force brute** : Limite stricte de 3 tentatives
✅ **Blocage automatique** : Pas d'intervention manuelle nécessaire
✅ **Logs complets** : Traçabilité de toutes les tentatives
✅ **Déblocage automatique** : Après 15 minutes
✅ **Multi-niveaux** : Protection par IP et par compte
✅ **Applicable partout** : Portail et Application
✅ **Performant** : Pas de surcharge sur la base de données
✅ **Flexible** : Configuration facile des limites

## Sécurité Supplémentaire

### Recommandations

1. **Activer 2FA** : Obligatoire pour les super admins
2. **IP Whitelist** : Pour les administrateurs si accès depuis IPs fixes
3. **Surveillance active** : Vérifier quotidiennement les événements critiques
4. **Alertes** : Configurer des notifications pour les événements critiques
5. **Rotation des mots de passe** : Encourager le changement régulier
6. **Politique de complexité** : Mots de passe forts obligatoires

### Protection DDoS

Pour une protection complète contre les DDoS, considérez :
- **Cloudflare** : Protection au niveau DNS
- **Rate limiting global** : Au niveau de l'API Gateway
- **WAF** : Web Application Firewall
- **CAPTCHA** : Après plusieurs tentatives échouées

## Support

Pour toute question ou problème :
1. Consultez `portal_security_events` pour les logs
2. Vérifiez `portal_failed_attempts` pour les tentatives
3. Utilisez le composant `PortalSecurityManager` pour le monitoring
4. Contactez l'équipe technique avec les détails des événements

---

**Dernière mise à jour** : Janvier 2026
**Version** : 2.0.0
