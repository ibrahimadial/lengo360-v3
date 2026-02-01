# Guide de débogage - Page blanche au dashboard

## Problème

Page blanche lorsque vous essayez d'accéder à un menu dans le dashboard.

## Solutions appliquées

### 1. Ajout d'un indicateur de chargement

Un spinner s'affiche maintenant pendant le chargement des permissions et modules. Si vous voyez une page blanche au lieu du spinner, c'est qu'il y a une erreur JavaScript.

### 2. Validation automatique de selectedItem

Le système vérifie maintenant que `selectedItem` n'est pas vide et le réinitialise automatiquement à 'dashboard' si nécessaire.

### 3. Logs de debug dans la console

Des messages de debug s'affichent dans la console du navigateur :
- `📍 selectedItem actuel: [valeur]` - Affiche la page actuellement sélectionnée
- `⚠️ selectedItem est vide, réinitialisation à dashboard` - Indique un problème de navigation

## Comment déboguer

### Étape 1 : Ouvrir la console du navigateur

1. Appuyez sur `F12` ou clic droit > "Inspecter"
2. Allez dans l'onglet "Console"
3. Rafraîchissez la page (`Ctrl+R` ou `F5`)

### Étape 2 : Vérifier les erreurs

Recherchez dans la console :
- ❌ Messages d'erreur en rouge
- ⚠️ Avertissements en jaune
- 📍 Messages de debug

### Étape 3 : Vider le cache

Si le problème persiste :

1. **Vider le localStorage** :
   ```javascript
   // Dans la console du navigateur :
   localStorage.clear()
   location.reload()
   ```

2. **Vider le cache complet** :
   - Chrome/Edge : `Ctrl+Shift+Del` > Cocher "Images et fichiers en cache" > "Effacer les données"
   - Firefox : `Ctrl+Shift+Del` > Cocher "Cache" > "Effacer maintenant"

### Étape 4 : Vérifier les permissions

Si vous voyez le message "Accès refusé", votre utilisateur n'a pas les permissions nécessaires. Contactez un administrateur.

## Cas spécifiques

### Page blanche immédiate (pas de spinner)

**Cause** : Erreur JavaScript qui empêche le rendu
**Solution** : Vérifier la console pour l'erreur exacte

### Spinner de chargement qui ne disparaît pas

**Cause** : Les permissions ou modules ne se chargent pas
**Solution** :
1. Vérifier la connexion internet
2. Vérifier que Supabase est accessible
3. Regarder les erreurs réseau dans l'onglet "Network" des DevTools

### Certains menus fonctionnent, d'autres non

**Cause** : Permissions insuffisantes pour certains modules
**Solution** : Vérifier les permissions de votre rôle dans "Paramètres > Utilisateurs"

## Correction du localStorage corrompu

Si le localStorage contient une valeur invalide :

```javascript
// Dans la console :
console.log('Page actuelle :', localStorage.getItem('selectedPage'));

// Si la valeur semble étrange, réinitialisez :
localStorage.setItem('selectedPage', 'dashboard');
location.reload();
```

## Messages d'erreur courants

### "Cannot read property 'length' of undefined"

**Cause** : Un tableau attendu est undefined
**Solution** : Attendre que les données se chargent (le spinner devrait s'afficher)

### "Maximum update depth exceeded"

**Cause** : Boucle infinie dans un useEffect
**Solution** : Vider le localStorage et recharger

### "Failed to fetch"

**Cause** : Problème de connexion à Supabase
**Solution** : Vérifier les variables d'environnement et la connexion internet

## Informations techniques

### Structure de navigation

L'application utilise un système de navigation basé sur `selectedItem` :
- Valeur stockée dans `localStorage.getItem('selectedPage')`
- Valeur par défaut : `'dashboard'`
- Chaque clic sur un menu met à jour `selectedItem`
- Le rendu conditionnel affiche le composant correspondant

### Ordre de chargement

1. ✅ Authentification (AuthContext)
2. ✅ Permissions utilisateur (usePermissions)
3. ✅ Modules de l'entreprise (useCompanyModules)
4. ✅ Affichage du dashboard

Si l'une de ces étapes échoue, vous verrez une page blanche ou un spinner infini.

## Support

Si aucune de ces solutions ne fonctionne :

1. Prenez une capture d'écran de la console avec les erreurs
2. Notez l'URL exacte où le problème se produit
3. Notez les étapes pour reproduire le problème
4. Contactez le support avec ces informations

## Logs utiles pour le support

Exécutez ces commandes dans la console et envoyez les résultats :

```javascript
console.log('User:', JSON.parse(sessionStorage.getItem('supabase.auth.token') || '{}'));
console.log('SelectedPage:', localStorage.getItem('selectedPage'));
console.log('Permissions:', localStorage.getItem('userPermissions'));
console.log('Current URL:', window.location.href);
```

---

**Dernière mise à jour** : 2026-01-26
**Version** : 1.1.0
