#!/usr/bin/env node

/**
 * Script de vérification des variables d'environnement
 * Vérifie que toutes les variables nécessaires sont configurées avant le build
 */

import { existsSync, readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const projectRoot = join(__dirname, '..');

console.log('🔍 Vérification des variables d\'environnement...\n');

// Vérifier si le fichier .env existe
const envPath = join(projectRoot, '.env');
if (!existsSync(envPath)) {
  console.error('❌ Erreur: Le fichier .env est introuvable !');
  console.log('\n📝 Pour créer le fichier .env :');
  console.log('   1. Copiez le fichier .env.example');
  console.log('   2. Renommez-le en .env');
  console.log('   3. Remplissez les valeurs avec vos vraies clés\n');
  process.exit(1);
}

// Lire le contenu du fichier .env
const envContent = readFileSync(envPath, 'utf-8');
const envLines = envContent.split('\n');

// Variables requises
const requiredVars = {
  VITE_SUPABASE_URL: {
    name: 'VITE_SUPABASE_URL',
    description: 'URL de votre projet Supabase',
    example: 'https://votre-projet.supabase.co'
  },
  VITE_SUPABASE_ANON_KEY: {
    name: 'VITE_SUPABASE_ANON_KEY',
    description: 'Clé anonyme de votre projet Supabase',
    example: 'eyJhbGc...'
  },
  VITE_PUBLIC_URL: {
    name: 'VITE_PUBLIC_URL',
    description: 'URL publique de votre application',
    example: 'https://votre-domaine.com'
  }
};

let hasErrors = false;
const foundVars = {};

// Parser les variables du fichier .env
envLines.forEach(line => {
  const trimmedLine = line.trim();
  if (trimmedLine && !trimmedLine.startsWith('#')) {
    const [key, ...valueParts] = trimmedLine.split('=');
    const value = valueParts.join('=').trim();
    if (key && value) {
      foundVars[key] = value;
    }
  }
});

// Vérifier chaque variable requise
Object.keys(requiredVars).forEach(varName => {
  const varInfo = requiredVars[varName];
  const value = foundVars[varName];

  if (!value) {
    console.error(`❌ ${varInfo.name} est manquante`);
    console.log(`   📝 ${varInfo.description}`);
    console.log(`   Exemple: ${varInfo.example}\n`);
    hasErrors = true;
  } else if (value.includes('votre-') || value.includes('your-')) {
    console.warn(`⚠️  ${varInfo.name} contient une valeur d'exemple`);
    console.log(`   📝 Remplacez "${value}" par votre vraie valeur\n`);
    hasErrors = true;
  } else {
    console.log(`✅ ${varInfo.name} est configurée`);
  }
});

console.log('');

if (hasErrors) {
  console.error('❌ Des erreurs ont été détectées dans la configuration !');
  console.log('\n📖 Consultez le fichier DEPLOY-PRODUCTION-GUIDE.md pour plus d\'informations\n');
  process.exit(1);
} else {
  console.log('✅ Toutes les variables d\'environnement sont correctement configurées !');
  console.log('🚀 Vous pouvez procéder au build de production\n');
  process.exit(0);
}
