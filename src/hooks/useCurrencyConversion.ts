import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

interface ExchangeRate {
  from_currency: string;
  to_currency: string;
  rate: number;
  buy_rate?: number;
  sell_rate?: number;
}

export function useCurrencyConversion() {
  const [exchangeRates, setExchangeRates] = useState<Record<string, { mid: number; buy?: number; sell?: number }>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchExchangeRates();
  }, []);

  const fetchExchangeRates = async () => {
    try {
      const { data, error } = await supabase
        .from('currency_exchange_rates')
        .select('from_currency, to_currency, rate, buy_rate, sell_rate');

      if (error) throw error;

      if (data) {
        const ratesMap: Record<string, { mid: number; buy?: number; sell?: number }> = {};
        data.forEach((rate: ExchangeRate) => {
          const key = `${rate.from_currency}_${rate.to_currency}`;
          ratesMap[key] = {
            mid: typeof rate.rate === 'string' ? parseFloat(rate.rate) : rate.rate,
            buy: rate.buy_rate ? (typeof rate.buy_rate === 'string' ? parseFloat(rate.buy_rate) : rate.buy_rate) : undefined,
            sell: rate.sell_rate ? (typeof rate.sell_rate === 'string' ? parseFloat(rate.sell_rate) : rate.sell_rate) : undefined,
          };
        });
        setExchangeRates(ratesMap);
      }
    } catch (error) {
      setExchangeRates({});
    } finally {
      setLoading(false);
    }
  };

  const convertPrice = (
    amount: number,
    fromCurrency: string,
    toCurrency: string,
    rateType: 'buy' | 'sell' | 'mid' = 'mid'
  ): number => {
    if (!fromCurrency || !toCurrency || fromCurrency === toCurrency) {
      return amount;
    }

    const key = `${fromCurrency}_${toCurrency}`;
    const rates = exchangeRates[key];

    if (!rates) {
      return amount;
    }

    let selectedRate: number;
    switch (rateType) {
      case 'buy':
        selectedRate = rates.buy || rates.mid;
        break;
      case 'sell':
        selectedRate = rates.sell || rates.mid;
        break;
      default:
        selectedRate = rates.mid;
    }

    const converted = Math.round(amount * selectedRate);
    return converted;
  };

  const formatPrice = (amount: number, currency: string): string => {
    if (!currency) return amount.toLocaleString('fr-FR');

    const currencySymbols: Record<string, string> = {
      'GNF': 'GNF',
      'MAD': 'MAD',
      'XOF': 'FCFA',
      'EUR': '€',
      'USD': '$',
      'GHS': 'GH₵',
      'NGN': '₦',
    };

    const symbol = currencySymbols[currency] || currency;
    const formattedAmount = amount.toLocaleString('fr-FR');

    return `${formattedAmount} ${symbol}`;
  };

  return { convertPrice, formatPrice, loading, exchangeRates };
}
