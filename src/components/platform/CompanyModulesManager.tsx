import { useState, useEffect } from 'react';
import { Package, Plus, Trash2, Check, X, Shield, Building2, Search } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import * as LucideIcons from 'lucide-react';

interface Module {
  module_code: string;
  module_name: string;
  description: string;
  icon: string;
  is_active: boolean;
  auto_enable_for_sectors: string[];
}

interface Company {
  id: string;
  name: string;
  business_sector: string;
}

interface CompanyModule {
  id: string;
  company_id: string;
  module_code: string;
  is_enabled: boolean;
  enabled_at: string;
  module_name?: string;
  module_icon?: string;
}

export default function CompanyModulesManager() {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [modules, setModules] = useState<Module[]>([]);
  const [companyModules, setCompanyModules] = useState<CompanyModule[]>([]);
  const [selectedCompany, setSelectedCompany] = useState<Company | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadCompanies();
    loadModules();
  }, []);

  useEffect(() => {
    if (selectedCompany) {
      loadCompanyModules(selectedCompany.id);
    }
  }, [selectedCompany]);

  const loadCompanies = async () => {
    try {
      const adminData = sessionStorage.getItem('portal_admin');
      if (!adminData) {
        return;
      }

      const admin = JSON.parse(adminData);
      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/portal-admin-companies`;

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
        },
        body: JSON.stringify({
          admin_id: admin.id,
          action: 'list'
        }),
      });

      const data = await response.json();

      if (!response.ok || data.error) {
        return;
      }

      const companiesData = (data.companies || [])
        .filter((c: any) => c.id !== '00000000-0000-0000-0000-000000000000')
        .map((c: any) => ({
          id: c.id,
          name: c.name,
          business_sector: c.business_sector
        }));

      setCompanies(companiesData);
    } catch (error) {
    }
  };

  const loadModules = async () => {
    try {
      const adminData = sessionStorage.getItem('portal_admin');
      if (!adminData) return;

      const admin = JSON.parse(adminData);
      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/portal-admin-modules`;

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
        },
        body: JSON.stringify({
          admin_id: admin.id,
          action: 'list_modules'
        }),
      });

      const data = await response.json();

      if (!response.ok || data.error) {
        return;
      }

      setModules(data.modules || []);
    } catch (error) {
    }
  };

  const loadCompanyModules = async (companyId: string) => {
    setLoading(true);
    try {
      const adminData = sessionStorage.getItem('portal_admin');
      if (!adminData) return;

      const admin = JSON.parse(adminData);
      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/portal-admin-modules`;

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
        },
        body: JSON.stringify({
          admin_id: admin.id,
          action: 'list_company_modules',
          company_id: companyId
        }),
      });

      const data = await response.json();

      if (!response.ok || data.error) {
        return;
      }

      const modulesWithInfo = (data.company_modules || []).map((cm: any) => {
        const module = modules.find(m => m.module_code === cm.module_code);
        return {
          ...cm,
          module_name: module?.module_name,
          module_icon: module?.icon
        };
      });

      setCompanyModules(modulesWithInfo);
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  const isModuleEnabled = (moduleCode: string) => {
    return companyModules.some(cm => cm.module_code === moduleCode && cm.is_enabled);
  };

  const toggleAllModules = async (enable: boolean) => {
    if (!selectedCompany) return;

    setSaving(true);
    try {
      const adminData = sessionStorage.getItem('portal_admin');
      if (!adminData) return;

      const admin = JSON.parse(adminData);

      for (const module of modules) {
        if (!module.is_active) continue;

        const enabled = isModuleEnabled(module.module_code);
        if (enabled === enable) continue;

        const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/portal-admin-modules`;

        await fetch(apiUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
          },
          body: JSON.stringify({
            admin_id: admin.id,
            action: enable ? 'enable_module' : 'disable_module',
            company_id: selectedCompany.id,
            module_code: module.module_code
          }),
        });
      }

      await loadCompanyModules(selectedCompany.id);
    } catch (error) {
    } finally {
      setSaving(false);
    }
  };

  const toggleModule = async (moduleCode: string) => {
    if (!selectedCompany) return;

    setSaving(true);
    try {
      const adminData = sessionStorage.getItem('portal_admin');
      if (!adminData) return;

      const admin = JSON.parse(adminData);
      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/portal-admin-modules`;

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
        },
        body: JSON.stringify({
          admin_id: admin.id,
          action: 'toggle_module',
          company_id: selectedCompany.id,
          module_code: moduleCode
        }),
      });

      const data = await response.json();

      if (!response.ok || data.error) {
        alert('Erreur lors de la modification du module');
        return;
      }

      await loadCompanyModules(selectedCompany.id);
    } catch (error) {
      alert('Erreur lors de la modification du module');
    } finally {
      setSaving(false);
    }
  };

  const getIcon = (iconName: string) => {
    const Icon = (LucideIcons as any)[iconName] || Package;
    return Icon;
  };

  const filteredCompanies = companies.filter(company =>
    company.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-black text-dark mb-2">Gestion des Modules</h1>
          <p className="text-gray-600">Activez ou désactivez les modules pour chaque entreprise</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white rounded-2xl shadow-sm border-2 border-gray-100 p-6">
          <h2 className="text-xl font-bold text-dark mb-4 flex items-center gap-2">
            <Building2 size={24} className="text-primary" />
            Entreprises
          </h2>

          <div className="mb-4 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Rechercher..."
              className="w-full pl-10 pr-4 py-2 rounded-xl border-2 border-gray-200 focus:border-primary focus:ring-4 focus:ring-primary/10 outline-none transition"
            />
          </div>

          <div className="space-y-2 max-h-[600px] overflow-y-auto">
            {filteredCompanies.map((company) => (
              <button
                key={company.id}
                onClick={() => setSelectedCompany(company)}
                className={`w-full text-left p-4 rounded-xl border-2 transition ${
                  selectedCompany?.id === company.id
                    ? 'border-primary bg-primary/5'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <h3 className="font-bold text-dark">{company.name}</h3>
                <p className="text-sm text-gray-600">{company.business_sector}</p>
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-2">
          {selectedCompany ? (
            <div className="bg-white rounded-2xl shadow-sm border-2 border-gray-100 p-6">
              <div className="mb-6">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h2 className="text-xl font-bold text-dark mb-1">{selectedCompany.name}</h2>
                    <p className="text-gray-600">{selectedCompany.business_sector}</p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => toggleAllModules(true)}
                      disabled={saving}
                      className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white font-semibold rounded-lg transition flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <Check size={16} />
                      Tout activer
                    </button>
                    <button
                      onClick={() => toggleAllModules(false)}
                      disabled={saving}
                      className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-lg transition flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <X size={16} />
                      Tout désactiver
                    </button>
                  </div>
                </div>
              </div>

              {loading ? (
                <div className="text-center py-12">
                  <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto"></div>
                </div>
              ) : (
                <div className="space-y-3">
                  {modules.map((module) => {
                    const Icon = getIcon(module.icon);
                    const enabled = isModuleEnabled(module.module_code);
                    const autoEnabled = selectedCompany.business_sector &&
                      module.auto_enable_for_sectors.includes(selectedCompany.business_sector);

                    return (
                      <div
                        key={module.module_code}
                        className={`p-4 rounded-xl border-2 transition ${
                          enabled
                            ? 'border-green-500 bg-green-50'
                            : 'border-gray-200'
                        }`}
                      >
                        <div className="flex items-start gap-4">
                          <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                            enabled ? 'bg-green-100' : 'bg-gray-100'
                          }`}>
                            <Icon className={enabled ? 'text-green-600' : 'text-gray-600'} size={24} />
                          </div>

                          <div className="flex-1">
                            <div className="flex items-start justify-between mb-1">
                              <div>
                                <h3 className="font-bold text-dark">{module.module_name}</h3>
                                {autoEnabled && (
                                  <span className="inline-block mt-1 px-2 py-1 bg-primary/10 text-primary text-xs font-semibold rounded-lg">
                                    Auto-activé pour ce secteur
                                  </span>
                                )}
                              </div>
                              <button
                                onClick={() => toggleModule(module.module_code)}
                                disabled={saving || !module.is_active}
                                className={`px-4 py-2 rounded-lg font-semibold transition flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed ${
                                  enabled
                                    ? 'bg-red-600 hover:bg-red-700 text-white'
                                    : 'bg-primary hover:bg-primary/90 text-white'
                                }`}
                              >
                                {enabled ? (
                                  <>
                                    <X size={16} />
                                    Désactiver
                                  </>
                                ) : (
                                  <>
                                    <Check size={16} />
                                    Activer
                                  </>
                                )}
                              </button>
                            </div>
                            <p className="text-sm text-gray-600">{module.description}</p>
                            {!module.is_active && (
                              <p className="text-xs text-red-600 mt-1">
                                Module désactivé globalement
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            <div className="bg-white rounded-2xl shadow-sm border-2 border-gray-100 p-12 text-center">
              <Shield size={64} className="mx-auto mb-4 text-gray-300" />
              <h3 className="text-xl font-bold text-gray-600 mb-2">
                Sélectionnez une entreprise
              </h3>
              <p className="text-gray-500">
                Choisissez une entreprise pour gérer ses modules
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
