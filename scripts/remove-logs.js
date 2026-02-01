import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const srcDir = path.join(__dirname, '..', 'src');

function removeConsoleLogsFromFile(filePath) {
  let content = fs.readFileSync(filePath, 'utf8');
  let modified = false;

  const patterns = [
    /console\.(log|error|warn|info|debug)\([^;]*\);?\n?/g,
    /console\.(log|error|warn|info|debug)\([^)]*\);?/g
  ];

  patterns.forEach(pattern => {
    const newContent = content.replace(pattern, '');
    if (newContent !== content) {
      content = newContent;
      modified = true;
    }
  });

  if (modified) {
    fs.writeFileSync(filePath, content, 'utf8');
    console.log(`✓ Logs supprimés: ${path.relative(process.cwd(), filePath)}`);
    return true;
  }

  return false;
}

function processDirectory(dir) {
  const files = fs.readdirSync(dir);
  let count = 0;

  files.forEach(file => {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);

    if (stat.isDirectory()) {
      count += processDirectory(filePath);
    } else if (file.endsWith('.ts') || file.endsWith('.tsx') || file.endsWith('.js') || file.endsWith('.jsx')) {
      if (removeConsoleLogsFromFile(filePath)) {
        count++;
      }
    }
  });

  return count;
}

console.log('🧹 Suppression de tous les console.log...\n');
const count = processDirectory(srcDir);
console.log(`\n✅ ${count} fichiers modifiés`);
