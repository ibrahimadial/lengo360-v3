# Diagnostic - Problème d'envoi de factures par email

## Problème identifié
L'envoi de factures par email ne fonctionne pas.

## Causes possibles et solutions

### 1. Les paramètres email ne sont pas configurés

**Vérification dans la base de données :**
```sql
-- Vérifier si les email_settings existent pour l'entreprise
SELECT
  company_id,
  active_provider,
  from_email,
  from_name,
  is_active,
  is_verified,
  use_lengo360_elastic
FROM email_settings
WHERE company_id = 'VOTRE_COMPANY_ID';
```

**Si aucun résultat :**
- Les paramètres email n'existent pas pour cette entreprise
- Solution : Créer les paramètres manuellement ou relancer le trigger

```sql
-- Créer les paramètres email manuellement
INSERT INTO email_settings (
  company_id,
  active_provider,
  from_email,
  from_name,
  reply_to,
  use_lengo360_elastic,
  is_active,
  is_verified
)
SELECT
  c.id,
  'elastic_email',
  COALESCE(c.email, 'noreply@lengo360.com'),
  c.name,
  COALESCE(c.email, 'support@lengo360.com'),
  true,
  true,
  true
FROM companies c
WHERE c.id = 'VOTRE_COMPANY_ID'
ON CONFLICT (company_id) DO UPDATE
SET
  from_email = EXCLUDED.from_email,
  from_name = EXCLUDED.from_name;
```

### 2. L'email expéditeur (from_email) est vide

**Vérification :**
```sql
SELECT from_email, from_name FROM email_settings WHERE company_id = 'VOTRE_COMPANY_ID';
```

**Si from_email est vide ou NULL :**
```sql
-- Mettre à jour avec l'email de l'entreprise
UPDATE email_settings
SET from_email = (SELECT email FROM companies WHERE id = 'VOTRE_COMPANY_ID')
WHERE company_id = 'VOTRE_COMPANY_ID'
AND (from_email IS NULL OR from_email = '');
```

### 3. La clé API Elastic Email de la plateforme n'est pas configurée

**Vérification :**
```sql
SELECT elastic_mail_api_key FROM platform_settings LIMIT 1;
```

**Si NULL ou vide :**
- La plateforme n'a pas de clé API Elastic Email configurée
- Solution : Configurer la clé dans le portail admin

**Via l'interface :**
1. Aller dans le Portail Admin
2. Menu "Paramètres" → "Email"
3. Ajouter votre clé API Elastic Email
4. Tester l'envoi

**Via SQL (pour dev/test) :**
```sql
-- ATTENTION : À faire uniquement en environnement de test
UPDATE platform_settings
SET elastic_mail_api_key = 'VOTRE_CLE_API_ELASTIC_EMAIL';
```

### 4. L'email du client (destinataire) est manquant

**Vérification :**
```sql
SELECT id, name, email FROM customers WHERE email IS NULL OR email = '';
```

**Solution :**
- Ajouter l'email du client dans la fiche client avant d'envoyer la facture

### 5. La fonction RPC n'existe pas ou a des erreurs

**Vérification :**
```sql
-- Tester la fonction
SELECT * FROM get_email_settings_for_sending('VOTRE_COMPANY_ID');
```

**Si erreur "function does not exist" :**
- La migration n'a pas été appliquée
- Solution : Réappliquer la migration `fix_get_email_settings_function.sql`

### 6. Problème de permissions RLS

**Vérification :**
```sql
-- Vérifier les policies sur email_settings
SELECT * FROM pg_policies WHERE tablename = 'email_settings';
```

**Solution :**
Les paramètres email doivent être accessibles aux utilisateurs authentifiés de l'entreprise.

## Test rapide en production

Pour tester l'envoi d'email depuis l'interface :

1. **Aller dans Paramètres → Email**
2. **Vérifier que :**
   - Le fournisseur actif est "Elastic Email"
   - "Utiliser Elastic Email de Lengo360" est coché
   - L'email expéditeur est renseigné
   - Le statut est "Actif"
3. **Cliquer sur "Tester l'envoi"**
4. **Si le test fonctionne :**
   - Le problème vient d'ailleurs (voir ci-dessous)
5. **Si le test échoue :**
   - Regarder le message d'erreur exact

## Erreurs courantes et solutions

### "Configuration email non trouvée ou inactive"
- Les `email_settings` n'existent pas ou `is_active = false`
- Solution : Voir section 1

### "Email expéditeur manquant dans la configuration"
- `from_email` est NULL ou vide
- Solution : Voir section 2

### "Clé API Elastic Email manquante"
- La clé API n'est pas configurée dans `platform_settings`
- Solution : Voir section 3

### "Invalid recipient email address format"
- L'email du client est invalide
- Solution : Vérifier et corriger l'email du client

### "Erreur Elastic Email: 401"
- La clé API est invalide ou expirée
- Solution : Vérifier la clé API dans les paramètres de la plateforme

### "Erreur Elastic Email: 403"
- Le compte Elastic Email n'est pas vérifié ou a dépassé son quota
- Solution : Vérifier le compte Elastic Email

## Logs et débogage

Pour voir les erreurs détaillées dans les Edge Functions :

1. **Via Supabase Dashboard :**
   - Aller dans "Edge Functions" → "send-email"
   - Consulter les logs récents
   - Chercher les erreurs liées à l'envoi

2. **Via la console navigateur :**
   - Ouvrir les DevTools (F12)
   - Onglet "Network"
   - Envoyer une facture par email
   - Regarder la requête vers `/functions/v1/send-email`
   - Voir la réponse et le message d'erreur

## Solution rapide pour la production

Si vous voulez débloquer rapidement la situation :

```sql
-- 1. Vérifier que tous les companies ont des email_settings
INSERT INTO email_settings (
  company_id,
  active_provider,
  from_email,
  from_name,
  reply_to,
  use_lengo360_elastic,
  is_active,
  is_verified
)
SELECT
  c.id,
  'elastic_email',
  COALESCE(c.email, 'noreply@lengo360.com'),
  c.name,
  COALESCE(c.email, 'support@lengo360.com'),
  true,
  true,
  true
FROM companies c
WHERE NOT EXISTS (
  SELECT 1 FROM email_settings es WHERE es.company_id = c.id
);

-- 2. Corriger les from_email vides
UPDATE email_settings es
SET from_email = c.email,
    from_name = c.name
FROM companies c
WHERE es.company_id = c.id
AND (es.from_email IS NULL OR es.from_email = '')
AND c.email IS NOT NULL
AND c.email != '';

-- 3. Si l'entreprise n'a pas d'email, utiliser un email par défaut
UPDATE email_settings
SET from_email = 'noreply@lengo360.com',
    reply_to = 'support@lengo360.com'
WHERE from_email IS NULL OR from_email = '';
```

## Vérification finale

Une fois les corrections appliquées :

1. Aller dans une facture
2. Cliquer sur "Envoyer par Email"
3. Vérifier que l'email est envoyé avec succès
4. Le client doit recevoir l'email avec le lien de paiement

## Contact

Si le problème persiste après toutes ces vérifications, vérifiez :
- Les logs de la fonction Edge `send-email`
- Que la clé API Elastic Email de la plateforme est valide
- Que le compte Elastic Email n'a pas atteint sa limite
