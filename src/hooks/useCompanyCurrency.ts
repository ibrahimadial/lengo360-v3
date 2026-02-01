import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

export function useCompanyCurrency() {
  const { user } = useAuth();
  const [currency, setCurrency] = useState<string>('GNF');
  const [country, setCountry] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchCompanyCurrency();
  }, [user]);

  const fetchCompanyCurrency = async () => {
    if (!user) {
      setCurrency('GNF');
      setCountry(null);
      setLoading(false);
      return;
    }

    try {
      const { data: profileData } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (!profileData?.company_id) {
        setCurrency('GNF');
        setLoading(false);
        return;
      }

      const { data: companyData } = await supabase
        .from('companies')
        .select('currency, country')
        .eq('id', profileData.company_id)
        .maybeSingle();

      if (companyData) {
        setCountry(companyData.country || null);

        if (companyData.currency) {
          setCurrency(companyData.currency);
        } else if (companyData.country) {
          const currencyMap: Record<string, string> = {
            'Maroc': 'MAD',
            'Morocco': 'MAD',
            'Guinée': 'GNF',
            'Guinea': 'GNF',
            'Sénégal': 'XOF',
            'Senegal': 'XOF',
            'Mali': 'XOF',
            'Côte d\'Ivoire': 'XOF',
            'Burkina Faso': 'XOF',
            'Niger': 'XOF',
            'Bénin': 'XOF',
            'Togo': 'XOF',
            'Ghana': 'GHS',
            'Nigeria': 'NGN'
          };
          const mappedCurrency = currencyMap[companyData.country] || 'GNF';
          setCurrency(mappedCurrency);
        } else {
          setCurrency('GNF');
        }
      } else {
        setCurrency('GNF');
      }
    } catch (error) {
      setCurrency('GNF');
    } finally {
      setLoading(false);
    }
  };

  return { currency, country, loading };
}
