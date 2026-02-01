# Guide Cloudflare Turnstile - Protection Anti-Robots

Ce guide explique comment activer et configurer la protection Cloudflare Turnstile pour votre plateforme Lengo 360.

## Qu'est-ce que Cloudflare Turnstile ?

Cloudflare Turnstile est une alternative moderne aux CAPTCHAs traditionnels. Il vérifie automatiquement que les visiteurs de votre site sont de vraies personnes et non des robots, sans les ennuyer avec des tests fastidieux.

## Configuration

### Étape 1 : Créer un site Turnstile sur Cloudflare

1. Connectez-vous à votre compte Cloudflare : https://dash.cloudflare.com/
2. Dans le menu de gauche, cliquez sur **"Turnstile"**
3. Cliquez sur **"Add Site"**
4. Remplissez les informations :
   - **Site name** : Lengo 360 (ou le nom de votre choix)
   - **Domain** : Ajoutez votre domaine (ex: lengo360.com)
   - **Widget Mode** : Sélectionnez **"Managed"** (recommandé)
5. Cliquez sur **"Create"**

### Étape 2 : Récupérer les clés

Après la création du site Turnstile, vous obtiendrez deux clés :

- **Site Key** (clé publique) : Commence par `0x4AAA...`
- **Secret Key** (clé secrète) : Commence par `0x4AAA...`

⚠️ **Important** : Ne partagez JAMAIS votre Secret Key publiquement !

### Étape 3 : Configurer dans Lengo 360

1. Connectez-vous au **Portail Admin** : https://portal.lengo360.com
2. Allez dans **Paramètres de la plateforme**
3. Descendez jusqu'à la section **"Newsletter & Protection"**
4. Cochez **"Activer la protection anti-robots"**
5. Collez vos clés :
   - **Site Key Cloudflare Turnstile** : Votre clé publique
   - **Secret Key Cloudflare Turnstile** : Votre clé secrète
6. Cliquez sur **"Enregistrer"**

## Comment ça fonctionne

Une fois activé :

1. **Tous les visiteurs** qui accèdent à votre site verront d'abord un écran de vérification
2. Cloudflare Turnstile vérifie automatiquement que c'est un humain (en quelques secondes)
3. Une fois vérifié, l'utilisateur peut accéder au site normalement
4. La vérification est valable **24 heures** (stockée dans le navigateur)

## Sécurité renforcée

**IMPORTANT : Vérification obligatoire**

La vérification Cloudflare Turnstile est maintenant **obligatoire** pour tous les utilisateurs :

- ✅ Aucun bouton de contournement disponible
- ✅ La vérification doit être complétée pour accéder au site
- ✅ Protection maximale contre les bots et scripts automatisés
- ✅ Sécurité renforcée pour tous les utilisateurs

Si la vérification échoue :
- L'utilisateur verra un message d'erreur clair
- Des instructions détaillées seront affichées pour résoudre le problème
- **Aucune possibilité de passer sans vérification**

Cette approche garantit que seuls les humains réels peuvent accéder à votre plateforme.

## Avantages

✅ **Protection contre les bots** : Bloque les robots malveillants et les scrapers
✅ **Aucun captcha ennuyeux** : Vérification invisible et rapide
✅ **Performance** : Impact minimal sur l'expérience utilisateur
✅ **Gratuit** : Cloudflare Turnstile est gratuit jusqu'à 1 million de requêtes/mois
✅ **Sécurité renforcée** : Protège votre site contre les attaques DDoS et le scraping

## Désactivation

Pour désactiver la protection :

1. Allez dans **Portail Admin → Paramètres de la plateforme**
2. Décochez **"Activer la protection anti-robots"**
3. Cliquez sur **"Enregistrer"**

Les utilisateurs pourront alors accéder directement au site sans vérification.

## Dépannage

### Problème : "Configuration Turnstile manquante"
- Vérifiez que vous avez bien saisi les deux clés (Site Key et Secret Key)
- Vérifiez qu'il n'y a pas d'espaces avant ou après les clés

### Problème : "Vérification échouée"
- Vérifiez que votre domaine est bien ajouté dans les paramètres Cloudflare Turnstile
- Vérifiez que les clés correspondent bien au site créé

### Problème : Widget ne s'affiche pas
- Vérifiez votre connexion Internet
- Désactivez temporairement les bloqueurs de publicités
- Vérifiez dans la console du navigateur (F12) s'il y a des erreurs

## Ressources

- Documentation officielle Cloudflare Turnstile : https://developers.cloudflare.com/turnstile/
- Dashboard Cloudflare : https://dash.cloudflare.com/
- Support Cloudflare : https://support.cloudflare.com/

## Notes techniques

- La vérification est stockée dans `sessionStorage` du navigateur
- Durée de validité : 24 heures
- Edge Function utilisée : `/functions/v1/verify-turnstile`
- Composant React : `/src/components/security/CloudflareTurnstile.tsx`
