# 🛡️ Activation Cloudflare Turnstile - Guide Complet

## Étape 1 : Obtenir les clés Cloudflare Turnstile

### 1.1 Créer un widget Turnstile

1. Connectez-vous à [Cloudflare Dashboard](https://dash.cloudflare.com)
2. Dans le menu de gauche, cliquez sur **Turnstile**
3. Cliquez sur **Add site** (Ajouter un site)

### 1.2 Configuration du widget

Remplissez le formulaire :

**Site name** (Nom du site) :
```
Lengo360 - Production
```

**Domain** (Domaine) :
```
lengo360.com
```

**Widget Mode** (Mode du widget) :
- Choisissez **Managed** (Recommandé)
  - Mode invisible : vérifie automatiquement en arrière-plan
  - Challenge uniquement si suspect

**Widget Appearance** (Apparence) :
- Theme : **Auto** (s'adapte au thème de votre site)

Cliquez sur **Create** (Créer)

### 1.3 Récupérer les clés

Après création, vous verrez :

```
Site Key (Clé publique)
0x4AAAAAAAxxxxxxxxxxxxxxxxxx
```

```
Secret Key (Clé secrète)
0x4AAAAAAAyyyyyyyyyyyyyyyyyy
```

**⚠️ Conservez ces clés en sécurité !**

---

## Étape 2 : Configuration dans Lengo360

### 2.1 Connexion au portail admin

1. Allez sur : `https://portal.lengo360.com/portal-login`
2. Connectez-vous avec vos identifiants admin

### 2.2 Accéder aux paramètres

1. Dans le menu de gauche, cliquez sur **Paramètres Plateforme**
2. Descendez jusqu'à la section **Newsletter & Abonnements**
3. Cherchez la section **Protection Anti-Robots (Cloudflare Turnstile)**

### 2.3 Activer et configurer

1. **Cochez** la case "Activer la protection anti-robots"

2. **Collez la Site Key** (clé publique) :
   ```
   Site Key (Clé Publique) *
   [0x4AAAAAAAxxxxxxxxxxxxxxxxxx]
   ```

3. **Collez la Secret Key** (clé secrète) :
   ```
   Secret Key (Clé Secrète) *
   [0x4AAAAAAAyyyyyyyyyyyyyyyyyy]
   ```
   - Cliquez sur l'icône œil pour voir/masquer la clé

4. **Cliquez sur Enregistrer**

---

## Étape 3 : Vérification

### 3.1 Test sur la page d'inscription

1. Ouvrez une **navigation privée** (Incognito)
2. Allez sur : `https://lengo360.com/register`
3. Vous devriez voir le widget Turnstile :
   - En mode "Managed" : vérifie automatiquement en arrière-plan
   - En mode "Non-Interactive" : petite coche verte
   - En mode "Invisible" : rien de visible (vérifie silencieusement)

### 3.2 Test sur la newsletter

1. Allez sur `https://lengo360.com`
2. Scroll vers le bas (footer)
3. Essayez de vous abonner à la newsletter
4. Le widget Turnstile devrait apparaître

### 3.3 Vérifier les logs

Dans le dashboard Cloudflare Turnstile :
- **Analytics** → Vous verrez les statistiques
- Nombre de vérifications
- Taux de succès
- Challenges affichés

---

## Configuration Avancée (Optionnel)

### Mode du widget

Vous pouvez changer le mode dans Cloudflare :

1. **Managed** (Recommandé) :
   - Invisible pour les utilisateurs légitimes
   - Challenge uniquement si comportement suspect

2. **Non-Interactive** :
   - Affiche une coche verte
   - Plus rapide, moins de frictions

3. **Invisible** :
   - Totalement invisible
   - Vérifie en arrière-plan
   - Meilleure expérience utilisateur

### Règles personnalisées

Dans Cloudflare Turnstile → **Settings** :

**Pre-Clearance Duration** :
- Temps de validité d'une vérification réussie
- Recommandé : 15 minutes

**Challenge Difficulty** :
- Low : Moins strict (recommandé)
- Normal : Équilibré
- High : Plus strict (plus de challenges)

---

## Où Turnstile est-il actif ?

Une fois activé, Turnstile protège :

### ✅ Pages protégées
- Page d'inscription `/register`
- Formulaire de newsletter (footer)
- Formulaire de contact `/contact`
- Tout le site si activé globalement

### Comment ça marche

1. **Utilisateur visite la page** → Turnstile analyse le comportement
2. **Comportement normal** → Accès direct (invisible)
3. **Comportement suspect** → Challenge JavaScript
4. **Bot détecté** → Blocage

---

## Désactivation

Pour désactiver Turnstile :

1. Portail admin → **Paramètres Plateforme**
2. Section **Newsletter & Abonnements**
3. **Décochez** "Activer la protection anti-robots"
4. Cliquez **Enregistrer**

---

## Dépannage

### ❌ Widget ne s'affiche pas

**Cause possible** : Clés incorrectes

**Solution** :
1. Vérifiez que les clés sont correctement copiées
2. Pas d'espaces au début/fin
3. Vérifiez que le domaine dans Cloudflare correspond

### ❌ "Invalid site key"

**Cause** : Site Key incorrecte ou expirée

**Solution** :
1. Vérifiez la Site Key dans Cloudflare
2. Générez une nouvelle clé si nécessaire
3. Mettez à jour dans le portail admin

### ❌ "Secret key verification failed"

**Cause** : Secret Key incorrecte

**Solution** :
1. Vérifiez la Secret Key dans Cloudflare
2. Assurez-vous qu'elle n'est pas révoquée
3. Collez-la à nouveau dans le portail

### ❌ "Domain mismatch"

**Cause** : Le domaine configuré dans Cloudflare ne correspond pas

**Solution** :
1. Dans Cloudflare Turnstile → Cliquez sur votre site
2. **Settings** → **Domains**
3. Ajoutez tous vos domaines :
   ```
   lengo360.com
   www.lengo360.com
   app.lengo360.com
   ```

### ❌ Widget bloque les utilisateurs légitimes

**Cause** : Mode trop strict

**Solution** :
1. Dans Cloudflare Turnstile → **Settings**
2. Changez **Widget Mode** : Managed ou Non-Interactive
3. Réduisez **Challenge Difficulty** à "Low"

---

## Statistiques et Monitoring

### Dashboard Cloudflare

Dans Cloudflare Turnstile → **Analytics** :

- **Solve Rate** : % de vérifications réussies
  - Bon : > 95%
  - Suspect : < 80%

- **Interactive Challenges** : Nombre de challenges affichés
  - Bas = Bonne expérience utilisateur

- **Solve Time** : Temps moyen de résolution
  - Bon : < 1 seconde

### Alertes

Configurez des alertes dans Cloudflare :
1. **Notifications** → **Add**
2. Alerte si solve rate < 90%
3. Email d'alerte

---

## Sécurité

### ✅ Bonnes pratiques

1. **Ne partagez jamais la Secret Key**
2. **Changez les clés tous les 6 mois**
3. **Surveillez les analytics régulièrement**
4. **Activez les logs d'erreurs**

### ⚠️ À éviter

1. ❌ Exposer la Secret Key dans le code frontend
2. ❌ Utiliser la même clé pour tous les environnements
3. ❌ Désactiver Turnstile si vous avez du spam

### 🔒 Clés multiples

Créez des clés différentes pour :
- **Production** : `lengo360.com`
- **Test** : `test.lengo360.com`
- **Local** : `localhost`

---

## Alternative : Mode Test

Pour tester sans créer de vraies clés :

### Clés de test Cloudflare

Site Key (test - always passes) :
```
1x00000000000000000000AA
```

Secret Key (test - always passes) :
```
1x0000000000000000000000000000000AA
```

**⚠️ N'utilisez JAMAIS en production !**

---

## Support

### Cloudflare Support
- Documentation : https://developers.cloudflare.com/turnstile/
- Support : https://support.cloudflare.com

### Vérifier l'état de Cloudflare
- Status : https://www.cloudflarestatus.com

### Community
- Forum : https://community.cloudflare.com/tag/turnstile

---

## Résumé Rapide

1. **Cloudflare** → Turnstile → Add site
2. Copier **Site Key** + **Secret Key**
3. **Portal admin** → Paramètres Plateforme → Newsletter
4. Activer + Coller les clés → Enregistrer
5. Tester sur `/register`

✅ C'est activé !
