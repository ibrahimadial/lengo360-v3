export interface AccountingSystemInfo {
  name: string;
  shortName: string;
  description: string;
  classes: string;
}

export interface TaxLabels {
  vat: string;
  vatLong: string;
  defaultVatRate: number;
  corporateTax: string;
  professionalTax: string;
  incomeTax: string;
}

export function getAccountingSystem(country: string): AccountingSystemInfo {
  if (country === 'Maroc') {
    return {
      name: 'Plan Comptable Général Marocain',
      shortName: 'PCGM',
      description: 'Système comptable conforme au référentiel marocain',
      classes: '8 classes de comptes'
    };
  }

  return {
    name: 'SYSCOHADA',
    shortName: 'SYSCOHADA',
    description: 'Système comptable conforme au référentiel OHADA',
    classes: '9 classes de comptes'
  };
}

export function getTaxLabels(country: string): TaxLabels {
  if (country === 'Maroc') {
    return {
      vat: 'TVA',
      vatLong: 'Taxe sur la Valeur Ajoutée',
      defaultVatRate: 20,
      corporateTax: 'IS - Impôt sur les Sociétés',
      professionalTax: 'Taxe Professionnelle',
      incomeTax: 'IR - Impôt sur le Revenu'
    };
  }

  // SYSCOHADA (Guinée, Sénégal, Côte d'Ivoire, etc.)
  return {
    vat: 'TVA',
    vatLong: 'Taxe sur la Valeur Ajoutée',
    defaultVatRate: 18,
    corporateTax: 'IS - Impôt sur les Sociétés',
    professionalTax: 'Taxe Professionnelle',
    incomeTax: 'IRPP - Impôt sur le Revenu des Personnes Physiques'
  };
}
