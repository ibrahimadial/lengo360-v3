export function formatCurrency(amount: number | string | null | undefined, currency: string = 'GNF'): string {
  // Gérer les valeurs null ou undefined
  if (amount === null || amount === undefined) {
    return `0 ${currency}`;
  }

  const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount;

  if (isNaN(numAmount)) {
    return `0 ${currency}`;
  }

  const formattedNumber = numAmount
    .toFixed(0)
    .replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

  return `${formattedNumber} ${currency}`;
}

export function formatCurrencyWithDecimals(amount: number | string | null | undefined, currency: string = 'GNF', decimals: number = 2): string {
  // Gérer les valeurs null ou undefined
  if (amount === null || amount === undefined) {
    return `0${decimals > 0 ? '.' + '0'.repeat(decimals) : ''} ${currency}`;
  }

  const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount;

  if (isNaN(numAmount)) {
    return `0${decimals > 0 ? '.' + '0'.repeat(decimals) : ''} ${currency}`;
  }

  const parts = numAmount.toFixed(decimals).split('.');
  const integerPart = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

  if (decimals > 0 && parts[1]) {
    return `${integerPart}.${parts[1]} ${currency}`;
  }

  return `${integerPart} ${currency}`;
}
