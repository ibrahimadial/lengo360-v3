# Système d'Authentification Hybride pour les Admins du Portail

## Vue d'ensemble

Le système d'authentification des administrateurs du portail utilise une **approche hybride** combinant :

1. **Supabase Auth** - Pour l'authentification et la gestion des sessions
2. **platform_admin_credentials** - Pour les métadonnées (rôles, permissions, etc.)

Cette approche permet de bénéficier de la sécurité de Supabase Auth tout en conservant une flexibilité pour gérer des métadonnées spécifiques aux admins du portail.

## Architecture

### Tables impliquées

#### 1. `platform_admin_credentials` (Source de vérité pour les métadonnées)
```sql
- id (uuid)
- username (text, unique) - Identifiant de connexion
- email (text, unique)
- password_hash (text) - Hash bcrypt du mot de passe
- full_name (text)
- role (text) - super_admin, admin, support, finance, account_manager
- is_active (boolean)
- last_login (timestamptz)
- created_at, updated_at (timestamptz)
```

#### 2. `auth.users` (Synchronisé automatiquement)
```sql
- id (uuid) - Même ID que platform_admin_credentials
- email (text)
- encrypted_password (text) - Synchronisé avec password_hash
- raw_user_meta_data (jsonb) - Contient full_name, username
- raw_app_meta_data (jsonb) - Contient is_portal_admin, portal_role
```

## Flux d'authentification

### Connexion d'un admin

1. **L'utilisateur entre ses credentials** (username/password)
2. **Edge function `portal-admin-login`** :
   - Récupère les données de `platform_admin_credentials` via `get_portal_admin_by_username()`
   - Vérifie le mot de passe avec bcrypt
   - Synchronise avec `auth.users` :
     - Crée un compte auth si inexistant
     - Met à jour le mot de passe et les métadonnées si existant
   - Crée une session Supabase Auth via `signInWithPassword()`
   - Met à jour `last_login`
   - Retourne les données admin + session tokens
3. **Frontend** :
   - Définit la session Supabase Auth avec `setSession()`
   - Stocke les métadonnées dans `sessionStorage`
   - Redirige vers le portail

## Fonctions utilitaires

### SQL Functions

#### `get_portal_admin_by_username(p_username text)`
Récupère un admin par son username.

```sql
SELECT * FROM get_portal_admin_by_username('admin');
```

#### `get_portal_admin_by_email(p_email text)`
Récupère un admin par son email.

```sql
SELECT * FROM get_portal_admin_by_email('admin@lengo360.com');
```

#### `update_portal_admin_last_login(p_admin_id uuid)`
Met à jour la date de dernière connexion.

```sql
SELECT update_portal_admin_last_login('uuid-de-l-admin');
```

#### `create_portal_admin(username, email, password, full_name, role)`
Crée un nouvel admin du portail.

```sql
SELECT create_portal_admin(
  'nouveau_admin',
  'nouveau@lengo360.com',
  'MotDePasseSecurise123!',
  'Nouveau Admin',
  'support'
);
```

#### `update_portal_admin_password(p_admin_id uuid, p_new_password text)`
Met à jour le mot de passe d'un admin (synchronise automatiquement avec auth.users).

```sql
SELECT update_portal_admin_password(
  'uuid-de-l-admin',
  'NouveauMotDePasse123!'
);
```

## Avantages de cette approche

### ✅ Sécurité
- Utilise Supabase Auth pour la gestion des sessions
- Bénéficie des features de sécurité natives (rate limiting, JWT, refresh tokens)
- Mots de passe hashés avec bcrypt

### ✅ Flexibilité
- Métadonnées personnalisées dans `platform_admin_credentials`
- Possibilité d'ajouter des champs spécifiques aux admins
- Rôles et permissions gérés séparément

### ✅ Compatibilité
- Compatible avec toutes les edge functions Supabase
- Fonctionne avec les RLS policies
- Support natif du 2FA via Supabase Auth

### ✅ Maintenabilité
- Synchronisation automatique entre les deux systèmes
- Code centralisé dans l'edge function
- Pas de triggers SQL complexes

## Gestion des comptes

### Créer un nouvel admin

```sql
SELECT create_portal_admin(
  'username',
  'email@example.com',
  'SecurePassword123!',
  'Full Name',
  'admin' -- ou 'super_admin', 'support', 'finance', 'account_manager'
);
```

### Modifier le mot de passe

```sql
SELECT update_portal_admin_password(
  'uuid-de-l-admin',
  'NouveauMotDePasse123!'
);
```

### Désactiver un admin

```sql
UPDATE platform_admin_credentials
SET is_active = false
WHERE id = 'uuid-de-l-admin';
```

Lors de la prochaine connexion, l'admin sera synchronisé et son compte auth sera banni.

### Réactiver un admin

```sql
UPDATE platform_admin_credentials
SET is_active = true
WHERE id = 'uuid-de-l-admin';
```

## Sécurité

### Rate Limiting
L'edge function `portal-admin-login` utilise le rate limiting pour prévenir les attaques par force brute :
- Max 5 tentatives par IP par minute
- Config : `RateLimitConfigs.AUTH_LOGIN`

### Protection contre l'énumération d'utilisateurs
- Même message d'erreur pour utilisateur inexistant ou mot de passe invalide
- Logs sécurisés sans exposition de données sensibles

### Hashing des mots de passe
- Bcrypt avec salt factor 10
- Jamais de mot de passe en clair dans les logs ou la base

## Migration depuis l'ancien système

Les admins existants dans `platform_admin_credentials` sont automatiquement synchronisés lors de leur première connexion après la mise en place du système hybride.

Aucune action manuelle requise.

## Troubleshooting

### Admin ne peut pas se connecter

1. Vérifier que l'admin est actif :
```sql
SELECT * FROM platform_admin_credentials WHERE username = 'admin';
```

2. Vérifier la synchronisation avec auth.users :
```sql
SELECT portal_admin_exists_in_auth('uuid-de-l-admin');
```

3. Forcer la synchronisation en mettant à jour le mot de passe :
```sql
SELECT update_portal_admin_password('uuid-de-l-admin', 'NouveauMotDePasse');
```

### Session expirée rapidement

- Vérifier que les tokens sont correctement stockés
- S'assurer que `supabase.auth.setSession()` est appelé correctement
- Vérifier les cookies et le stockage local

## Fichiers modifiés

- **Migration** : `supabase/migrations/add_portal_admin_helper_functions.sql`
- **Edge Function** : `supabase/functions/portal-admin-login/index.ts`
- **Frontend** : `src/pages/PortalLogin.tsx`

## Notes importantes

- Les admins du portail sont **complètement séparés** des utilisateurs d'entreprise
- Les IDs sont identiques entre `platform_admin_credentials` et `auth.users`
- La synchronisation est **unidirectionnelle** : `platform_admin_credentials` → `auth.users`
- Ne jamais modifier directement `auth.users` pour les admins du portail
