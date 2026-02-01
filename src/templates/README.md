# Templates d'Emails Lengo360

Ce dossier contient les templates HTML pour les emails transactionnels de la plateforme Lengo360.

## 📧 Email de Bienvenue

Template professionnel pour l'envoi des identifiants de connexion aux nouveaux utilisateurs.

### Couleur principale
- **Bleu primaire**: `#2362AF`

### Aperçu
Pour voir un aperçu de l'email, ouvrez le fichier `preview-welcome-email.html` dans votre navigateur.

### Utilisation

```typescript
import { sendWelcomeEmail } from './templates/emailTemplates';

// Envoyer un email de bienvenue
await sendWelcomeEmail('company-id-here', {
  firstName: 'Jean',
  lastName: 'Dupont',
  email: 'jean.dupont@exemple.com',
  temporaryPassword: 'TempPass2024!',
  loginUrl: 'https://app.lengo360.com/login',
  companyName: 'Ma Super Entreprise' // Optionnel
});
```

### Exemple d'intégration dans le code

```typescript
// Dans EmployeeManager.tsx ou UserManager.tsx
import { sendWelcomeEmail } from '../../templates/emailTemplates';

// Après la création d'un compte utilisateur
const handleCreateAccount = async () => {
  // ... création du compte ...

  try {
    await sendWelcomeEmail(user.company_id, {
      firstName: employee.first_name,
      lastName: employee.last_name,
      email: employee.email,
      temporaryPassword: generatedPassword,
      loginUrl: `${window.location.origin}/login`,
      companyName: companyName
    });

    toast.success('Compte créé et email envoyé avec succès !');
  } catch (error) {
    toast.error('Compte créé mais erreur lors de l\'envoi de l\'email');
  }
};
```

## 🎨 Caractéristiques du Design

### Design moderne et professionnel
- Header avec dégradé bleu (`#2362AF` → `#1a4d8f`)
- Typography: Police Inter pour une lecture optimale
- Layout responsive adapté mobile et desktop
- Icônes et emojis pour une meilleure lisibilité

### Sections incluses
1. **Header** - Logo et titre de bienvenue
2. **Credentials Box** - Identifiants de connexion mis en évidence
3. **Warning Box** - Alerte de sécurité pour changer le mot de passe
4. **CTA Button** - Bouton d'action principal avec effet hover
5. **Steps Section** - Guide en 4 étapes pour démarrer
6. **Features Grid** - Présentation des fonctionnalités (8 features)
7. **Support Section** - Contact support
8. **Footer** - Informations légales et liens

### Responsive Design
- Desktop: Layout complet avec 2 colonnes pour les features
- Mobile: Layout adapté avec 1 colonne, padding réduit
- Breakpoint: 600px

## 📝 Personnalisation

Pour créer un nouveau template d'email, suivez cette structure:

```typescript
export const getMonNouveauTemplate = (params: {
  // vos paramètres
}) => {
  return `
    <!DOCTYPE html>
    <html lang="fr">
    <head>
      <!-- styles inline pour compatibilité email -->
    </head>
    <body>
      <!-- contenu de l'email -->
    </body>
    </html>
  `.trim();
};
```

### Points clés pour les emails HTML

1. **Styles inline**: Les clients email ne supportent pas tous les CSS externes
2. **Tables pour layout**: Certains clients email nécessitent des tables pour le layout
3. **Images**: Utilisez des URLs absolues pour les images
4. **Polices web**: Utilisez des fallbacks système
5. **Largeur max**: 600px pour compatibilité
6. **Test**: Testez sur Gmail, Outlook, Apple Mail, etc.

## 🚀 Prochains Templates

Templates à créer:
- [ ] Email de réinitialisation de mot de passe
- [ ] Email de confirmation d'inscription
- [ ] Email de notification de facture
- [ ] Email de rappel de paiement
- [ ] Email de newsletter
- [ ] Email de notification système

## 📚 Ressources

- [Litmus Email Testing](https://litmus.com/)
- [Can I Email](https://www.caniemail.com/)
- [Email on Acid](https://www.emailonacid.com/)
