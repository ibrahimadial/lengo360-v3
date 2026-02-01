/**
 * Formate un nombre en utilisant des abréviations pour les grands nombres
 * @param num - Le nombre à formater
 * @param decimals - Nombre de décimales à afficher (par défaut 1)
 * @returns Le nombre formaté avec l'abréviation appropriée
 *
 * Exemples:
 * - 999 → "999"
 * - 1000 → "1 000"
 * - 1500 → "1 500"
 * - 1000000 → "1M"
 * - 2500000 → "2,5M"
 * - 1000000000 → "1Mrd" (milliard)
 */
export function formatLargeNumber(num: number, decimals: number = 1): string {
  if (num < 1000000) {
    // Moins d'un million : affichage normal avec espaces comme séparateur
    return num.toLocaleString('fr-FR');
  }

  if (num < 1000000000) {
    // Millions (M)
    const millions = num / 1000000;
    return millions % 1 === 0
      ? `${millions}M`
      : `${millions.toFixed(decimals).replace('.', ',')}M`;
  }

  // Milliards (Mrd)
  const billions = num / 1000000000;
  return billions % 1 === 0
    ? `${billions}Mrd`
    : `${billions.toFixed(decimals).replace('.', ',')}Mrd`;
}

/**
 * Formate un montant en devise avec abréviations pour les grands nombres
 * @param amount - Le montant à formater
 * @param currency - Le symbole de la devise
 * @param decimals - Nombre de décimales à afficher (par défaut 1)
 * @returns Le montant formaté avec la devise
 */
export function formatLargeCurrency(amount: number, currency: string, decimals: number = 1): string {
  return `${formatLargeNumber(amount, decimals)} ${currency}`;
}
