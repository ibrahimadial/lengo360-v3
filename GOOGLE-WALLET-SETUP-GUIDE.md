# Guide de Configuration Google Wallet

Ce guide explique comment configurer Google Wallet pour permettre la génération de cartes de visite virtuelles dans votre application.

## Prérequis

1. Un compte Google Cloud Platform (GCP)
2. Accès au Google Pay & Wallet Console
3. Droits d'administrateur de la plateforme

## Étape 1: Créer un Projet Google Cloud

1. Accédez à [Google Cloud Console](https://console.cloud.google.com)
2. Créez un nouveau projet ou sélectionnez un projet existant
3. Notez l'ID du projet

## Étape 2: Activer l'API Google Wallet

1. Dans le menu de navigation, allez dans **APIs & Services** > **Library**
2. Recherchez "Google Wallet API"
3. Cliquez sur **Enable** pour activer l'API

## Étape 3: Créer un Service Account

1. Allez dans **APIs & Services** > **Credentials**
2. Cliquez sur **Create Credentials** > **Service Account**
3. Remplissez les informations:
   - **Service account name**: "Wallet Pass Generator"
   - **Service account ID**: généré automatiquement
   - **Description**: "Service account pour générer des passes Google Wallet"
4. Cliquez sur **Create and Continue**
5. Accordez le rôle **Service Account Token Creator**
6. Cliquez sur **Done**

## Étape 4: Générer une Clé JSON

1. Dans la liste des service accounts, trouvez celui que vous venez de créer
2. Cliquez sur les trois points à droite et sélectionnez **Manage keys**
3. Cliquez sur **Add Key** > **Create new key**
4. Sélectionnez le format **JSON**
5. Cliquez sur **Create**
6. Le fichier JSON sera téléchargé automatiquement
7. **IMPORTANT**: Gardez ce fichier en sécurité, il contient vos credentials privées

## Étape 5: Obtenir l'Issuer ID

1. Accédez au [Google Pay & Wallet Console](https://pay.google.com/business/console)
2. Sélectionnez votre projet
3. Allez dans **Google Wallet API** > **Issuer account**
4. Copiez votre **Issuer ID** (format: `3388000000XXXXXXXXX`)

## Étape 6: Configurer dans la Plateforme

1. Connectez-vous en tant qu'administrateur de la plateforme
2. Allez dans **Paramètres de la Plateforme** > **Wallet Settings**
3. Dans la section **Google Wallet**:
   - **Issuer ID**: Collez l'Issuer ID obtenu à l'étape 5
   - **Service Account JSON**: Ouvrez le fichier JSON téléchargé à l'étape 4 et copiez tout son contenu
   - Cochez **Activer Google Wallet**
4. Cliquez sur **Sauvegarder**

## Structure du Service Account JSON

Le fichier JSON doit contenir au minimum:

```json
{
  "type": "service_account",
  "project_id": "votre-projet-id",
  "private_key_id": "...",
  "private_key": "-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n",
  "client_email": "wallet-pass-generator@votre-projet.iam.gserviceaccount.com",
  "client_id": "...",
  "auth_uri": "https://accounts.google.com/o/oauth2/auth",
  "token_uri": "https://oauth2.googleapis.com/token",
  "auth_provider_x509_cert_url": "https://www.googleapis.com/oauth2/v1/certs",
  "client_x509_cert_url": "..."
}
```

## Étape 7: Créer une Classe de Pass (Optionnel)

Google Wallet créera automatiquement une classe de pass pour chaque entreprise. Cependant, vous pouvez aussi créer une classe manuellement:

1. Dans le Google Pay & Wallet Console
2. Allez dans **Google Wallet API** > **Generic pass**
3. Cliquez sur **Create class**
4. Configurez:
   - **Class ID**: `votre-issuer-id.business_card_nom_entreprise`
   - **Issuer name**: Nom de votre plateforme
   - **Review status**: Under Review

## Test

1. Un utilisateur crée une carte de visite
2. Clique sur **Sauvegarder**
3. Clique sur **Google Wallet**
4. Une URL est générée
5. Sur mobile, l'utilisateur peut ouvrir cette URL et ajouter la carte à Google Wallet

## Dépannage

### Erreur: "Google Wallet API key is not configured"
- Vérifiez que vous avez bien collé le contenu complet du fichier JSON dans les paramètres
- Assurez-vous que le JSON est valide (pas de caractères manquants)

### Erreur: "Invalid Google service account credentials format"
- Le JSON est corrompu ou incomplet
- Téléchargez à nouveau le fichier JSON depuis Google Cloud Console

### Erreur sur téléphone: "Une erreur s'est produite"
- Vérifiez que l'API Google Wallet est bien activée dans votre projet GCP
- Vérifiez que le service account a les bonnes permissions
- Vérifiez que l'Issuer ID est correct
- Attendez quelques minutes pour la propagation des paramètres

### Le pass ne s'affiche pas correctement
- Vérifiez que les URLs des images (logo, photo) sont accessibles publiquement
- Vérifiez que les couleurs sont au format hexadécimal sans le #

## Sécurité

- Ne partagez JAMAIS votre fichier Service Account JSON
- Stockez-le de manière sécurisée
- Si compromis, révoqué immédiatement dans Google Cloud Console et créez-en un nouveau
- Les credentials sont chiffrés dans la base de données

## Limitations

- Un pass peut être mis à jour, mais certaines modifications nécessitent la création d'un nouveau pass
- Les images doivent être hébergées sur des URLs HTTPS accessibles publiquement
- Les passes sont valides indéfiniment sauf révocation manuelle

## Support

Pour toute question ou problème:
1. Vérifiez d'abord ce guide
2. Consultez la [documentation officielle Google Wallet](https://developers.google.com/wallet)
3. Contactez le support technique de la plateforme
