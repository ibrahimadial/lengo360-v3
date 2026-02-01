export interface ImportField {
  name: string;
  label: string;
  required: boolean;
  type: 'text' | 'number' | 'email' | 'phone' | 'date' | 'boolean';
  example?: string;
}

export interface ImportTemplate {
  name: string;
  fields: ImportField[];
}

export const importTemplates: Record<string, ImportTemplate> = {
  customers: {
    name: 'Clients',
    fields: [
      { name: 'name', label: 'Nom du client', required: true, type: 'text', example: 'SARL EXEMPLE' },
      { name: 'email', label: 'Email', required: false, type: 'email', example: 'contact@exemple.com' },
      { name: 'phone', label: 'Téléphone', required: false, type: 'phone', example: '+225 01 02 03 04 05' },
      { name: 'mobile', label: 'Mobile', required: false, type: 'phone', example: '+225 07 08 09 10 11' },
      { name: 'address', label: 'Adresse', required: false, type: 'text', example: 'Cocody Angré 8ème tranche' },
      { name: 'city', label: 'Ville', required: false, type: 'text', example: 'Abidjan' },
      { name: 'postal_code', label: 'Code postal', required: false, type: 'text', example: '00225' },
      { name: 'country', label: 'Pays', required: false, type: 'text', example: 'Côte d\'Ivoire' },
      { name: 'po_box', label: 'Boîte postale', required: false, type: 'text', example: 'BP 1234' },
      { name: 'ice', label: 'ICE', required: false, type: 'text', example: '000000000000000' },
      { name: 'tax_id', label: 'N° TVA', required: false, type: 'text', example: 'CI-2024-M-000001' },
      { name: 'payment_terms', label: 'Conditions de paiement', required: false, type: 'text', example: '30 jours' },
      { name: 'payment_method', label: 'Mode de paiement', required: false, type: 'text', example: 'virement' },
      { name: 'notes', label: 'Notes', required: false, type: 'text', example: 'Client privilégié' }
    ]
  },
  suppliers: {
    name: 'Fournisseurs',
    fields: [
      { name: 'name', label: 'Nom du fournisseur', required: true, type: 'text', example: 'FOURNISSEUR SA' },
      { name: 'email', label: 'Email', required: false, type: 'email', example: 'contact@fournisseur.com' },
      { name: 'phone', label: 'Téléphone', required: false, type: 'phone', example: '+225 01 02 03 04 05' },
      { name: 'address', label: 'Adresse', required: false, type: 'text', example: 'Zone industrielle' },
      { name: 'city', label: 'Ville', required: false, type: 'text', example: 'Abidjan' },
      { name: 'country', label: 'Pays', required: false, type: 'text', example: 'Côte d\'Ivoire' },
      { name: 'tax_id', label: 'N° TVA', required: false, type: 'text', example: 'CI-2024-M-000002' },
      { name: 'payment_terms', label: 'Conditions de paiement', required: false, type: 'text', example: '45 jours' },
      { name: 'notes', label: 'Notes', required: false, type: 'text', example: 'Fournisseur principal' }
    ]
  },
  products: {
    name: 'Produits',
    fields: [
      { name: 'name', label: 'Nom du produit', required: true, type: 'text', example: 'Ordinateur portable' },
      { name: 'reference', label: 'Référence', required: false, type: 'text', example: 'ORD-001' },
      { name: 'description', label: 'Description', required: false, type: 'text', example: 'Laptop 15 pouces' },
      { name: 'unit_price', label: 'Prix unitaire HT', required: true, type: 'number', example: '500000' },
      { name: 'cost_price', label: 'Prix de revient', required: false, type: 'number', example: '400000' },
      { name: 'vat_rate', label: 'Taux TVA (%)', required: false, type: 'number', example: '18' },
      { name: 'unit', label: 'Unité', required: false, type: 'text', example: 'Pièce' },
      { name: 'stock_quantity', label: 'Quantité en stock', required: false, type: 'number', example: '10' },
      { name: 'min_stock', label: 'Stock minimum', required: false, type: 'number', example: '5' },
      { name: 'barcode', label: 'Code-barres', required: false, type: 'text', example: '1234567890123' },
      { name: 'category', label: 'Catégorie', required: false, type: 'text', example: 'Informatique' }
    ]
  },
  services: {
    name: 'Services',
    fields: [
      { name: 'name', label: 'Nom du service', required: true, type: 'text', example: 'Consultation IT' },
      { name: 'reference', label: 'Référence', required: false, type: 'text', example: 'SRV-001' },
      { name: 'description', label: 'Description', required: false, type: 'text', example: 'Consultation technique' },
      { name: 'unit_price', label: 'Prix unitaire HT', required: true, type: 'number', example: '50000' },
      { name: 'vat_rate', label: 'Taux TVA (%)', required: false, type: 'number', example: '18' },
      { name: 'unit', label: 'Unité', required: false, type: 'text', example: 'Heure' },
      { name: 'category', label: 'Catégorie', required: false, type: 'text', example: 'Consulting' }
    ]
  },
  chart_of_accounts: {
    name: 'Plan comptable',
    fields: [
      { name: 'account_number', label: 'Numéro de compte', required: true, type: 'text', example: '411000' },
      { name: 'account_name', label: 'Nom du compte', required: true, type: 'text', example: 'Clients' },
      { name: 'account_type', label: 'Type', required: true, type: 'text', example: 'asset' },
      { name: 'parent_account', label: 'Compte parent', required: false, type: 'text', example: '410000' },
      { name: 'description', label: 'Description', required: false, type: 'text', example: 'Comptes clients' }
    ]
  }
};

