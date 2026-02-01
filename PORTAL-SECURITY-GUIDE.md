# Guide de Sécurité du Portail Administrateur

## Vue d'ensemble

Ce système de sécurité avancé remplace les politiques RLS (Row Level Security) par une architecture de sécurité multi-couches pour le portail administrateur. Il offre un contrôle granulaire et une traçabilité complète de toutes les actions.

## Architecture de Sécurité

### 1. Authentification par Sessions JWT

Au lieu de s'appuyer uniquement sur Supabase Auth, le système utilise des sessions JWT personnalisées avec :

- **Session Token** : Token principal, valide 8 heures
- **Refresh Token** : Token de renouvellement, valide 7 jours
- **Fingerprint** : Empreinte du navigateur pour détecter les sessions suspectes
- **Expiration automatique** : Les sessions expirent et sont nettoyées automatiquement

### 2. Système de Permissions Granulaires

Chaque rôle administrateur a des permissions spécifiques :

#### Super Admin
- Accès total à toutes les ressources
- Peut créer/modifier/supprimer tout

#### Admin
- Lecture/écriture sur : companies, users, subscriptions, tickets, blog
- Lecture seule sur : settings

#### Finance
- Lecture/écriture sur : subscriptions, expenses
- Lecture seule sur : invoices, payments

#### Account Manager
- Lecture sur : companies
- Lecture/écriture sur : tickets, communication

### 3. Rate Limiting

Protection contre les abus et attaques DoS :

- **Login Portal & App** : 3 tentatives par 15 minutes par IP
- **API** : 100 requêtes/minute par endpoint (configurable)
- **Blocage automatique** : 15 minutes après dépassement
- **Blocage compte** : 5 tentatives échouées en 15 minutes = blocage temporaire
- **Logs** : Toutes les violations sont enregistrées

### 4. IP Whitelisting (Optionnel)

- Liste blanche d'IPs autorisées
- Activé automatiquement dès qu'une IP est ajoutée
- Peut être désactivé en supprimant toutes les IPs

### 5. Détection d'Anomalies

- **Tentatives échouées** : Blocage après 5 échecs en 5 minutes
- **Sessions suspectes** : Détection de fingerprint différent
- **Accès non autorisés** : Log de toutes les tentatives
- **Événements critiques** : Désactivation automatique du compte

### 6. Audit Logging Complet

Tous les événements sont enregistrés avec :
- Type d'événement
- Niveau de sévérité (info, warning, critical)
- Admin concerné
- Adresse IP
- User Agent
- Ressource et action
- Détails JSON

## Utilisation

### Frontend - React

#### 1. Initialisation

```tsx
import { PortalSecurityProvider } from './contexts/PortalSecurityContext';

function App() {
  return (
    <PortalSecurityProvider>
      <YourPortalApp />
    </PortalSecurityProvider>
  );
}
```

#### 2. Connexion

```tsx
import { usePortalSecurity } from './contexts/PortalSecurityContext';

function LoginPage() {
  const { login, isLoading } = usePortalSecurity();

  const handleLogin = async () => {
    const result = await login(username, password);

    if (result.success) {
      // Redirection vers le dashboard
    } else {
      // Afficher l'erreur
      alert(result.error);
    }
  };
}
```

#### 3. Vérification des Permissions

```tsx
import { usePortalSecurity } from './contexts/PortalSecurityContext';

function CompaniesPage() {
  const { admin, hasPermission } = usePortalSecurity();

  const canEdit = hasPermission('companies', 'update');
  const canDelete = hasPermission('companies', 'delete');

  return (
    <div>
      {canEdit && <button>Modifier</button>}
      {canDelete && <button>Supprimer</button>}
    </div>
  );
}
```

#### 4. Requêtes Sécurisées

```tsx
import { makeSecurePortalRequest } from './contexts/PortalSecurityContext';

async function fetchCompanies() {
  const response = await makeSecurePortalRequest('portal-admin-companies', {
    method: 'POST',
    body: JSON.stringify({ action: 'list' })
  });

  const data = await response.json();
  return data.companies;
}
```

