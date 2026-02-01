/**
 * Configuration des labels et champs selon le pays
 * Rend tous les champs dynamiques et adaptables au pays de l'entreprise
 */

export interface CountryLabels {
  registrationNumber: string;
  registrationNumberShort: string;
  taxId: string;
  taxIdShort: string;
  vatNumber: string;
  vatNumberShort: string;
  showVatNumber: boolean;
  showIceNumber: boolean;
  iceNumber?: string;
  iceNumberShort?: string;
  capitalLabel: string;
  postalCodeLabel: string;
  companyTypes: string[];
}

/**
 * Retourne les labels et configurations selon le pays
 */
export function getCountryLabels(country: string): CountryLabels {
  const normalizedCountry = country.trim().toLowerCase();

  // Configuration pour le Maroc
  if (normalizedCountry === 'morocco' || normalizedCountry === 'maroc') {
    return {
      registrationNumber: 'Registre de Commerce (R.C.)',
      registrationNumberShort: 'R.C.',
      taxId: 'Identifiant Fiscal (I.F.)',
      taxIdShort: 'I.F.',
      vatNumber: 'Numéro de TVA',
      vatNumberShort: 'TVA',
      showVatNumber: true,
      showIceNumber: true,
      iceNumber: 'Identifiant Commun de l\'Entreprise (I.C.E)',
      iceNumberShort: 'I.C.E',
      capitalLabel: 'Capital Social',
      postalCodeLabel: 'Code Postal',
      companyTypes: [
        'SARL', 'SARL AU', 'SA', 'SAS', 'SNC', 'SCS', 'SCA',
        'Auto-entrepreneur', 'Entreprise individuelle', 'Société coopérative',
        'Association', 'Autre'
      ]
    };
  }

  // Configuration pour la Guinée
  if (normalizedCountry === 'guinea' || normalizedCountry === 'guinée') {
    return {
      registrationNumber: 'Registre de Commerce et du Crédit Mobilier (RCCM)',
      registrationNumberShort: 'RCCM',
      taxId: 'Numéro d\'Identification Fiscale (NIF)',
      taxIdShort: 'NIF',
      vatNumber: 'Numéro de TVA',
      vatNumberShort: 'TVA',
      showVatNumber: true,
      showIceNumber: false,
      capitalLabel: 'Capital Social',
      postalCodeLabel: 'Boîte Postale',
      companyTypes: [
        'SARL', 'SA', 'SAS', 'SNC', 'Entreprise individuelle',
        'Auto-entrepreneur', 'GIE', 'Association', 'Autre'
      ]
    };
  }

  // Configuration pour le Sénégal et autres pays francophones UEMOA
  if (
    normalizedCountry === 'senegal' || normalizedCountry === 'sénégal' ||
    normalizedCountry === 'ivory coast' || normalizedCountry === 'côte d\'ivoire' ||
    normalizedCountry === 'mali' || normalizedCountry === 'burkina faso' ||
    normalizedCountry === 'benin' || normalizedCountry === 'bénin' ||
    normalizedCountry === 'togo' || normalizedCountry === 'niger'
  ) {
    return {
      registrationNumber: 'Registre de Commerce et du Crédit Mobilier (RCCM)',
      registrationNumberShort: 'RCCM',
      taxId: 'Numéro d\'Identification Nationale des Entreprises et Associations (NINEA)',
      taxIdShort: 'NINEA',
      vatNumber: 'Numéro de TVA',
      vatNumberShort: 'TVA',
      showVatNumber: true,
      showIceNumber: false,
      capitalLabel: 'Capital Social',
      postalCodeLabel: 'Boîte Postale',
      companyTypes: [
        'SARL', 'SA', 'SAS', 'SUARL', 'SNC', 'SCS',
        'Entreprise individuelle', 'GIE', 'Association', 'Autre'
      ]
    };
  }

  // Configuration par défaut (générique)
  return {
    registrationNumber: 'Numéro d\'Enregistrement',
    registrationNumberShort: 'N° Enregistrement',
    taxId: 'Numéro d\'Identification Fiscale',
    taxIdShort: 'NIF',
    vatNumber: 'Numéro de TVA',
    vatNumberShort: 'TVA',
    showVatNumber: true,
    showIceNumber: false,
    capitalLabel: 'Capital Social',
    postalCodeLabel: 'Code Postal',
    companyTypes: [
      'SARL', 'SA', 'SAS', 'Entreprise individuelle',
      'Association', 'Autre'
    ]
  };
}

/**
 * Retourne le label court pour un champ donné
 */
export function getFieldLabel(country: string, field: 'registration' | 'tax' | 'vat' | 'ice', short: boolean = false): string {
  const labels = getCountryLabels(country);

  switch (field) {
    case 'registration':
      return short ? labels.registrationNumberShort : labels.registrationNumber;
    case 'tax':
      return short ? labels.taxIdShort : labels.taxId;
    case 'vat':
      return short ? labels.vatNumberShort : labels.vatNumber;
    case 'ice':
      return short ? (labels.iceNumberShort || 'I.C.E') : (labels.iceNumber || 'ICE');
    default:
      return '';
  }
}

/**
 * Vérifie si un champ doit être affiché selon le pays
 */
export function shouldShowField(country: string, field: 'vat' | 'ice'): boolean {
  const labels = getCountryLabels(country);

  switch (field) {
    case 'vat':
      return labels.showVatNumber;
    case 'ice':
      return labels.showIceNumber;
    default:
      return false;
  }
}
