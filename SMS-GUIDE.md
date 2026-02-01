# Guide d'utilisation du système SMS LENGO360

## Configuration initiale

### 1. Accéder à la base de données Supabase
1. Connectez-vous à votre tableau de bord Supabase
2. Accédez à l'éditeur SQL (SQL Editor)

### 2. Configurer l'API SMS
Exécutez cette commande SQL pour activer et configurer le service SMS :

```sql
UPDATE sms_settings
SET
  enabled = true,
  api_url = 'https://app.lengosms.com/api/v3/sms/send',
  api_key = 'VOTRE_CLE_API_BEARER_ICI',
  sender_name = 'LENGO360',
  updated_at = now();
```

**Important** :
- Remplacez `VOTRE_CLE_API_BEARER_ICI` par votre vraie clé API Lengo SMS
- La clé API doit être au format Bearer (sans le préfixe "Bearer ")
- L'API URL est déjà la bonne : `https://app.lengosms.com/api/v3/sms/send`

## Fonctionnalités SMS

### 1. Envoi automatique lors de l'inscription

#### SMS OTP (Code de vérification)
- Envoyé automatiquement lorsqu'un utilisateur clique sur "Vérifier" à côté du champ téléphone
- Message : "Votre code de vérification LENGO360 est: {code}. Ce code expire dans 10 minutes."
- Le code est valide pendant 10 minutes

#### SMS de bienvenue
- Envoyé automatiquement après la création réussie du compte
- Message : "Bonjour {nom_entreprise}, Bienvenue sur Lengo360. Votre compte a été créé avec succès. Profitez de votre période d'essai gratuite!"

### 2. Sélecteur d'indicatif téléphonique

Sur la page d'inscription, les utilisateurs peuvent choisir parmi 15 pays d'Afrique de l'Ouest :

| Pays | Indicatif | Drapeau |
|------|-----------|---------|
| Guinée (par défaut) | +224 | 🇬🇳 |
| Sénégal | +221 | 🇸🇳 |
| Mali | +223 | 🇲🇱 |
| Côte d'Ivoire | +225 | 🇨🇮 |
| Burkina Faso | +226 | 🇧🇫 |
| Niger | +227 | 🇳🇪 |
| Togo | +228 | 🇹🇬 |
| Bénin | +229 | 🇧🇯 |
| Gambie | +220 | 🇬🇲 |
| Mauritanie | +222 | 🇲🇷 |
| Libéria | +231 | 🇱🇷 |
| Sierra Leone | +232 | 🇸🇱 |
| Ghana | +233 | 🇬🇭 |
| Nigeria | +234 | 🇳🇬 |
| Guinée-Bissau | +245 | 🇬🇼 |

### 3. Templates SMS intégrés

Les templates SMS sont codés en dur dans la fonction Edge `send-platform-sms`. Voici les templates disponibles :

#### Templates existants
| Code Template | Variables | Message |
|---------------|-----------|---------|
| `otp` | `{code}` | "Votre code de vérification LENGO360 est: {code}. Ce code expire dans 10 minutes." |
| `welcome` | `{company_name}` | "Bonjour {company_name}, Bienvenue sur Lengo360. Votre compte a été créé avec succès. Profitez de votre période d'essai gratuite!" |
| `subscription_payment` | `{company_name}`, `{amount}` | "Bonjour {company_name}, Votre paiement d'abonnement de {amount} GNF a été reçu avec succès. Merci!" |
| `invoice_reminder` | `{company_name}`, `{invoice_number}`, `{amount}`, `{due_date}` | "Bonjour {company_name}, Rappel: La facture {invoice_number} de {amount} GNF est due le {due_date}. Merci de procéder au paiement." |

## Utilisation de l'API SMS

### Endpoint
```
POST /functions/v1/send-platform-sms
```

### Exemple d'appel
```javascript
const response = await fetch(
  `${SUPABASE_URL}/functions/v1/send-platform-sms`,
  {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
    },
    body: JSON.stringify({
      template_code: 'otp',
      phone_number: '+224622123456',
      variables: {
        code: '123456'
      },
      company_id: 'uuid-entreprise' // Optionnel
    }),
  }
);
```

### Réponse

**Succès :**
```json
{
  "success": true,
  "message": "SMS envoyé avec succès"
}
```

**Erreur :**
```json
{
  "success": false,
  "error": "Message d'erreur détaillé"
}
```

## Dépannage

### Le SMS n'est pas envoyé
1. Vérifiez que `enabled = true` dans la table `sms_settings`
2. Vérifiez que la clé API est correcte dans `sms_settings.api_key`
3. Vérifiez que le numéro de téléphone est au format international (+XXX...)
4. Consultez les logs de la fonction Edge dans Supabase Dashboard > Edge Functions > send-platform-sms

### Code OTP non reçu
- Le code est affiché dans une alerte en mode test si l'API SMS n'est pas configurée
- Vérifiez la console du navigateur pour les erreurs
- Le code expire après 10 minutes

### Format de téléphone invalide
- Assurez-vous que le numéro contient au moins 8 chiffres
- N'incluez pas l'indicatif dans le champ de saisie (il est ajouté automatiquement)
- Exemple correct : `622123456` avec indicatif `+224` = `+224622123456`

## Architecture technique

### Table de configuration
- **`sms_settings`** : Configuration unique de l'API SMS
  - `enabled` : Activation du service
  - `api_url` : URL de l'API Lengo SMS
  - `api_key` : Clé Bearer pour l'authentification
  - `sender_name` : Nom de l'expéditeur (ex: LENGO360)

### Fonction Edge déployée
- **`send-platform-sms`** : Fonction serverless qui :
  1. Vérifie que le service SMS est activé
  2. Récupère les paramètres depuis `sms_settings`
  3. Remplace les variables dans le template
  4. Envoie le SMS via l'API Lengo SMS
  5. Retourne le résultat

### URL de l'API Lengo SMS
```
https://app.lengosms.com/api/v3/sms/send
```

**Headers requis :**
- `Authorization: Bearer VOTRE_CLE_API`
- `Content-Type: application/json`
- `Accept: application/json`

**Body :**
```json
{
  "recipient": "224622123456",
  "sender_id": "LENGO360",
  "type": "plain",
  "message": "Votre message ici"
}
```

## Support
Pour toute question ou problème :
1. Vérifiez la configuration dans la table `sms_settings`
2. Consultez les logs de la fonction Edge dans Supabase Dashboard
3. Testez l'API Lengo SMS directement avec Postman/curl
4. Vérifiez la console du navigateur (F12) pour les erreurs côté client