### Backend - Edge Functions

#### 1. Sécuriser un Endpoint

```typescript
import { securePortalEndpoint } from '../_shared/portalSecurity.ts';

Deno.serve(async (req: Request) => {
  const corsHeaders = getCorsHeaders(req.headers.get('origin'));

  if (req.method === 'OPTIONS') {
    return handleCorsOptions(req);
  }

  // Vérification de sécurité complète
  const securityCheck = await securePortalEndpoint(
    req,
    'companies', // resource
    'read',      // action
    { maxRequests: 50, windowMinutes: 1 } // rate limit config
  );

  if (!securityCheck.success) {
    return new Response(
      JSON.stringify({ error: securityCheck.error }),
      {
        status: securityCheck.statusCode || 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }

  // L'admin est authentifié et autorisé
  const { adminId, role } = securityCheck;

  // Votre logique métier ici...
});
```

#### 2. Vérifications Individuelles

```typescript
import {
  verifyPortalSession,
  checkPermission,
  checkRateLimit,
  checkIPWhitelist,
  logSecurityEvent
} from '../_shared/portalSecurity.ts';

// Vérifier uniquement la session
const session = await verifyPortalSession(token, supabase);

// Vérifier une permission
const hasPermission = await checkPermission(adminId, 'companies', 'update', supabase);

// Vérifier le rate limit
const allowed = await checkRateLimit(ipAddress, 'ip', 'endpoint', supabase, 100, 1);

// Vérifier l'IP whitelist
const ipAllowed = await checkIPWhitelist(ipAddress, supabase);

// Logger un événement
await logSecurityEvent(
  supabase,
  adminId,
  'data_export',
  'warning',
  ipAddress,
  userAgent,
  'companies',
  'export',
  { count: 100 }
);
```

## Base de Données

### Tables Principales

#### `portal_admin_sessions`
- Stocke toutes les sessions actives
- Auto-nettoyage des sessions expirées
- Fingerprint pour détecter les sessions suspectes

#### `portal_admin_permissions`
- Permissions granulaires par rôle
- Format : (role, resource, action, allowed)
- Supporte les wildcards (*, *)

#### `portal_security_events`
- Tous les événements de sécurité
- 3 niveaux : info, warning, critical
- Rétention de 90 jours

#### `portal_ip_whitelist`
- Liste des IPs autorisées
- Peut être activée/désactivée par IP
- Optionnelle (désactivée si vide)

#### `portal_rate_limits`
- Suivi des requêtes par endpoint
- Blocage automatique en cas d'abus
- Rétention de 7 jours

#### `portal_failed_attempts`
- Tentatives de connexion échouées
- Détection de force brute
- Rétention de 30 jours

### Fonctions SQL

#### `check_portal_admin_permission(admin_id, resource, action)`
Vérifie si un admin a la permission pour une action sur une ressource.

#### `check_portal_rate_limit(identifier, type, endpoint, max, window)`
Vérifie et applique le rate limiting.

#### `check_portal_ip_whitelist(ip_address)`
Vérifie si une IP est autorisée.

#### `log_portal_security_event(...)`
Enregistre un événement de sécurité.

#### `cleanup_expired_portal_sessions()`
Nettoie les sessions expirées (à exécuter toutes les heures).

#### `cleanup_old_security_data()`
Supprime les anciennes données (à exécuter quotidiennement).

## Monitoring et Administration

### Composant React : PortalSecurityManager

Un composant complet pour surveiller la sécurité :

```tsx
import PortalSecurityManager from './components/platform/PortalSecurityManager';

// Dans votre dashboard admin
<PortalSecurityManager />
```

Fonctionnalités :
- Visualisation des événements de sécurité en temps réel
- Gestion des sessions actives (révocation possible)
- Configuration de l'IP whitelist
- Historique des tentatives échouées
- Statistiques de sécurité

### Métriques Importantes

