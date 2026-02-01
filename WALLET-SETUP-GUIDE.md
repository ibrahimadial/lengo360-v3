# Guide de Configuration Apple Wallet & Google Wallet

Ce guide vous explique comment les **administrateurs de la plateforme** configurent Apple Wallet et Google Wallet.

**Note:** Les entreprises utilisent les certificats de la plateforme et personnalisent uniquement le **design** de leurs cartes (couleurs, logo, templates).

## 🍎 Configuration Apple Wallet

### Étape 1 : Créer un compte Apple Developer

1. Allez sur [https://developer.apple.com](https://developer.apple.com)
2. Inscrivez-vous avec votre compte Apple (99 USD/an)
3. Complétez votre profil d'entreprise

### Étape 2 : Créer un Pass Type ID

1. Connectez-vous à [Apple Developer Portal](https://developer.apple.com/account)
2. Allez dans **Certificates, Identifiers & Profiles**
3. Cliquez sur **Identifiers** → **+** (nouveau)
4. Sélectionnez **Pass Type IDs**
5. Créez un identifiant unique :
   - Format : `pass.com.votreentreprise.businesscard`
   - Exemple : `pass.com.lengo360.businesscard`
6. Enregistrez et notez cet identifiant

### Étape 3 : Obtenir le Team ID

1. Dans Apple Developer Portal
2. Allez dans **Membership**
3. Copiez votre **Team ID** (format : `ABCD1234EF`)

### Étape 4 : Créer un Certificat Pass

1. Dans **Certificates, Identifiers & Profiles**
2. Cliquez sur **Certificates** → **+**
3. Sélectionnez **Pass Type ID Certificate**
4. Choisissez votre Pass Type ID créé précédemment
5. Téléchargez et créez une CSR (Certificate Signing Request) depuis votre Mac :
   - Ouvrez **Keychain Access** (Trousseau d'accès)
   - Menu : **Keychain Access** → **Certificate Assistant** → **Request a Certificate from a Certificate Authority**
   - Remplissez avec votre email et nom
   - Sélectionnez **Saved to disk**
6. Téléchargez la CSR sur Apple Developer Portal
7. Téléchargez le certificat (.cer)
8. Double-cliquez sur le certificat pour l'importer dans Keychain Access
9. Exportez en format .p12 :
   - Dans Keychain Access, trouvez votre certificat
   - Clic droit → **Export**
   - Format : **Personal Information Exchange (.p12)**
   - Définissez un mot de passe fort
   - Sauvegardez le fichier

### Étape 5 : Configurer dans Lengo 360 (Administrateurs seulement)

1. Connectez-vous en tant qu'**Administrateur de la plateforme**
2. Allez dans **Portal Admin** → **Wallet Settings**
3. Activez **Apple Wallet**
4. Renseignez :
   - **Pass Type ID** : `pass.com.lengo360.businesscard`
   - **Team ID** : Votre Team ID (ex: `ABCD1234EF`)
   - **Certificat** : Téléchargez votre fichier .p12
   - **Mot de passe** : Le mot de passe du certificat .p12
5. Sauvegardez

**Toutes les entreprises utiliseront ces certificats.**

---

## 🌐 Configuration Google Wallet

### Étape 1 : Créer un compte Google Cloud

1. Allez sur [Google Cloud Console](https://console.cloud.google.com)
2. Créez un nouveau projet
3. Nommez-le (ex: "Lengo360 Business Cards")

### Étape 2 : Activer l'API Google Wallet

1. Dans Google Cloud Console
2. Menu **APIs & Services** → **Library**
3. Recherchez **"Google Wallet API"**
4. Cliquez sur **Enable**

### Étape 3 : Obtenir un Issuer ID

1. Allez sur [Google Pay & Wallet Console](https://pay.google.com/business/console)
2. Créez un compte Business si nécessaire
3. Acceptez les conditions d'utilisation
4. Obtenez votre **Issuer ID** (19 chiffres)
   - Format : `3388000000000000000`
5. Notez cet identifiant

### Étape 4 : Créer un Service Account

1. Dans Google Cloud Console
2. Menu **IAM & Admin** → **Service Accounts**
3. Cliquez sur **Create Service Account**
4. Renseignez :
   - **Name** : `wallet-service-account`
   - **Description** : "Service account for business cards"
5. Cliquez sur **Create and Continue**
6. Ajoutez le rôle : **Owner** ou **Google Wallet API Admin**
7. Cliquez sur **Done**

### Étape 5 : Créer une clé JSON

1. Dans la liste des Service Accounts
2. Cliquez sur votre service account
3. Onglet **Keys**
4. **Add Key** → **Create new key**
5. Type : **JSON**
6. Téléchargez le fichier JSON

### Étape 6 : Configurer dans Lengo 360 (Administrateurs seulement)

1. Connectez-vous en tant qu'**Administrateur de la plateforme**
2. Allez dans **Portal Admin** → **Wallet Settings**
3. Activez **Google Wallet**
4. Renseignez :
   - **Issuer ID** : Votre identifiant (19 chiffres)
   - **Service Account** : Téléchargez votre fichier JSON
5. Sauvegardez

**Toutes les entreprises utiliseront ces certificats.**

---

## 🎨 Personnalisation pour les Entreprises

### Templates Prédéfinis

4 templates professionnels sont disponibles :

1. **Professionnel Classique** : Design élégant et sobre, parfait pour les cadres
2. **Moderne & Dynamique** : Couleurs vives pour startups et créatifs
3. **Élégant & Luxe** : Style sophistiqué pour services premium
4. **Minimaliste & Clean** : Design épuré pour architectes et designers

### Design Personnalisé

Dans **Profil → Ma Carte de Visite**, chaque utilisateur peut :

1. **Choisir un template** : Cliquez sur "Choisir un template" pour appliquer un design prédéfini
2. **Personnaliser les couleurs** :
   - Couleur principale
   - Couleur secondaire
   - Couleur du texte
3. **Personnaliser le style** :
   - Motif de fond (uni, dégradé, points)
   - Bordures (carrées, légères, moyennes, arrondies)
   - Style de police (moderne, classique, élégant)
4. **Sélectionner les informations** :
   - Photo de profil
   - Logo de l'entreprise
   - Téléphone, email, réseaux sociaux
   - Site web, adresse

---

## 🔒 Sécurité

- Les certificats de la plateforme sont **chiffrés** dans la base de données
- Les clés privées ne sont **jamais exposées** au frontend
- Toutes les entreprises partagent les **mêmes certificats** (gérés par la plateforme)
- Les passes sont générés **côté serveur** de manière sécurisée
- Chaque entreprise personnalise uniquement le **design** de ses cartes

---

## 📱 Utilisation

Une fois configuré :

1. Les utilisateurs créent leur carte dans **Profil → Ma Carte de Visite**
2. Ils personnalisent le design et les informations
3. Ils cliquent sur **Apple Wallet** ou **Google Wallet** pour générer leur passe
4. Le passe utilise **vos certificats** avec **votre branding**
5. Les utilisateurs peuvent partager le lien généré

---

## ❓ FAQ

### Les entreprises ont-elles leurs propres certificats ?

Non, toutes les entreprises utilisent les certificats de la plateforme. Seul l'administrateur de la plateforme configure les certificats Apple et Google. Les entreprises personnalisent uniquement le design de leurs cartes.

### Les certificats expirent-ils ?

Oui :
- **Apple** : Les certificats expirent après 1 an
- **Google** : Les clés de service account n'expirent pas, mais peuvent être révoquées

### Combien coûte la configuration ?

- **Apple Developer** : 99 USD/an
- **Google Cloud** : Gratuit pour usage standard (jusqu'à 10,000 passes/mois)

### Puis-je tester avant de publier ?

Oui, vous pouvez générer des passes de test avec vos certificats de développement Apple.

---

## 🆘 Support

Si vous rencontrez des problèmes :

1. Vérifiez que tous les identifiants sont corrects
2. Assurez-vous que les certificats ne sont pas expirés
3. Vérifiez que l'API Google Wallet est activée
4. Contactez le support Lengo 360 pour assistance

---

**Félicitations !** Vous avez maintenant une configuration complète avec personnalisation totale pour vos cartes de visite virtuelles.
