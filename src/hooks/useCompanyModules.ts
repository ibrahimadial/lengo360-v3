import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

interface CompanyModule {
  module_code: string;
  is_enabled: boolean;
}

export function useCompanyModules() {
  const { user } = useAuth();
  const [modules, setModules] = useState<CompanyModule[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);

  useEffect(() => {
    if (user) {
      loadCompanyModules();
    }
  }, [user]);

  const loadCompanyModules = async () => {
    try {
            setLoading(true);

      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('company_id, role')
        .eq('id', user?.id)
        .single();

            
      if (!profile?.company_id) {
                setModules([]);
        return;
      }

      
      // Vérifier si l'utilisateur est super_admin
      const isSuper = profile.role === 'super_admin';
      setIsSuperAdmin(isSuper);
      
      // Récupérer les modules activés pour la compagnie
      // Même les super_admin doivent respecter les modules de leur entreprise
      const { data, error } = await supabase
        .from('company_modules')
        .select(`
          module_code,
          is_enabled,
          available_modules!inner(is_active)
        `)
        .eq('company_id', profile.company_id)
        .eq('is_enabled', true)
        .eq('available_modules.is_active', true);

            
      if (error) throw error;

      setModules(data || []);
          } catch (error) {
            setModules([]);
    } finally {
      setLoading(false);
          }
  };

  const hasModule = (moduleCode: string) => {
    // Vérifier si le module est dans la liste des modules activés de l'entreprise
    return modules.some(m => m.module_code === moduleCode && m.is_enabled);
  };

  const hasPOS = () => hasModule('pos');
  const hasAdvancedInventory = () => hasModule('advanced_inventory');
  const hasAdvancedHR = () => hasModule('hr_advanced');
  const hasAnalyticsPro = () => hasModule('analytics_pro');
  const hasProducts = () => hasModule('products');
  const hasServices = () => hasModule('services');

  return {
    modules,
    loading,
    isSuperAdmin,
    hasModule,
    hasPOS,
    hasAdvancedInventory,
    hasAdvancedHR,
    hasAnalyticsPro,
    hasProducts,
    hasServices
  };
}