1. **Sessions Actives** : Nombre de sessions en cours
2. **Événements Critiques (24h)** : Alerte si > 0
3. **Tentatives Échouées (24h)** : Surveiller les patterns suspects
4. **IPs Whitelistées** : Nombre d'IPs autorisées

## Bonnes Pratiques

### 1. Rotation des Tokens
- Les tokens expirent automatiquement
- Utilisez le refresh token pour renouveler
- Ne stockez jamais les tokens en clair côté serveur

### 2. Logging
- Loggez toutes les actions sensibles
- Utilisez les bons niveaux de sévérité
- Incluez des détails utiles dans le JSON

### 3. Rate Limiting
- Ajustez les limites selon vos besoins
- Très strict pour le login (3 tentatives par 15 min)
- Plus souple pour les API (100/min)
- Protection contre le force brute automatique

### 4. IP Whitelist
- Utilisez-la seulement si nécessaire
- Maintenez-la à jour
- Testez avant d'activer en production

### 5. Monitoring
- Surveillez les événements critiques quotidiennement
- Analysez les patterns de tentatives échouées
- Révoquez les sessions suspectes immédiatement

## Migration depuis RLS

### Avant (avec RLS)
```sql
CREATE POLICY "policy_name"
ON table_name
FOR SELECT
USING (auth.uid() = user_id);
```

### Après (avec ce système)
```typescript
// Dans l'Edge Function
const securityCheck = await securePortalEndpoint(req, 'resource', 'action');

if (!securityCheck.success) {
  return errorResponse(securityCheck.error);
}

// Accès autorisé, continuer
const adminId = securityCheck.adminId;
```

### Avantages
1. ✅ Contrôle centralisé de la sécurité
2. ✅ Audit logging complet
3. ✅ Rate limiting intégré
4. ✅ IP whitelisting
5. ✅ Gestion des sessions avancée
6. ✅ Détection d'anomalies
7. ✅ Flexibilité maximale
8. ✅ Pas de problèmes de récursion RLS

## Dépannage

### Session Expirée
- Le refresh token est automatiquement utilisé
- Si le refresh échoue, redemander la connexion

### Permission Refusée
- Vérifier le rôle de l'admin dans `platform_admin_credentials`
- Vérifier les permissions dans `portal_admin_permissions`
- Logger l'événement pour analyse

### Rate Limit Dépassé
- Attendre 15 minutes
- Ou supprimer manuellement l'entrée dans `portal_rate_limits`

### IP Bloquée
- Vérifier `portal_ip_whitelist`
- Ajouter l'IP si nécessaire
- Ou désactiver le whitelist

## Maintenance

### Nettoyage Automatique

Créer des tâches planifiées (pg_cron ou externe) :

```sql
-- Toutes les heures
SELECT cleanup_expired_portal_sessions();

-- Tous les jours à 3h du matin
SELECT cleanup_old_security_data();
```

### Surveillance

Requêtes SQL utiles :

```sql
-- Événements critiques des dernières 24h
SELECT * FROM portal_security_events
WHERE severity = 'critical'
AND created_at > now() - interval '24 hours';

-- Top IPs avec tentatives échouées
SELECT ip_address, COUNT(*) as attempts
FROM portal_failed_attempts
WHERE created_at > now() - interval '24 hours'
GROUP BY ip_address
ORDER BY attempts DESC
LIMIT 10;

-- Sessions actives par admin
SELECT pac.username, COUNT(*) as sessions
FROM portal_admin_sessions pas
JOIN platform_admin_credentials pac ON pas.admin_id = pac.id
WHERE pas.is_active = true
GROUP BY pac.username;
```

## Support et Assistance

Pour toute question ou problème :
1. Consultez les logs dans `portal_security_events`
2. Vérifiez le composant `PortalSecurityManager`
3. Analysez les patterns dans les tentatives échouées
4. Contactez l'équipe technique avec les détails des événements

---

**Note** : Ce système de sécurité est conçu pour être robuste et évolutif. Il peut être étendu avec d'autres fonctionnalités selon vos besoins (2FA, géolocalisation, etc.).
