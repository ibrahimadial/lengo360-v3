# 📦 Intégration pCloud Storage - Guide Complet

## 🎯 Vue d'ensemble

L'intégration pCloud permet de stocker tous les fichiers des abonnés sur pCloud.com, offrant un stockage cloud sécurisé, fiable et évolutif. Cette solution centralise la gestion des fichiers de toutes les entreprises utilisatrices de la plateforme.

---

## 🏗️ Architecture

### Composants Créés

#### 1. Base de Données (3 tables)

**`pcloud_settings`** - Configuration globale pCloud (Portal Admin uniquement)
- API Key et Access Token
- Datacenter (Europe ou USA)
- Configuration des fichiers autorisés
- Taille maximale des fichiers

**`company_storage_usage`** - Suivi de l'utilisation par entreprise
- Nombre de fichiers
- Taille totale utilisée
- Quota de stockage
- Calcul en temps réel

**`pcloud_file_mappings`** - Mappage des fichiers
- Référence interne ↔ pCloud File ID
- Métadonnées complètes
- Type de module
- Statistiques d'accès

#### 2. Edge Functions (4 fonctions)

**`upload-to-pcloud`** - Upload de fichiers
- Validation du quota
- Création automatique des dossiers
- Gestion des erreurs
- Mise à jour de l'usage

**`download-from-pcloud`** - Téléchargement de fichiers
- Génération de liens de téléchargement
- Statistiques d'accès
- Vérification des permissions

**`delete-from-pcloud`** - Suppression de fichiers
- Suppression dans pCloud
- Mise à jour du quota
- Nettoyage de la base de données

**`list-pcloud-files`** - Liste des fichiers
- Filtrage par module
- Pagination
- Statistiques de stockage

#### 3. Composants React (3 composants)

**`PCloudSettingsManager`** - Gestion Portal Admin
- Configuration API pCloud
- Test de connexion
- Statistiques globales
- Paramètres des fichiers

**`StorageQuotaManager`** - Gestion des quotas
- Affichage en temps réel
- Alertes de quota
- Conseils d'optimisation
- Statistiques détaillées

**`usePCloudUpload`** - Hook personnalisé
- Upload simplifié
- Suivi de progression
- Gestion des erreurs
- Téléchargement et suppression

---

## 🚀 Configuration

### Étape 1 : Créer un Compte pCloud

