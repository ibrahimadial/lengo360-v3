# 🚀 Guide d'activation Tidio sur lengo360.com

## Problème actuel

Le script Tidio se charge correctement, mais le widget ne s'affiche pas. Cela signifie généralement que **le widget n'est pas activé dans votre compte Tidio**.

---

## ✅ Solution : Activer le widget dans votre panneau Tidio

### Étape 1 : Connexion au panneau Tidio

1. Allez sur : **https://www.tidio.com/panel**
2. Connectez-vous avec vos identifiants Tidio

### Étape 2 : Vérifier l'activation du widget

1. Dans le menu de gauche, cliquez sur **"Settings"** (Paramètres)
2. Puis cliquez sur **"Channels"**
3. Sélectionnez **"Live Chat"**

### Étape 3 : Activer le widget

**Vous devez voir un bouton "Enable" ou un toggle switch**

- Si le widget est **désactivé** (rouge/gris), activez-le en cliquant dessus
- Si le widget est **activé** (vert), passez à l'étape suivante

### Étape 4 : Configurer les domaines autorisés

1. Toujours dans **Settings → Channels → Live Chat**
2. Cherchez la section **"Visibility"** ou **"Widget visibility"**
3. Vérifiez que votre domaine est autorisé :
   - Option 1 : **"Show on all pages"** (Recommandé pour le test)
   - Option 2 : Ajoutez manuellement `lengo360.com` dans la liste des domaines

### Étape 5 : Personnalisation (optionnel)

Vous pouvez personnaliser :
- La **couleur** du widget
- Le **message de bienvenue**
- La **position** (par défaut : bas à droite)
- Les **heures d'ouverture**

### Étape 6 : Sauvegarder

1. Cliquez sur **"Save"** ou **"Save changes"**
2. Attendez 1-2 minutes que les changements soient propagés

---

## 🧪 Tester l'activation

### Option 1 : Page de diagnostic complète
Accédez à : **https://lengo360.com/diagnostic-tidio.html**

Cette page va :
- ✅ Vérifier que le script se charge
- ✅ Détecter si le widget apparaît
- ✅ Donner des recommandations spécifiques
- ✅ Générer un rapport complet

### Option 2 : Page de test simple
Accédez à : **https://lengo360.com/test-tidio.html**

### Option 3 : Site principal
Accédez à : **https://lengo360.com**

**Le widget devrait apparaître en bas à gauche après 2-3 secondes**

---

## ⚠️ Problèmes courants

### 1. Le widget ne s'affiche toujours pas

**Causes possibles :**

- Le widget n'est pas activé dans votre compte Tidio
- Le domaine n'est pas autorisé
- Le compte Tidio est en mode "test" ou "offline"
- La clé publique n'est pas correcte

**Solutions :**

1. Vérifiez dans **Settings → Channels → Live Chat** que le toggle est **vert**
2. Activez **"Show on all pages"** temporairement
3. Déconnectez-vous et reconnectez-vous à Tidio
4. Videz le cache de votre navigateur (Ctrl+Shift+Delete)

### 2. Le script ne se charge pas

**Causes possibles :**

- Bloqueur de publicités (AdBlock, uBlock, etc.)
- Pare-feu d'entreprise
- Extension de confidentialité

**Solutions :**

1. Désactivez temporairement les extensions de blocage
2. Testez en **navigation privée**
3. Testez sur un autre navigateur

### 3. Erreur "Widget not found"

**Cause :**
La clé publique ne correspond pas à votre compte

**Solution :**

1. Allez dans **Settings → Installation → Website**
2. Copiez le code d'installation fourni par Tidio
3. Extrayez la clé (entre `tidio.co/` et `.js`)
4. Vérifiez qu'elle correspond à : `zpksgv9spazmw8vhrpexiuxrjkywglcu`

---

## 🔧 Vérifications dans le portail admin Lengo360

### Vérifier la clé Tidio configurée

1. Connectez-vous au portail admin : **https://lengo360.com/portal-admin**
2. Allez dans **"Paramètres de la plateforme"**
3. Section **"Widgets et Intégrations"**
4. Vérifiez que la clé Tidio est : `zpksgv9spazmw8vhrpexiuxrjkywglcu`

---

## 📊 Diagnostic via la console du navigateur

1. Ouvrez la console (F12 ou Cmd+Option+I)
2. Tapez : `window.tidioChatApi`
3. **Si vous voyez un objet** : Tidio est chargé ✅
4. **Si vous voyez "undefined"** : Tidio n'est pas chargé ❌

---

## 📞 Support Tidio

Si le problème persiste après avoir suivi ces étapes :

- **Support Tidio** : https://www.tidio.com/support
- **Email** : support@tidio.com
- **Live Chat** : Disponible sur tidio.com

---

## 🎯 Résumé des étapes essentielles

1. ✅ Connectez-vous à tidio.com/panel
2. ✅ Settings → Channels → Live Chat
3. ✅ Activez le widget (toggle vert)
4. ✅ Choisissez "Show on all pages"
5. ✅ Sauvegardez
6. ✅ Testez sur lengo360.com/diagnostic-tidio.html
7. ✅ Videz le cache si nécessaire (Ctrl+Shift+Delete)

---

## 📝 Checklist de vérification

- [ ] Compte Tidio créé et actif
- [ ] Widget activé dans Settings → Channels → Live Chat
- [ ] Domaine lengo360.com autorisé
- [ ] "Show on all pages" activé
- [ ] Changements sauvegardés
- [ ] Cache du navigateur vidé
- [ ] Test effectué sur diagnostic-tidio.html
- [ ] Widget visible en bas à gauche

---

**Une fois toutes ces étapes effectuées, le widget Tidio devrait apparaître correctement sur votre site !**
