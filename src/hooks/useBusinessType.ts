import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

type BusinessType = 'products' | 'services' | 'both';

export function useBusinessType() {
  const [businessType, setBusinessType] = useState<BusinessType>('both');
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  useEffect(() => {
    loadBusinessType();
  }, [user]);

  const loadBusinessType = async () => {
    if (!user) {
      setLoading(false);
      return;
    }

    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (profile?.company_id) {
        const { data: company } = await supabase
          .from('companies')
          .select('business_type')
          .eq('id', profile.company_id)
          .maybeSingle();

        if (company?.business_type) {
          setBusinessType(company.business_type as BusinessType);
        }
      }
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  const hasProducts = businessType === 'products' || businessType === 'both';
  const hasServices = businessType === 'services' || businessType === 'both';

  return {
    businessType,
    loading,
    hasProducts,
    hasServices,
  };
}