export function generateCSVTemplate(dataType: string): string {
  const template = importTemplates[dataType];
  if (!template) return '';

  const headers = template.fields.map(f => f.label).join(',');
  const examples = template.fields.map(f => f.example || '').join(',');

  return `${headers}\n${examples}`;
}

export function downloadCSVTemplate(dataType: string) {
  const template = importTemplates[dataType];
  if (!template) return;

  const csv = generateCSVTemplate(dataType);
  const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);

  link.setAttribute('href', url);
  link.setAttribute('download', `template_${dataType}_lengo360.csv`);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function parseCSV(content: string): string[][] {
  const lines = content.split(/\r?\n/);
  const result: string[][] = [];

  for (const line of lines) {
    if (!line.trim()) continue;

    const row: string[] = [];
    let currentCell = '';
    let insideQuotes = false;

    for (let i = 0; i < line.length; i++) {
      const char = line[i];

      if (char === '"') {
        if (insideQuotes && line[i + 1] === '"') {
          currentCell += '"';
          i++;
        } else {
          insideQuotes = !insideQuotes;
        }
      } else if (char === ',' && !insideQuotes) {
        row.push(currentCell.trim());
        currentCell = '';
      } else {
        currentCell += char;
      }
    }

    row.push(currentCell.trim());
    result.push(row);
  }

  return result;
}

export interface MappingRule {
  sourceColumn: string;
  targetField: string;
  transform?: (value: string) => any;
}

export function validateRow(
  row: Record<string, string>,
  template: ImportTemplate
): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  for (const field of template.fields) {
    if (field.required && !row[field.name]) {
      errors.push(`Le champ "${field.label}" est obligatoire`);
    }

    if (row[field.name]) {
      const value = row[field.name];

      switch (field.type) {
        case 'email':
          if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
            errors.push(`"${value}" n'est pas un email valide pour ${field.label}`);
          }
          break;
        case 'number':
          if (isNaN(Number(value))) {
            errors.push(`"${value}" n'est pas un nombre valide pour ${field.label}`);
          }
          break;
      }
    }
  }

  return { valid: errors.length === 0, errors };
}
