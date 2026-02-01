# Lengo 360 - Plateforme de Gestion d'Entreprise

Lengo 360 est une plateforme complète de gestion d'entreprise SaaS qui simplifie la comptabilité, la facturation, les projets, les RH et bien plus encore.

## 🚀 Démarrage Rapide

### Prérequis

- Node.js 18+ installé
- npm ou yarn
- Un compte Supabase

### Installation

1. **Cloner le projet**

```bash
git clone <url-du-repo>
cd lengo360
```

2. **Installer les dépendances**

```bash
npm install
```

3. **Configurer les variables d'environnement**

```bash
# Copier le fichier d'exemple
cp .env.example .env

# Éditer le fichier .env et remplir vos valeurs
nano .env
```

Variables requises dans `.env` :

```env
VITE_SUPABASE_URL=https://votre-projet.supabase.co
VITE_SUPABASE_ANON_KEY=votre_clé_anon_supabase
VITE_PUBLIC_URL=http://localhost:5173
```

4. **Lancer en développement**

```bash
npm run dev
```

L'application sera accessible sur `http://localhost:5173`

## 📦 Build pour Production

### Vérifier la configuration

```bash
npm run check-env
```

### Construire le projet

```bash
npm run build
```

Le dossier `dist/` contiendra tous les fichiers optimisés pour la production.

### Prévisualiser le build

```bash
npm run preview
```

## 🌐 Déploiement

Consultez le guide complet de déploiement : [DEPLOY-PRODUCTION-GUIDE.md](./DEPLOY-PRODUCTION-GUIDE.md)

### Résumé des étapes

1. Configurer les variables d'environnement sur le serveur
2. Construire le projet : `npm run build`
3. Transférer le contenu du dossier `dist/` vers votre serveur
4. Configurer votre serveur web (Apache/Nginx)
5. Activer HTTPS avec Let's Encrypt

## 🛠️ Scripts Disponibles

- `npm run dev` - Lance le serveur de développement
- `npm run build` - Construit le projet pour la production (avec vérification des variables)
- `npm run build:force` - Construit sans vérifier les variables
- `npm run check-env` - Vérifie la configuration des variables d'environnement
- `npm run preview` - Prévisualise le build de production
- `npm run lint` - Vérifie le code avec ESLint
- `npm run typecheck` - Vérifie les types TypeScript

## 📁 Structure du Projet

```
lengo360/
├── src/
│   ├── components/     # Composants React réutilisables
│   ├── contexts/       # Contexts React (Auth, Notifications)
│   ├── hooks/          # Hooks personnalisés
│   ├── lib/            # Configuration (Supabase)
│   ├── pages/          # Pages de l'application
│   ├── utils/          # Fonctions utilitaires
│   ├── App.tsx         # Composant principal
│   └── main.tsx        # Point d'entrée
├── supabase/
│   ├── functions/      # Edge Functions Supabase
│   └── migrations/     # Migrations SQL
├── public/             # Assets statiques
├── scripts/            # Scripts de build et vérification
├── .env                # Variables d'environnement (non versionné)
├── .env.example        # Template des variables d'environnement
└── package.json        # Dépendances et scripts
```

## 🔒 Sécurité

- ✅ RLS (Row Level Security) activé sur toutes les tables
- ✅ Variables d'environnement sécurisées
- ✅ HTTPS obligatoire en production
- ✅ Headers de sécurité configurés
- ✅ Protection CSRF avec Cloudflare Turnstile
- ✅ Scan antivirus ClamAV pour tous les fichiers uploadés
- ✅ Quarantaine automatique des fichiers infectés

## 🌍 Fonctionnalités Principales

### Comptabilité
- Plan comptable SYSCOHADA et PCG Marocain
- Journaux comptables
- Balance et grand livre
- TVA et taxes

### Facturation
- Devis, commandes et factures
- Paiements multi-devises
- Génération de PDF
- Liens de paiement en ligne

### CRM
- Gestion des contacts et prospects
- Pipeline de ventes
- Historique des interactions
- Intégrations (Email, WhatsApp)

### Ressources Humaines
- Gestion des employés
- Congés et absences
- Notes de frais
- Paie

### Gestion de Projets
- Projets et tâches
- Suivi du temps
- Calendrier
- Collaboration en équipe

### Réseau d'Affaires
- Annuaire d'entreprises
- Messagerie inter-entreprises
- Opportunités d'affaires
- Événements VIP

## 🆘 Support

Pour toute question ou problème :

- 📧 Email : contact@lengo360.com
- 📖 Documentation : Consultez les guides dans le dossier racine
- 🐛 Bug report : Créez une issue sur le dépôt Git

## 📝 Licence

Propriétaire - Tous droits réservés © 2025 Lengo 360

---

**Note Importante :** Ce projet est totalement indépendant et ne contient aucune référence ou dépendance avec Bolt.new. Il fonctionne de manière autonome en production.
