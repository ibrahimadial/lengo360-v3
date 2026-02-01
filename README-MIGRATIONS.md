# 🚀 Guide d'Application des Migrations

## Problème Identifié

Votre base de données **https://wcvfakmusvdumgerdtcl.supabase.co** est manquante de plusieurs éléments critiques :

### 📊 Statistiques
- **403 migrations** à appliquer
- **20+ fonctions RPC** manquantes
- **65+ tables** manquantes

### ❌ Fonctions Manquantes Critiques
- `delete_company_cascade` - Suppression d'entreprises
- `admin_delete_user` - Suppression d'utilisateurs
- `check_duplicate_session` - Détection de sessions multiples
- `upsert_user_session` - Gestion des sessions
- `complete_email_registration` - Finalisation inscription
- `fail_email_registration` - Gestion échecs inscription
- Et 15+ autres...

### ❌ Tables Manquantes Critiques
- `deleted_companies` - Archive entreprises supprimées
- `account_manager_profile` - Profils gestionnaires
- `admin_chat_*` - Système de chat admin
- `antivirus_settings` - Configuration antivirus
- `invoice_payment_links` - Liens de paiement
- `virtual_business_cards` - Cartes de visite digitales
- `yiri_ai_*` - Assistant IA
- Et 60+ autres...

---

## ✅ Solutions Disponibles

### **Option 1: Script Automatique (Recommandé)**

Applique toutes les migrations automatiquement par lots de 10.

```bash
# 1. Ajouter votre Service Role Key dans .env
echo "SUPABASE_SERVICE_ROLE_KEY=votre_service_role_key" >> .env

# 2. Exécuter le script
node apply-migrations-batch.js
```

**Avantages:**
- ✅ Automatique
- ✅ Gestion des erreurs
- ✅ Progress bar
- ✅ Ignore les duplicatas
- ✅ Rapport détaillé

**Durée estimée:** 5-10 minutes

---

### **Option 2: Fichier SQL Consolidé**

Un seul fichier SQL avec toutes les migrations.

```bash
# Le fichier consolidated-migrations.sql existe déjà (1.5 MB)

# Étapes:
1. Ouvrez: https://wcvfakmusvdumgerdtcl.supabase.co/project/_/sql
2. Copiez le contenu de: consolidated-migrations.sql
3. Collez dans l'éditeur SQL
4. Exécutez
```

**Avantages:**
- ✅ Simple
- ✅ Un seul clic
- ✅ Visuel dans Supabase

**Inconvénients:**
- ⚠️ Peut timeout sur les grosses bases
- ⚠️ Moins de contrôle

**Durée estimée:** 2-5 minutes

---

### **Option 3: Migration par Migration (Manuel)**

Pour un contrôle total.

```bash
# Créer un script qui applique migration par migration
node apply-migrations-one-by-one.js
```

---

## 🔑 Obtenir votre Service Role Key

1. Allez sur: https://wcvfakmusvdumgerdtcl.supabase.co/project/_/settings/api
2. Copiez la **Service Role Key** (secret)
3. Ajoutez dans `.env`:

```env
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

⚠️ **ATTENTION:** Cette clé donne accès complet. Ne la partagez JAMAIS!

---

## 📋 Vérification Post-Migration

Après l'application, vérifiez:

```sql
-- 1. Compter les tables
SELECT COUNT(*) FROM information_schema.tables
WHERE table_schema = 'public';
-- Devrait retourner: ~150+

-- 2. Compter les fonctions
SELECT COUNT(*) FROM information_schema.routines
WHERE routine_schema = 'public';
-- Devrait retourner: ~45+

-- 3. Vérifier les fonctions critiques
SELECT routine_name FROM information_schema.routines
WHERE routine_schema = 'public'
AND routine_name IN (
  'create_company_for_user',
  'check_duplicate_session',
  'delete_company_cascade'
);
-- Devrait retourner: 3 lignes

-- 4. Vérifier les tables critiques
SELECT table_name FROM information_schema.tables
WHERE table_schema = 'public'
AND table_name IN (
  'email_verifications',
  'deleted_companies',
  'virtual_business_cards',
  'yiri_ai_conversations'
);
-- Devrait retourner: 4 lignes
```

---

## 🆘 En Cas de Problème

### Erreur: "already exists"
✅ **Normal** - L'objet existe déjà, ignorez

### Erreur: "permission denied"
❌ Vérifiez que vous utilisez la **Service Role Key** (pas l'anon key)

### Erreur: "timeout"
❌ Utilisez le script par lots (Option 1) au lieu du fichier consolidé

### Erreur: "syntax error"
❌ Une migration est corrompue. Contactez-moi pour la corriger.

---

## 📞 Support

Si vous rencontrez des problèmes:

1. Vérifiez les logs du script
2. Notez le nom de la migration qui échoue
3. Envoyez-moi l'erreur exacte

---

## ⚡ Quick Start (TL;DR)

```bash
# 1. Service Role Key
echo "SUPABASE_SERVICE_ROLE_KEY=your_key_here" >> .env

# 2. Exécuter
node apply-migrations-batch.js

# 3. Patienter 5-10 minutes

# 4. Profit! 🎉
```

---

**Créé le:** ${new Date().toISOString()}
**Base de données:** https://wcvfakmusvdumgerdtcl.supabase.co
**Migrations totales:** 403
