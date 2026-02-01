# Guide de Gestion des API de Conversion de Devises

## Vue d'ensemble

Le système de gestion des API de conversion de devises permet aux administrateurs du portail de configurer et gérer plusieurs fournisseurs d'API de conversion (Open Exchange Rates, Exchange Rate API, XE, Wise, OANDA, Frankfurter).

## Accès au système

1. Connectez-vous au **Portail Admin** (https://votre-domaine.com/portal-login)
2. Dans le menu latéral, cliquez sur **Paramètres**
3. Cliquez sur l'onglet **API Conversion** (après "Géolocalisation")

## Fournisseurs disponibles

### 1. Exchange Rate API (Gratuit - Actif par défaut)
- **Type**: Gratuit
- **Limite**: 1,500 requêtes/mois
- **Clé API**: Non requise
- **Support**: Toutes les devises mondiales (MAD, GNF, XOF, XAF, etc.)
- **URL**: https://api.exchangerate-api.com/v4/latest

**Avantages**:
- Aucune inscription nécessaire
- Parfait pour débuter
- Supporte toutes les devises africaines

### 2. Open Exchange Rates (Freemium)
- **Type**: Gratuit jusqu'à 1,000 requêtes/mois
- **Clé API**: Requise (app_id)
- **Support**: Toutes les devises mondiales
- **URL**: https://openexchangerates.org/api/latest.json

**Configuration**:
1. Créez un compte sur [openexchangerates.org](https://openexchangerates.org/signup)
2. Récupérez votre `App ID`
3. Dans le portail, cliquez sur "Configurer" pour Open Exchange Rates
4. Entrez votre clé API
5. Définissez les limites (1,000 par défaut)
6. Cliquez sur "Activer"

### 3. Frankfurter (Gratuit - Limité)
- **Type**: Gratuit et sans limite
- **Clé API**: Non requise
- **Support**: Devises limitées (EUR, USD, MAD, ZAR, etc.)
- **URL**: https://api.frankfurter.app/latest

**Note**: Ne supporte PAS toutes les devises africaines (GNF non supporté)

### 4. XE Currency Data API (Premium)
- **Type**: Service premium
- **Clé API**: Requise
- **Limite**: 100,000+ requêtes/mois
- **Authentication**: Basic Auth
- **URL**: https://xecdapi.xe.com/v1/convert_from

**Avantages**:
- Haute fiabilité
- Support professionnel
- Données en temps réel

### 5. Wise (TransferWise) API (Premium)
- **Type**: Taux de change réels
- **Clé API**: Requise
- **Authentication**: Bearer Token
- **URL**: https://api.wise.com/v1/rates

**Avantages**:
- Taux utilisés pour les transferts réels
- Très précis
- Idéal pour les transactions financières

### 6. OANDA Rates API (Premium)
- **Type**: Service professionnel
- **Clé API**: Requise
- **Authentication**: Bearer Token
- **URL**: https://www1.oanda.com/rates/api/v2/rates

**Avantages**:
- Données de qualité institutionnelle
- Support 24/7
- Haute disponibilité

## Configuration d'un fournisseur

### Étape 1: Sélectionner un fournisseur
Dans la liste des fournisseurs, cliquez sur **"Configurer"** pour le fournisseur souhaité.

### Étape 2: Entrer la clé API (si requise)
- Si le fournisseur nécessite une clé API, entrez-la dans le champ approprié
- Utilisez l'icône œil pour afficher/masquer la clé
- La clé est stockée de manière sécurisée dans la base de données

### Étape 3: Définir les limites
- **Limite mensuelle**: Nombre maximum de requêtes par mois
- **Limite par heure**: Nombre maximum de requêtes par heure

### Étape 4: Enregistrer et activer
1. Cliquez sur **"Enregistrer"**
2. Cliquez sur **"Activer"** pour rendre le fournisseur actif
3. **Note**: Un seul fournisseur peut être actif à la fois

## Surveillance de l'utilisation

### Compteur de requêtes
Chaque fournisseur affiche:
- **Utilisation actuelle**: Nombre de requêtes ce mois-ci
- **Limite mensuelle**: Limite configurée
- **Pourcentage d'utilisation**: Barre de progression visuelle

### Alertes
- 🟢 **Vert** (0-70%): Utilisation normale
- 🟠 **Orange** (70-90%): Attention, limite approchée
- 🔴 **Rouge** (90-100%): Limite presque atteinte

### Réinitialisation du compteur
- **Automatique**: Le compteur se réinitialise le 1er de chaque mois
- **Manuel**: Cliquez sur "Réinitialiser le compteur" pour un reset immédiat

## Utilisation dans l'application

### Notes de frais (RH)
Quand un employé scanne un reçu en devise étrangère:
1. L'Edge Function `convert-currency` est appelée
2. Elle récupère le fournisseur actif depuis la base de données
3. Elle effectue la conversion selon le fournisseur configuré
4. Le compteur de requêtes est incrémenté automatiquement
5. Le montant converti est affiché à l'employé

### Exemple de logs
```
Converting with exchangerateapi: 100 MAD to GNF
Conversion réussie: 100 MAD = 95171 GNF (rate: 951.71)
```

## Gestion des erreurs

### Limite atteinte
Si la limite mensuelle est atteinte:
- **Message**: "Limite mensuelle de requêtes atteinte pour le fournisseur actif"
- **Code HTTP**: 429 (Too Many Requests)
- **Solution**: Basculer vers un autre fournisseur ou attendre le reset mensuel

### Fournisseur inactif
Si aucun fournisseur n'est actif:
- **Message**: "Aucun fournisseur d'API de conversion actif"
- **Solution**: Activer au moins un fournisseur

### Erreur d'API
Si l'API externe est en panne:
- **Message**: "Erreur de l'API de conversion"
- **Solution**: Basculer vers un fournisseur alternatif

## Bonnes pratiques

### 1. Configuration initiale
- Commencez avec **Exchange Rate API** (gratuit, sans clé)
- Testez les conversions dans les notes de frais
- Surveillez l'utilisation pendant 1 mois

### 2. Passage au premium
Si vous dépassez les limites gratuites:
1. **Open Exchange Rates**: Plan gratuit étendu (1,000 req/mois)
2. **XE ou OANDA**: Pour usage professionnel intensif
3. **Wise**: Pour les transactions financières critiques

### 3. Stratégie multi-fournisseur
- Configurez plusieurs fournisseurs avec leurs clés API
- Gardez-les désactivés en backup
- En cas de panne ou limite atteinte, basculez rapidement

### 4. Surveillance
- Vérifiez le compteur chaque semaine
- Configurez des alertes à 80% d'utilisation
- Prévoyez un fournisseur de secours

## Sécurité

### Protection des clés API
- Les clés API sont stockées dans la base de données Supabase
- Seuls les administrateurs du portail peuvent les voir
- Utilisez des clés API en mode "production" avec restrictions IP si possible

### Permissions
- L'accès à cette page nécessite un compte administrateur du portail
- Les utilisateurs normaux de l'application ne peuvent pas voir les clés
- Les RLS (Row Level Security) protègent les données sensibles

## Support technique

### En cas de problème
1. Vérifiez que le fournisseur est actif (indicateur vert)
2. Vérifiez que la limite n'est pas atteinte
3. Testez manuellement avec le fichier `test-currency-conversion.html`
4. Consultez les logs de l'Edge Function dans Supabase

### Logs Supabase
1. Allez sur [supabase.com](https://supabase.com)
2. Sélectionnez votre projet
3. **Edge Functions** > **convert-currency** > **Logs**
4. Cherchez les erreurs ou messages d'échec

## Questions fréquentes

### Q: Quel fournisseur choisir pour débuter ?
**R**: Exchange Rate API - gratuit, sans clé, 1,500 requêtes/mois suffit pour démarrer.

### Q: Mon compteur ne se réinitialise pas automatiquement
**R**: La réinitialisation se fait lors de la première requête du mois. Vous pouvez aussi cliquer sur "Réinitialiser le compteur".

### Q: Puis-je avoir plusieurs fournisseurs actifs ?
**R**: Non, un seul peut être actif à la fois. Cela évite les incohérences de taux.

### Q: Les taux sont-ils en temps réel ?
**R**: Oui, chaque conversion appelle l'API en temps réel. Les taux sont à jour selon la fréquence de mise à jour du fournisseur (généralement horaire ou quotidienne).

### Q: Comment tester sans consommer mes requêtes ?
**R**: Utilisez le fichier `test-currency-conversion.html` en mode développement, ou configurez un fournisseur test avec une clé dédiée.

## Contact

Pour toute assistance technique, contactez l'équipe de support Lengo 360.
