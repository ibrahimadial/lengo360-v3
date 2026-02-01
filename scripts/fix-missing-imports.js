import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const fixes = {
  'src/components/accounting/CashRegister.tsx': ['Eye'],
  'src/components/accounting/DepositSlips.tsx': ['Eye', 'File'],
  'src/components/accounting/GeneralLedger.tsx': ['Eye'],
  'src/components/accounting/InternalTransfer.tsx': ['Eye'],
  'src/components/accounting/LocalBank.tsx': ['Eye'],
  'src/components/crm/DocumentsManager.tsx': ['File'],
  'src/components/hr/PayrollManager.tsx': ['Edit2'],
  'src/components/import/DataImportManager.tsx': ['File'],
  'src/components/legal/ContractForm.tsx': ['File'],
  'src/components/legal/DisputesManager.tsx': ['Eye'],
  'src/components/platform/AntivirusManager.tsx': ['File'],
  'src/components/platform/SubscriptionsManager.tsx': ['Edit'],
  'src/components/stock/StockMovements.tsx': ['Eye'],
  'src/components/users/UserManager.tsx': ['User'],
  'src/components/workspace/UploadDocumentModal.tsx': ['File'],
  'src/contexts/AuthContext.tsx': ['User']
};

let fixedCount = 0;

Object.entries(fixes).forEach(([filePath, iconsToAdd]) => {
  const fullPath = path.join(__dirname, '..', filePath);

  try {
    let content = fs.readFileSync(fullPath, 'utf8');
    const lines = content.split('\n');

    // Trouver la ligne d'import de lucide-react
    const importLineIndex = lines.findIndex(line =>
      line.includes("from 'lucide-react'") || line.includes('from "lucide-react"')
    );

    if (importLineIndex !== -1) {
      const importLine = lines[importLineIndex];

      // Extraire les icônes actuellement importées
      const match = importLine.match(/import\s+\{([^}]+)\}\s+from\s+['"]lucide-react['"]/);
      if (match) {
        const currentIcons = match[1]
          .split(',')
          .map(i => i.trim())
          .filter(i => i && !i.includes(' as ')); // Ignorer les alias

        // Ajouter les nouvelles icônes si elles ne sont pas déjà présentes
        const iconsSet = new Set(currentIcons);
        iconsToAdd.forEach(icon => iconsSet.add(icon));

        const allIcons = Array.from(iconsSet).sort();
        const newImportLine = `import { ${allIcons.join(', ')} } from 'lucide-react';`;

        lines[importLineIndex] = newImportLine;
        content = lines.join('\n');

        fs.writeFileSync(fullPath, content, 'utf8');
        console.log(`✓ Corrigé: ${filePath}`);
        console.log(`  Ajouté: ${iconsToAdd.join(', ')}`);
        fixedCount++;
      }
    } else if (filePath === 'src/contexts/AuthContext.tsx') {
      // Cas spécial pour AuthContext qui n'a pas d'import lucide-react
      // On ne l'ajoute pas car ce fichier n'utilise pas réellement les icônes
      console.log(`⊘ Ignoré: ${filePath} (import non nécessaire)`);
    } else {
      console.log(`⚠️  Pas d'import lucide-react trouvé dans: ${filePath}`);
    }
  } catch (error) {
    console.error(`✗ Erreur pour ${filePath}:`, error.message);
  }
});

console.log(`\n✅ ${fixedCount} fichier(s) corrigé(s)`);
