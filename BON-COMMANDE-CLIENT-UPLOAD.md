# Upload de Bon de Commande Client

## Fonctionnalité

Vous pouvez maintenant attacher le **bon de commande du client** (document papier ou numérique) directement lors de la création ou modification d'une commande client.

## Utilisation

### 1. Création/Modification de Commande

Dans le formulaire **"Nouvelle Commande Client"** :

1. Remplissez les informations de la commande
2. Dans la section "Informations de la Commande", après le champ "Description"
3. Cliquez sur **"Cliquer pour uploader"** dans la zone de drop
4. Sélectionnez le bon de commande du client depuis votre ordinateur

### 2. Formats Acceptés

Le système accepte les formats suivants :
- **PDF** (.pdf)
- **Images** (.jpg, .jpeg, .png)
- **Documents Word** (.doc, .docx)

**Taille maximum :** 5 MB

### 3. Gestion du Fichier

Une fois uploadé :
- Le nom du fichier s'affiche avec une icône 📄
- **Télécharger** : Cliquez sur l'icône de téléchargement pour ouvrir le fichier
- **Supprimer** : Cliquez sur l'icône ❌ pour retirer le fichier

Le fichier est automatiquement supprimé du stockage si vous le retirez.

## Visualisation dans la Liste

### Indicateur Visuel

Dans la liste des commandes :
- Une **petite icône bleue 📄** apparaît à côté du numéro de commande si un bon de commande est attaché
- Cela permet d'identifier rapidement les commandes avec document

### Détails Complets

Lorsque vous cliquez sur l'icône 👁 (Œil) pour voir les détails d'une commande :
- Une section **"Bon de commande client"** s'affiche en bleu
- Le nom du fichier est affiché
- Un bouton **"Télécharger"** permet d'ouvrir le document dans un nouvel onglet

## Avantages

### 1. Traçabilité
- Gardez une copie numérique du bon de commande original
- Preuve du consentement du client
- Facilite les audits et contrôles

### 2. Accessibilité
- Accès immédiat au document depuis la commande
- Plus besoin de chercher dans les emails ou dossiers
- Visible par tous les collaborateurs autorisés

### 3. Conformité
- Respect des obligations légales de conservation
- Documentation complète des transactions
- Facilitateur pour les litiges éventuels

## Stockage

Les fichiers sont stockés de manière sécurisée dans le **storage Supabase** :
- Bucket : `company-assets`
- Organisation : `{company_id}/{timestamp}-{random}.{extension}`
- Accès public pour les membres de l'entreprise uniquement

## Base de Données

### Nouvelles Colonnes dans `orders`

```sql
purchase_order_file     text    -- URL du fichier uploadé
purchase_order_filename text    -- Nom original du fichier
```

## Cas d'Usage Typiques

### 1. Commandes Importantes
Attachez systématiquement le bon de commande signé pour les commandes de grande valeur.

### 2. Audit et Conformité
Gardez une trace digitale pour faciliter les audits comptables et fiscaux.

### 3. Litiges Clients
En cas de désaccord, le bon de commande original fait foi.

### 4. Validation Interne
Permet aux managers de valider que la commande correspond bien au document signé.

## Bonnes Pratiques

1. **Uploadez systématiquement** le bon de commande pour toutes les commandes importantes
2. **Vérifiez la lisibilité** du document avant de l'uploader
3. **Utilisez le format PDF** de préférence pour garantir l'intégrité du document
4. **Nommez clairement** vos fichiers avant l'upload (ex: BC-CLIENT-2026-001.pdf)

## Sécurité

- Les fichiers sont stockés dans un bucket sécurisé
- Seuls les membres de l'entreprise peuvent y accéder
- Suppression automatique du storage si le fichier est retiré de la commande
- Validation stricte des types de fichiers acceptés

## Notes Techniques

- **Migration appliquée** : `add_purchase_order_file_to_orders`
- **Composants modifiés** :
  - `OrderForm.tsx` : Ajout du champ d'upload
  - `OrderList.tsx` : Affichage de l'indicateur et du lien de téléchargement
- **Bucket storage** : `company-assets`
