import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const srcDir = path.join(__dirname, '..', 'src');

// Liste des icônes couramment utilisées de lucide-react
const commonLucideIcons = [
  'Eye', 'EyeOff', 'Edit', 'Edit2', 'Edit3', 'Trash', 'Trash2',
  'Plus', 'Minus', 'X', 'Check', 'ChevronLeft', 'ChevronRight',
  'ChevronUp', 'ChevronDown', 'ArrowLeft', 'ArrowRight', 'ArrowUp',
  'ArrowDown', 'Search', 'Filter', 'Settings', 'User', 'Users',
  'Home', 'Menu', 'MoreVertical', 'MoreHorizontal', 'Download',
  'Upload', 'Save', 'Copy', 'Clipboard', 'Mail', 'Phone', 'MapPin',
  'Calendar', 'Clock', 'Bell', 'AlertCircle', 'AlertTriangle',
  'Info', 'HelpCircle', 'Star', 'Heart', 'Share', 'Lock', 'Unlock',
  'LogIn', 'LogOut', 'Package', 'ShoppingCart', 'CreditCard',
  'DollarSign', 'TrendingUp', 'TrendingDown', 'BarChart', 'PieChart',
  'FileText', 'File', 'Folder', 'Image', 'Paperclip', 'Link',
  'ExternalLink', 'Zap', 'Wifi', 'WifiOff', 'Power', 'RefreshCw',
  'Loader', 'Loader2', 'Send', 'MessageCircle', 'MessageSquare',
  'Video', 'Camera', 'Mic', 'MicOff', 'Volume', 'Volume2', 'VolumeX',
  'Play', 'Pause', 'Skip', 'Maximize', 'Minimize', 'Grid', 'List',
  'Layout', 'Sidebar', 'Columns', 'Rows', 'Square', 'Circle',
  'Triangle', 'Hash', 'AtSign', 'Percent', 'Award', 'Gift', 'Tag',
  'Bookmark', 'Flag', 'MapPinned', 'Navigation', 'Compass', 'Map',
  'Globe', 'Wifi', 'Bluetooth', 'Battery', 'BatteryCharging',
  'Sun', 'Moon', 'Cloud', 'CloudRain', 'CloudSnow', 'Wind',
  'Thermometer', 'Umbrella', 'Droplet', 'Coffee', 'Utensils',
  'ShoppingBag', 'Shirt', 'Watch', 'Glasses', 'Briefcase', 'Backpack'
];

const issues = [];

function checkFileForMissingImports(filePath) {
  const content = fs.readFileSync(filePath, 'utf8');
  const fileName = path.relative(process.cwd(), filePath);

  // Extraire les imports de lucide-react
  const importMatch = content.match(/import\s+\{([^}]+)\}\s+from\s+['"]lucide-react['"]/);
  const importedIcons = importMatch
    ? importMatch[1].split(',').map(i => i.trim())
    : [];

  // Chercher les utilisations d'icônes dans le code
  const usedIcons = new Set();

  // Chercher les patterns comme <IconName, <IconName>, {IconName}
  commonLucideIcons.forEach(icon => {
    const patterns = [
      new RegExp(`<${icon}[\\s/>]`, 'g'),
      new RegExp(`\\{${icon}\\}`, 'g'),
      new RegExp(`icon={${icon}}`, 'g'),
    ];

    patterns.forEach(pattern => {
      if (pattern.test(content)) {
        usedIcons.add(icon);
      }
    });
  });

  // Vérifier les icônes manquantes
  const missingIcons = Array.from(usedIcons).filter(icon =>
    !importedIcons.includes(icon)
  );

  if (missingIcons.length > 0) {
    issues.push({
      file: fileName,
      missing: missingIcons,
      imported: importedIcons
    });
  }
}

function scanDirectory(dir) {
  const files = fs.readdirSync(dir);

  files.forEach(file => {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);

    if (stat.isDirectory()) {
      scanDirectory(filePath);
    } else if (file.endsWith('.tsx') || file.endsWith('.jsx')) {
      try {
        checkFileForMissingImports(filePath);
      } catch (error) {
        // Ignorer les erreurs de lecture de fichier
      }
    }
  });
}

console.log('🔍 Recherche des imports manquants de lucide-react...\n');
scanDirectory(srcDir);

if (issues.length === 0) {
  console.log('✅ Aucun import manquant détecté !');
} else {
  console.log(`⚠️  ${issues.length} fichier(s) avec des imports potentiellement manquants :\n`);

  issues.forEach(issue => {
    console.log(`📄 ${issue.file}`);
    console.log(`   Icônes utilisées mais pas importées : ${issue.missing.join(', ')}`);
    console.log(`   Icônes actuellement importées : ${issue.imported.join(', ') || 'aucune'}`);
    console.log('');
  });

  console.log('💡 Conseil : Ajoutez les icônes manquantes aux imports de lucide-react');
  console.log('   Exemple : import { Eye, Edit2, Trash2 } from \'lucide-react\';');
}