1. Allez sur [pcloud.com](https://www.pcloud.com)
2. Créez un compte (Recommandé: Plan Business)
3. Choisissez votre datacenter :
   - **Europe** : `eapi.pcloud.com` (RGPD compliant)
   - **USA** : `api.pcloud.com`

### Étape 2 : Obtenir l'API Key

1. Connectez-vous à votre compte pCloud
2. Allez dans **Paramètres** → **Sécurité** → **API Access**
3. Générez une nouvelle API Key
4. Copiez l'API Key (à utiliser dans le Portal Admin)

### Étape 3 : Configurer dans le Portal Admin

1. Connectez-vous au **Portal Admin**
2. Menu **Paramètres** → **Stockage pCloud**
3. Entrez votre **API Key**
4. Sélectionnez le **Datacenter** (Europe ou USA)
5. Cliquez sur **Tester la connexion**
6. Si la connexion réussit, **activez le stockage pCloud**
7. Configurez les paramètres :
   - **Taille maximale** : Par défaut 100 MB
   - **Types de fichiers** : Par défaut pdf, doc, jpg, png, etc.
   - **Création automatique de dossiers** : Activé

8. Cliquez sur **Sauvegarder**

---

## 📂 Structure des Dossiers

Les fichiers sont organisés automatiquement sur pCloud selon cette structure :

```
/pays/entreprise_id/module/année/mois/fichier.ext
```

### Exemple

```
/CI/550e8400-e29b-41d4-a716-446655440000/invoice/2026/01/facture_001.pdf
/CI/550e8400-e29b-41d4-a716-446655440000/quote/2026/01/devis_042.pdf
/GN/660e8400-e29b-41d4-a716-446655440001/expense/2026/01/recu_taxi.jpg
```

### Modules Supportés

- `invoice` - Factures
- `quote` - Devis
- `order` - Commandes
- `expense` - Dépenses
- `document` - Documents
- `hr` - Ressources Humaines
- `workplace` - Espace de travail
- `project` - Projets
- `other` - Autres

---

## 💻 Utilisation dans l'Application

### Upload de Fichiers

#### Avec le Hook `usePCloudUpload`

```typescript
import { usePCloudUpload } from '../../hooks/usePCloudUpload';

function MyComponent() {
  const { uploadFile, uploading, progress } = usePCloudUpload();

  const handleFileUpload = async (file: File) => {
    const result = await uploadFile(file, {
      moduleType: 'invoice',
      referenceId: invoiceId,
      referenceTable: 'invoices',
      metadata: { invoiceNumber: 'INV-001' }
    });

    if (result.success) {
      console.log('File uploaded:', result.file);
    } else {
      console.error('Upload failed:', result.error);
    }
  };

  return (
    <div>
      <input type="file" onChange={(e) => {
        if (e.target.files?.[0]) {
          handleFileUpload(e.target.files[0]);
        }
      }} />

      {uploading && (
        <div className="mt-2">
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className="bg-blue-600 h-2 rounded-full transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="text-sm text-gray-600 mt-1">{progress}%</p>
        </div>
      )}
    </div>
  );
}
```

### Téléchargement de Fichiers

```typescript
const { getDownloadLink } = usePCloudUpload();

const handleDownload = async (fileId: string) => {
  const link = await getDownloadLink(fileId);
  if (link) {
    window.open(link, '_blank');
  }
};
```

### Suppression de Fichiers

```typescript
const { deleteFile } = usePCloudUpload();

const handleDelete = async (fileId: string) => {
  const success = await deleteFile(fileId);
  if (success) {
    console.log('File deleted successfully');
  }
};
```

### Liste des Fichiers

```typescript
import { supabase } from '../lib/supabase';

const fetchFiles = async () => {
  const { data, error } = await supabase.functions.invoke('list-pcloud-files', {
    body: {
      moduleType: 'invoice', // Optionnel
      referenceId: invoiceId, // Optionnel
      limit: 50,
      offset: 0
    }
  });

  if (data?.success) {
    console.log('Files:', data.files);
    console.log('Storage stats:', data.storage);
  }
};
```

---

## 📊 Gestion des Quotas

### Quotas par Défaut

- **Plan Gratuit** : 5 GB
- **Plan Starter** : 10 GB
- **Plan Business** : 50 GB
- **Plan Enterprise** : 200 GB

### Mise à Jour des Quotas

Les quotas sont liés aux plans d'abonnement. Pour modifier le quota d'une entreprise :

```sql
UPDATE company_storage_usage
SET storage_limit_bytes = 53687091200 -- 50 GB
WHERE company_id = 'uuid-de-lentreprise';
```

### Vérification du Quota

Le quota est vérifié automatiquement avant chaque upload. Si le quota est dépassé, l'upload est refusé avec un message d'erreur.

### Affichage du Quota

Utilisez le composant `StorageQuotaManager` dans les paramètres de l'entreprise :

```typescript
import StorageQuotaManager from '../components/settings/StorageQuotaManager';

function SettingsPage() {
  return (
    <div>
      <h2>Stockage</h2>
      <StorageQuotaManager />
    </div>
  );
}
```

---

## 🔐 Sécurité

### Row Level Security (RLS)

✅ **Activé sur toutes les tables**

- Les utilisateurs ne peuvent voir que les fichiers de leur entreprise
- Les utilisateurs ne peuvent supprimer que leurs propres fichiers
- Le service role peut gérer tous les fichiers

### Validation des Fichiers

1. **Type de fichier** : Vérifié par extension
2. **Taille** : Limitée par `max_file_size_mb` (100 MB par défaut)
3. **Quota** : Vérifié avant chaque upload
4. **Authentification** : JWT token requis pour tous les endpoints

### Chiffrement

- **Transmission** : HTTPS (TLS 1.3)
- **Stockage** : pCloud utilise le chiffrement AES-256
- **API Key** : Stockée dans la base de données (à chiffrer si nécessaire)

---

## 📈 Monitoring

### Statistiques Disponibles

**Portal Admin** - Statistiques globales
- Nombre d'entreprises utilisant pCloud
- Nombre total de fichiers
- Taille totale utilisée
- Moyenne par entreprise

**Entreprise** - Statistiques individuelles
- Nombre de fichiers
- Espace utilisé
- Quota restant
- Pourcentage d'utilisation

### Realtime

Les statistiques sont mises à jour en temps réel grâce à :
- Triggers de mise à jour automatique
- Supabase Realtime pour les notifications
- Recalcul automatique après chaque opération

---

## 🛠️ Fonctions de Base de Données

### `check_storage_quota(company_id, file_size_bytes)`

Vérifie si une entreprise peut uploader un fichier.

```sql
SELECT check_storage_quota(
  '550e8400-e29b-41d4-a716-446655440000'::uuid,
  1048576 -- 1 MB
);
-- Returns: true ou false
```

### `increment_storage_usage(company_id, file_size_bytes)`

Incrémente l'utilisation du stockage après un upload réussi.

```sql
SELECT increment_storage_usage(
  '550e8400-e29b-41d4-a716-446655440000'::uuid,
  1048576 -- 1 MB
);
```

### `get_company_storage_stats(company_id)`

Récupère les statistiques de stockage d'une entreprise.

```sql
SELECT * FROM get_company_storage_stats(
  '550e8400-e29b-41d4-a716-446655440000'::uuid
);
-- Returns: total_files, total_size_bytes, storage_limit_bytes, usage_percentage, available_bytes
```

---

## 🧪 Tests

### Test de Connexion

Dans le Portal Admin → Stockage pCloud :
1. Cliquez sur **Tester la connexion**
2. Vérifiez que la connexion réussit
3. Vérifiez les informations du compte (email, quota)

### Test d'Upload

```bash
# Via l'interface utilisateur
1. Allez dans Factures
2. Créez une nouvelle facture
3. Uploadez un fichier PDF
4. Vérifiez que le fichier apparaît dans la liste
5. Téléchargez le fichier pour vérifier l'intégrité
```

### Test de Quota

```bash
1. Réduisez temporairement le quota d'une entreprise à 1 MB
2. Essayez d'uploader un fichier > 1 MB
3. Vérifiez que l'upload est refusé avec un message d'erreur
4. Restaurez le quota normal
```

---

## 🐛 Dépannage

### Problème : "pCloud storage is not enabled"

**Solution** :
1. Vérifiez que pCloud est activé dans le Portal Admin
2. Vérifiez que l'API Key est correcte
3. Testez la connexion

### Problème : "Storage quota exceeded"

**Solution** :
1. Supprimez des fichiers inutiles
2. Augmentez le quota dans `company_storage_usage`
3. Mettez à niveau le plan d'abonnement

### Problème : "Failed to upload file to pCloud"

**Solutions possibles** :
1. Vérifiez la connexion Internet
2. Vérifiez que l'API Key est valide
3. Vérifiez que le datacenter est correct
4. Vérifiez les logs de l'Edge Function
5. Vérifiez que pCloud n'est pas en maintenance

### Problème : "File type not allowed"

**Solution** :
1. Vérifiez les types autorisés dans Portal Admin
2. Ajoutez le type de fichier si nécessaire

---

## 📚 API pCloud

### Endpoints Utilisés

- `POST /uploadfile` - Upload de fichiers
- `GET /getfilelink` - Obtenir un lien de téléchargement
- `GET /getfilepublink` - Obtenir un lien public
- `POST /createfolderifnotexists` - Créer un dossier
- `GET /deletefile` - Supprimer un fichier
- `GET /userinfo` - Informations du compte

### Documentation Officielle

- [API Documentation](https://docs.pcloud.com/)
- [Upload Files](https://docs.pcloud.com/methods/file/uploadfile.html)
- [File Management](https://docs.pcloud.com/methods/file/)

---

## 🔄 Migration depuis Supabase Storage

Si vous utilisez actuellement Supabase Storage et souhaitez migrer vers pCloud :

### Étape 1 : Script de Migration

```typescript
// migration-script.ts
import { supabase } from './lib/supabase';
import { usePCloudUpload } from './hooks/usePCloudUpload';

async function migrateFiles() {
  // 1. Liste tous les fichiers de Supabase Storage
  const { data: files } = await supabase.storage
    .from('company-assets')
    .list();

  // 2. Pour chaque fichier
  for (const file of files) {
    // Télécharger depuis Supabase
    const { data } = await supabase.storage
      .from('company-assets')
      .download(file.name);

    // Uploader vers pCloud
    if (data) {
      await uploadFile(data, {
        moduleType: 'document',
        metadata: { migrated_from: 'supabase' }
      });
    }
  }
}
```

### Étape 2 : Vérification

Vérifiez que tous les fichiers ont été migrés correctement avant de supprimer les anciens.

---

## 💰 Coûts

### pCloud Pricing

- **Free** : 10 GB (limité)
- **Premium** : 500 GB - 47.88€/an
- **Premium Plus** : 2 TB - 95.88€/an
- **Business** : À partir de 9.99€/utilisateur/mois

### Recommandations

- **Startup (< 10 entreprises)** : Premium (500 GB)
- **PME (10-50 entreprises)** : Premium Plus (2 TB)
- **Entreprise (50+ entreprises)** : Business (évolutif)

---

## 🎯 Avantages de pCloud

✅ **Sécurité**
- Chiffrement AES-256
- Conformité RGPD (datacenter Europe)
- Certification TÜV

✅ **Performance**
- Upload/Download rapide
- CDN global
- 99.9% uptime

✅ **Coûts**
- Moins cher que AWS S3 à long terme
- Pas de frais de transfert sortant
- Paiement unique possible (Lifetime)

✅ **Simplicité**
- API simple et bien documentée
- Interface web intuitive
- Support technique réactif

---

## 📞 Support

### En cas de problème

1. **Vérifiez la documentation** : Ce fichier et docs.pcloud.com
2. **Consultez les logs** : Edge Functions et base de données
3. **Testez la connexion** : Portal Admin → Stockage pCloud
4. **Contactez le support pCloud** : support@pcloud.com

---

## 📝 Changelog

### Version 1.0.0 (26 Janvier 2026)

✅ Intégration initiale de pCloud
- Migration complète depuis Supabase Storage
- 4 Edge Functions créées
- 3 Tables de base de données
- 3 Composants React
- Système de quotas complet
- Documentation complète

---

## 🚀 Prochaines Étapes

### Améliorations Futures

1. **Partage de fichiers** entre entreprises
2. **Versioning** des fichiers
3. **Prévisualisation** des fichiers (images, PDF)
4. **Recherche** avancée de fichiers
5. **Compression** automatique des images
6. **Archivage** automatique des anciens fichiers
7. **Backup** automatique vers un second compte pCloud
8. **Analytics** détaillés sur l'utilisation du stockage

---

## ✅ Checklist de Déploiement

Avant de déployer en production :

- [ ] Créer un compte pCloud Business
- [ ] Obtenir l'API Key
- [ ] Configurer dans le Portal Admin
- [ ] Tester l'upload de fichiers
- [ ] Tester le téléchargement
- [ ] Tester la suppression
- [ ] Vérifier les quotas
- [ ] Tester avec plusieurs entreprises
- [ ] Configurer les alertes de quota
- [ ] Former les utilisateurs
- [ ] Documenter les procédures internes

---

**Date** : 26 Janvier 2026
**Statut** : ✅ **PRÊT POUR PRODUCTION**
**Version** : 1.0.0

🎉 **L'intégration pCloud est complète et prête à l'emploi !**
