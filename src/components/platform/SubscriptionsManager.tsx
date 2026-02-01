import { useState, useEffect } from 'react';
import { AlertCircle, Calendar, Check, CreditCard, DollarSign, Edit, Eye, FileText, FolderOpen, HardDrive, History, Mail, Package, Plus, RefreshCw, Search, Trash2, TrendingUp, UserCheck, Users, X } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { usePersistedState } from '../../hooks/usePersistedState';
import { useCompanyCurrency } from '../../hooks/useCompanyCurrency';

interface SubscriptionPlan {
  id: string;
  name: string;
  description: string;
  price_monthly: number;
  price_yearly: number;
  annual_discount_percentage: number;
  features: string[];
  modules?: string[];
  max_users: number;
  max_projects: number;
  max_storage_gb: number;
  max_invoices_per_month: number;
  max_products_services: number;
  max_emails: number;
  max_employees: number;
  trial_days: number | null;
  active: boolean;
  created_at: string;
}

interface Module {
  module_code: string;
  module_name: string;
  description: string;
  icon: string;
  is_active: boolean;
}

interface CompanySubscription {
  id: string;
  company_id: string;
  company_name: string;
  company_country: string | null;
  plan_id: string;
  plan_name: string;
  billing_cycle: string;
  status: string;
  start_date: string;
  end_date: string;
  price: number;
  auto_renew: boolean;
  created_at: string;
}

interface SubscriptionHistoryItem {
  id: string;
  subscription_id: string;
  action: string;
  old_status: string | null;
  new_status: string | null;
  old_plan_id: string | null;
  new_plan_id: string | null;
  old_plan_name?: string;
  new_plan_name?: string;
  price: number | null;
  notes: string | null;
  created_at: string;
  created_by: string | null;
  creator_name?: string;
}

export default function SubscriptionsManager() {
  const { currency } = useCompanyCurrency();
  const BASE_CURRENCY = 'GNF';
  const [activeTab, setActiveTab] = usePersistedState<'subscriptions' | 'plans'>('platform_subscriptions_tab', 'subscriptions');
  const [subscriptions, setSubscriptions] = useState<CompanySubscription[]>([]);
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [companies, setCompanies] = useState<any[]>([]);
  const [modules, setModules] = useState<Module[]>([]);
  const [loading, setLoading] = useState(true);

  const getCompanyCurrency = (companyId: string): string => {
    const company = companies.find(c => c.id === companyId);
    if (!company) return 'GNF';

    if (company.country === 'Maroc') {
      return 'MAD';
    }

    return company.currency || 'GNF';
  };
  const [showModal, setShowModal] = useState(false);
  const [showPlanModal, setShowPlanModal] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [editingPlan, setEditingPlan] = useState<SubscriptionPlan | null>(null);
  const [selectedSubscription, setSelectedSubscription] = usePersistedState<CompanySubscription | null>('platform_selected_subscription', null);
  const [subscriptionHistory, setSubscriptionHistory] = useState<SubscriptionHistoryItem[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterCountry, setFilterCountry] = useState<string>('all');
  const [activeCountries, setActiveCountries] = useState<string[]>([]);

  const [formData, setFormData] = useState({
    company_id: '',
    plan_id: '',
    billing_cycle: 'monthly',
    auto_renew: true
  });

  const [planFormData, setPlanFormData] = useState({
    name: '',
    description: '',
    price_monthly: 0,
    annual_discount_percentage: 17,
    max_users: 10,
    max_projects: 50,
    max_storage_gb: 10,
    max_invoices_per_month: 100,
    max_products_services: 500,
    max_emails: 1000,
    max_employees: 50,
    trial_days: 0,
    features: [''],
    selectedModules: [] as string[],
    active: true
  });

  const [stats, setStats] = useState({
    total_subscriptions: 0,
    active_subscriptions: 0,
    expired_subscriptions: 0,
    total_revenue_monthly: 0,
    expiring_soon: 0
  });

  useEffect(() => {
    loadData();
    loadActiveCountries();
  }, []);

  const loadData = async () => {
    try {
      await Promise.all([
        loadSubscriptions(),
        loadModules(),
        loadPlans(),
        loadCompanies()
      ]);
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  const loadModules = async () => {
    try {
      const { data, error } = await supabase
        .from('available_modules')
        .select('module_code, module_name, description, icon, is_active')
        .eq('is_active', true)
        .order('module_name');

      if (error) throw error;
      setModules(data || []);
    } catch (error) {
    }
  };

  const loadSubscriptions = async () => {
    try {
      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/portal-admin-subscriptions`;

      const response = await fetch(apiUrl, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
          'Content-Type': 'application/json',
        },
      });

      const data = await response.json();

      if (!response.ok || data.error) {
        alert(`Erreur: ${data.error || 'Impossible de charger les abonnements'}`);
        return;
      }


      const mapped = (data.subscriptions || []).map((sub: any) => ({
        ...sub,
        price: parseFloat(sub.price || '0')
      }));

      setSubscriptions(mapped);
      calculateStats(mapped);
    } catch (error) {
      alert(`Erreur lors du chargement: ${error.message}`);
    }
  };

  const loadPlans = async () => {
    try {
      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/portal-admin-subscription-plans`;

      const response = await fetch(apiUrl, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
          'Content-Type': 'application/json',
        },
      });

      const data = await response.json();

      if (!response.ok || data.error) {
        return;
      }

      // Charger les modules pour chaque plan
      const mappedPlans = await Promise.all((data.plans || []).map(async (plan: any) => {
        // Charger les modules du plan depuis plan_modules
        const { data: planModules } = await supabase
          .from('plan_modules')
          .select('module_code, available_modules(module_name)')
          .eq('plan_id', plan.id);

        const modulesArray = (planModules || []).map((pm: any) => pm.available_modules?.module_name || pm.module_code);
        const moduleCodesArray = (planModules || []).map((pm: any) => pm.module_code);

        // Convert features from object to array of strings
        let featuresArray: string[] = [];
        if (plan.features && typeof plan.features === 'object' && !Array.isArray(plan.features)) {
          // Features is an object like {hr: true, crm: false, ...}
          featuresArray = Object.entries(plan.features)
            .filter(([_, value]) => value === true)
            .map(([key, _]) => {
              const moduleNames: Record<string, string> = {
                accounting: 'Comptabilité',
                crm: 'CRM',
                hr: 'RH',
                projects: 'Projets',
                stock: 'Stock',
                pos: 'Point de vente',
                legal: 'Juridique',
                network: 'Réseau professionnel'
              };
              return moduleNames[key] || key;
            });
        } else if (Array.isArray(plan.features)) {
          featuresArray = plan.features;
        }

        return {
          ...plan,
          active: plan.is_active,
          annual_discount_percentage: plan.annual_discount_percentage || 0,
          features: modulesArray.length > 0 ? modulesArray : featuresArray,
          modules: moduleCodesArray
        };
      }));

      setPlans(mappedPlans);
    } catch (error) {
    }
  };

  const loadCompanies = async () => {
    const { data, error } = await supabase
      .from('companies')
      .select('id, name, country, currency')
      .order('name');

    if (error) {
      return;
    }

    setCompanies(data || []);
  };

  const loadActiveCountries = async () => {
    const { data, error } = await supabase
      .from('active_countries')
      .select('name')
      .eq('is_active', true)
      .order('name');

    if (error) {
      return;
    }

    const uniqueCountries = [...new Set((data || []).map(c => c.name))];
    setActiveCountries(uniqueCountries);
  };

  const calculateStats = (subs: CompanySubscription[]) => {
    const activeCount = subs.filter(s => s.status === 'active').length;
    const expiredCount = subs.filter(s => s.status === 'expired').length;
    const revenue = subs
      .filter(s => s.status === 'active')
      .reduce((sum, s) => sum + (parseFloat(String(s.price)) || 0), 0);

    const now = new Date();
    const thirtyDaysLater = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    const expiringSoon = subs.filter(s => {
      if (s.status !== 'active') return false;
      const endDate = new Date(s.end_date);
      return endDate >= now && endDate <= thirtyDaysLater;
    }).length;

    setStats({
      total_subscriptions: subs.length,
      active_subscriptions: activeCount,
      expired_subscriptions: expiredCount,
      total_revenue_monthly: revenue,
      expiring_soon: expiringSoon
    });
  };

  const handleSubmitSubscription = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const plan = plans.find(p => p.id === formData.plan_id);
      if (!plan) {
        alert('Plan introuvable');
        return;
      }

      const price = formData.billing_cycle === 'monthly' ? plan.price_monthly : plan.price_yearly;
      const startDate = new Date();
      const endDate = new Date();

      if (formData.billing_cycle === 'monthly') {
        endDate.setMonth(endDate.getMonth() + 1);
      } else {
        endDate.setFullYear(endDate.getFullYear() + 1);
      }

      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/portal-admin-subscriptions`;

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'create',
          subscriptionData: {
            company_id: formData.company_id,
            plan_id: formData.plan_id,
            billing_cycle: formData.billing_cycle,
            status: 'active',
            start_date: startDate.toISOString().split('T')[0],
            end_date: endDate.toISOString().split('T')[0],
            price,
            auto_renew: formData.auto_renew
          }
        }),
      });

      const data = await response.json();

      if (!response.ok || data.error) {
        throw new Error(data.error || 'Erreur lors de la création');
      }

      alert('Abonnement créé avec succès!');
      setShowModal(false);
      resetForm();
      await loadSubscriptions();
    } catch (error) {
      alert('Erreur lors de la création de l\'abonnement');
    }
  };

  const handleSubmitPlan = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const discountDecimal = planFormData.annual_discount_percentage / 100;
      const calculatedYearlyPrice = planFormData.price_monthly * 12 * (1 - discountDecimal);

      const planData = {
        name: planFormData.name,
        description: planFormData.description,
        price_monthly: planFormData.price_monthly,
        price_yearly: calculatedYearlyPrice,
        annual_discount_percentage: planFormData.annual_discount_percentage,
        max_users: planFormData.max_users,
        max_projects: planFormData.max_projects,
        max_storage_gb: planFormData.max_storage_gb,
        max_invoices_per_month: planFormData.max_invoices_per_month,
        max_products_services: planFormData.max_products_services,
        max_emails: planFormData.max_emails,
        max_employees: planFormData.max_employees,
        trial_days: planFormData.trial_days || null,
        features: planFormData.features.filter(f => f.trim() !== ''),
        is_active: planFormData.active
      };

      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/portal-admin-subscription-plans`;

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: editingPlan ? 'update' : 'create',
          planData,
          planId: editingPlan?.id
        }),
      });

      const data = await response.json();

      if (!response.ok || data.error) {
        throw new Error(data.error || 'Erreur lors de l\'enregistrement');
      }

      const planId = editingPlan?.id || data.plan?.id;

      // Supprimer les anciens modules du plan
      if (planId) {
        await supabase
          .from('plan_modules')
          .delete()
          .eq('plan_id', planId);

        // Ajouter les nouveaux modules sélectionnés
        if (planFormData.selectedModules.length > 0) {
          const modulesToInsert = planFormData.selectedModules.map(moduleCode => ({
            plan_id: planId,
            module_code: moduleCode
          }));

          await supabase
            .from('plan_modules')
            .insert(modulesToInsert);
        }
      }

      alert(editingPlan ? 'Plan mis à jour avec succès!' : 'Plan créé avec succès!');
      setShowPlanModal(false);
      setEditingPlan(null);
      resetPlanForm();
      loadData();
    } catch (error) {
      alert('Erreur lors de l\'enregistrement du plan');
    }
  };

  const handleCancelSubscription = async (id: string) => {
    if (!confirm('Confirmer l\'annulation de cet abonnement?')) return;

    try {
      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/portal-admin-subscriptions`;

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'cancel',
          subscriptionId: id
        }),
      });

      const data = await response.json();

      if (!response.ok || data.error) {
        throw new Error(data.error || 'Erreur lors de l\'annulation');
      }

      alert('Abonnement annulé!');
      await loadSubscriptions();
    } catch (error) {
      alert('Erreur lors de l\'annulation');
    }
  };

  const handleRenewSubscription = async (id: string) => {
    if (!confirm('Confirmer le renouvellement manuel de cet abonnement?')) return;

    try {
      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/portal-admin-subscriptions`;

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'renew',
          subscriptionId: id
        }),
      });

      const data = await response.json();

      if (!response.ok || data.error) {
        throw new Error(data.error || 'Erreur lors du renouvellement');
      }

      alert('Abonnement renouvelé avec succès!');
      await loadSubscriptions();
    } catch (error) {
      alert('Erreur lors du renouvellement');
    }
  };

  const handleDeleteSubscription = async (id: string) => {
    if (!confirm('⚠️ ATTENTION: Cette action supprimera définitivement cet abonnement et tout son historique. Continuer?')) return;

    try {
      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/portal-admin-subscriptions`;

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'delete',
          subscriptionId: id
        }),
      });

      const data = await response.json();

      if (!response.ok || data.error) {
        throw new Error(data.error || 'Erreur lors de la suppression');
      }

      alert('Abonnement supprimé définitivement!');
      await loadSubscriptions();
    } catch (error) {
      alert('Erreur lors de la suppression');
    }
  };

  const loadSubscriptionHistory = async (subscriptionId: string) => {
    try {
      const { data, error } = await supabase
        .from('subscription_history')
        .select(`
          *,
          old_plan:subscription_plans!subscription_history_old_plan_id_fkey(name),
          new_plan:subscription_plans!subscription_history_new_plan_id_fkey(name),
          creator:profiles!subscription_history_created_by_fkey(first_name, last_name)
        `)
        .eq('subscription_id', subscriptionId)
        .order('created_at', { ascending: false });

      if (error) throw error;

      const mapped = (data || []).map(item => ({
        ...item,
        old_plan_name: item.old_plan?.name,
        new_plan_name: item.new_plan?.name,
        creator_name: item.creator ? `${item.creator.first_name} ${item.creator.last_name}` : 'Système'
      }));

      setSubscriptionHistory(mapped);
    } catch (error) {
    }
  };

  const handleViewHistory = async (subscription: CompanySubscription) => {
    setSelectedSubscription(subscription);
    await loadSubscriptionHistory(subscription.id);
    setShowHistoryModal(true);
  };

  const getActionLabel = (action: string) => {
    const labels: Record<string, string> = {
      'created': 'Créé',
      'renewed': 'Renouvelé',
      'cancelled': 'Annulé',
      'expired': 'Expiré',
      'upgraded': 'Amélioré',
      'downgraded': 'Rétrogradé',
      'reactivated': 'Réactivé'
    };
    return labels[action] || action;
  };

  const getActionColor = (action: string) => {
    const colors: Record<string, string> = {
      'created': 'bg-blue-100 text-blue-800',
      'renewed': 'bg-green-100 text-green-800',
      'cancelled': 'bg-red-100 text-red-800',
      'expired': 'bg-gray-100 text-gray-800',
      'upgraded': 'bg-emerald-100 text-emerald-800',
      'downgraded': 'bg-yellow-100 text-yellow-800',
      'reactivated': 'bg-purple-100 text-purple-800'
    };
    return colors[action] || 'bg-gray-100 text-gray-800';
  };

  const handleTogglePlanStatus = async (planId: string, currentStatus: boolean) => {
    try {
      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/portal-admin-subscription-plans`;

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'toggle_status',
          planId,
          currentStatus
        }),
      });

      const data = await response.json();

      if (!response.ok || data.error) {
        throw new Error(data.error || 'Erreur lors de la mise à jour');
      }

      alert('Statut du plan mis à jour!');
      loadData();
    } catch (error) {
      alert('Erreur lors de la mise à jour');
    }
  };

  const handleEditPlan = (plan: SubscriptionPlan) => {
    setEditingPlan(plan);
    setPlanFormData({
      name: plan.name,
      description: plan.description,
      price_monthly: plan.price_monthly,
      annual_discount_percentage: plan.annual_discount_percentage || 17,
      max_users: plan.max_users,
      max_projects: plan.max_projects,
      max_storage_gb: plan.max_storage_gb,
      max_invoices_per_month: plan.max_invoices_per_month || 100,
      max_products_services: plan.max_products_services || 500,
      max_emails: plan.max_emails || 1000,
      max_employees: plan.max_employees || 50,
      trial_days: plan.trial_days || 0,
      features: Array.isArray(plan.features) && plan.features.length > 0 ? plan.features : [''],
      selectedModules: plan.modules || [],
      active: plan.active
    });
    setShowPlanModal(true);
  };

  const handleDeletePlan = async (planId: string) => {
    if (!confirm('Confirmer la suppression de ce plan? Cette action est irréversible.')) return;

    try {
      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/portal-admin-subscription-plans`;

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'delete',
          planId
        }),
      });

      const data = await response.json();

      if (!response.ok || data.error) {
        throw new Error(data.error || 'Erreur lors de la suppression');
      }

      alert('Plan supprimé!');
      loadData();
    } catch (error) {
      alert('Erreur: ce plan est peut-être utilisé par des abonnements actifs');
    }
  };

  const resetForm = () => {
    setFormData({
      company_id: '',
      plan_id: '',
      billing_cycle: 'monthly',
      auto_renew: true
    });
  };

  const resetPlanForm = () => {
    setPlanFormData({
      name: '',
      description: '',
      price_monthly: 0,
      annual_discount_percentage: 17,
      max_users: 10,
      max_projects: 50,
      max_storage_gb: 10,
      max_invoices_per_month: 100,
      max_products_services: 500,
      max_emails: 1000,
      max_employees: 50,
      trial_days: 0,
      features: [''],
      selectedModules: [],
      active: true
    });
  };

  const addFeature = () => {
    setPlanFormData({
      ...planFormData,
      features: [...planFormData.features, '']
    });
  };

  const removeFeature = (index: number) => {
    const newFeatures = planFormData.features.filter((_, i) => i !== index);
    setPlanFormData({ ...planFormData, features: newFeatures });
  };

  const updateFeature = (index: number, value: string) => {
    const newFeatures = [...planFormData.features];
    newFeatures[index] = value;
    setPlanFormData({ ...planFormData, features: newFeatures });
  };

  const toggleModule = (moduleCode: string) => {
    const isSelected = planFormData.selectedModules.includes(moduleCode);
    const newSelectedModules = isSelected
      ? planFormData.selectedModules.filter(code => code !== moduleCode)
      : [...planFormData.selectedModules, moduleCode];

    setPlanFormData({ ...planFormData, selectedModules: newSelectedModules });
  };

  const toggleAllModules = () => {
    if (planFormData.selectedModules.length === modules.length) {
      setPlanFormData({ ...planFormData, selectedModules: [] });
    } else {
      const allModuleCodes = modules.map(m => m.module_code);
      setPlanFormData({ ...planFormData, selectedModules: allModuleCodes });
    }
  };

  const getStatusBadge = (status: string) => {
    const badges = {
      'active': { label: 'Actif', class: 'bg-green-100 text-green-800' },
      'expired': { label: 'Expiré', class: 'bg-red-100 text-red-800' },
      'cancelled': { label: 'Annulé', class: 'bg-gray-100 text-gray-800' },
      'pending': { label: 'En attente', class: 'bg-yellow-100 text-yellow-800' }
    };
    return badges[status as keyof typeof badges] || badges.pending;
  };

  const filteredSubscriptions = subscriptions.filter(sub => {
    const matchesSearch = sub.company_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          sub.plan_name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = filterStatus === 'all' || sub.status === filterStatus;

    const matchesCountry = filterCountry === 'all' ||
                          (sub.company_country && sub.company_country.trim() === filterCountry.trim());

    return matchesSearch && matchesStatus && matchesCountry;
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white rounded-xl p-6 border-2 border-blue-200 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <CreditCard className="text-blue-600" size={24} />
          </div>
          <p className="text-2xl font-bold text-blue-600">{stats.total_subscriptions}</p>
          <p className="text-sm text-gray-600">Total Abonnements</p>
        </div>

        <div className="bg-white rounded-xl p-6 border-2 border-green-200 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <Check className="text-green-600" size={24} />
          </div>
          <p className="text-2xl font-bold text-green-600">{stats.active_subscriptions}</p>
          <p className="text-sm text-gray-600">Actifs</p>
        </div>

        <div className="bg-white rounded-xl p-6 border-2 border-red-200 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <X className="text-red-600" size={24} />
          </div>
          <p className="text-2xl font-bold text-red-600">{stats.expired_subscriptions}</p>
          <p className="text-sm text-gray-600">Expirés</p>
        </div>

        <div className="bg-white rounded-xl p-6 border-2 border-emerald-200 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <DollarSign className="text-emerald-600" size={24} />
          </div>
          <p className="text-2xl font-bold text-emerald-600">{stats.total_revenue_monthly.toLocaleString()}</p>
          <p className="text-sm text-gray-600">Revenus ({BASE_CURRENCY})</p>
        </div>

        <div className="bg-white rounded-xl p-6 border-2 border-yellow-200 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <AlertCircle className="text-yellow-600" size={24} />
          </div>
          <p className="text-2xl font-bold text-yellow-600">{stats.expiring_soon}</p>
          <p className="text-sm text-gray-600">Expirent bientôt</p>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200">
        <div className="border-b border-gray-200">
          <div className="flex items-center gap-4 px-6">
            <button
              onClick={() => setActiveTab('subscriptions')}
              className={`px-4 py-4 font-semibold border-b-2 transition-colors ${
                activeTab === 'subscriptions'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-600 hover:text-gray-900'
              }`}
            >
              Abonnements des Entreprises
            </button>
            <button
              onClick={() => setActiveTab('plans')}
              className={`px-4 py-4 font-semibold border-b-2 transition-colors ${
                activeTab === 'plans'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-600 hover:text-gray-900'
              }`}
            >
              Plans d'Abonnement
            </button>
          </div>
        </div>

        {activeTab === 'subscriptions' ? (
          <>
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-gray-900">Abonnements</h2>
                <button
                  onClick={() => setShowModal(true)}
                  className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  <Plus size={18} />
                  Nouvel Abonnement
                </button>
              </div>

              <div className="flex gap-4">
                <div className="flex-1 relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                  <input
                    type="text"
                    placeholder="Rechercher..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="all">Tous les statuts</option>
                  <option value="active">Actif</option>
                  <option value="expired">Expiré</option>
                  <option value="cancelled">Annulé</option>
                  <option value="pending">En attente</option>
                </select>

                <select
                  value={filterCountry}
                  onChange={(e) => setFilterCountry(e.target.value)}
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="all">Tous les pays</option>
                  {activeCountries.map((country) => (
                    <option key={country} value={country}>
                      {country}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase">Entreprise</th>
                    <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase">Plan</th>
                    <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase">Cycle</th>
                    <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase">Début</th>
                    <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase">Fin</th>
                    <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase">Prix</th>
                    <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase">Statut</th>
                    <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase">Renouvellement</th>
                    <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {filteredSubscriptions.map((sub) => {
                    const statusBadge = getStatusBadge(sub.status);
                    return (
                      <tr key={sub.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4">
                          <span className="font-semibold text-gray-900">{sub.company_name}</span>
                        </td>
                        <td className="px-6 py-4 text-gray-900">{sub.plan_name}</td>
                        <td className="px-6 py-4">
                          <span className="text-sm text-gray-600">
                            {sub.billing_cycle === 'monthly' ? 'Mensuel' : 'Annuel'}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-gray-600">
                          {new Date(sub.start_date).toLocaleDateString('fr-FR')}
                        </td>
                        <td className="px-6 py-4 text-gray-600">
                          {new Date(sub.end_date).toLocaleDateString('fr-FR')}
                        </td>
                        <td className="px-6 py-4">
                          <span className="font-bold text-gray-900">
                            {sub.price.toLocaleString()} {getCompanyCurrency(sub.company_id)}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium ${statusBadge.class}`}>
                            {statusBadge.label}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          {sub.auto_renew ? (
                            <span className="text-green-600 font-medium">Auto</span>
                          ) : (
                            <span className="text-gray-400">Manuel</span>
                          )}
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => handleViewHistory(sub)}
                              className="p-1 text-blue-600 hover:bg-blue-50 rounded transition-colors"
                              title="Voir l'historique"
                            >
                              <History size={18} />
                            </button>
                            {sub.status === 'active' && (
                              <>
                                <button
                                  onClick={() => handleRenewSubscription(sub.id)}
                                  className="p-1 text-green-600 hover:bg-green-50 rounded transition-colors"
                                  title="Renouveler"
                                >
                                  <RefreshCw size={18} />
                                </button>
                                <button
                                  onClick={() => handleCancelSubscription(sub.id)}
                                  className="p-1 text-red-600 hover:bg-red-50 rounded transition-colors"
                                  title="Annuler"
                                >
                                  <X size={18} />
                                </button>
                              </>
                            )}
                            {(sub.status === 'expired' || sub.status === 'cancelled') && (
                              <>
                                <button
                                  onClick={() => handleRenewSubscription(sub.id)}
                                  className="p-1 text-green-600 hover:bg-green-50 rounded transition-colors"
                                  title="Réactiver"
                                >
                                  <RefreshCw size={18} />
                                </button>
                                <button
                                  onClick={() => handleDeleteSubscription(sub.id)}
                                  className="p-1 text-red-600 hover:bg-red-50 rounded transition-colors"
                                  title="Supprimer définitivement"
                                >
                                  <Trash2 size={18} />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {filteredSubscriptions.length === 0 && (
              <div className="text-center py-12">
                <CreditCard className="mx-auto text-gray-400 mb-3" size={48} />
                <p className="text-gray-600">Aucun abonnement trouvé</p>
              </div>
            )}
          </>
        ) : (
          <>
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-gray-900">Plans d'Abonnement</h2>
                <button
                  onClick={() => {
                    setEditingPlan(null);
                    resetPlanForm();
                    setShowPlanModal(true);
                  }}
                  className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  <Plus size={18} />
                  Nouveau Plan
                </button>
              </div>
            </div>

            <div className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {plans.map((plan) => (
                  <div
                    key={plan.id}
                    className={`border-2 rounded-xl p-6 ${
                      plan.active ? 'border-blue-200 bg-blue-50' : 'border-gray-200 bg-gray-50'
                    }`}
                  >
                    <div className="flex items-start justify-between mb-4">
                      <div>
                        <h3 className="text-xl font-bold text-gray-900">{plan.name}</h3>
                        <p className="text-sm text-gray-600 mt-1">{plan.description}</p>
                      </div>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        plan.active ? 'bg-green-100 text-green-800' : 'bg-gray-200 text-gray-600'
                      }`}>
                        {plan.active ? 'Actif' : 'Inactif'}
                      </span>
                    </div>

                    <div className="mb-6">
                      <div className="flex items-baseline gap-2 mb-2">
                        <span className="text-3xl font-bold text-blue-600">
                          {plan.price_monthly.toLocaleString()}
                        </span>
                        <span className="text-gray-600">{BASE_CURRENCY}/mois</span>
                      </div>
                      <div className="text-sm text-gray-600">
                        ou {plan.price_yearly.toLocaleString()} {BASE_CURRENCY}/an
                      </div>
                    </div>

                    <div className="space-y-3 mb-6">
                      <div className="flex items-center gap-2 text-sm text-gray-700">
                        <Users size={16} className="text-blue-600" />
                        <span>{plan.max_users} utilisateurs max</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-gray-700">
                        <FolderOpen size={16} className="text-blue-600" />
                        <span>{plan.max_projects} projets max</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-gray-700">
                        <FileText size={16} className="text-blue-600" />
                        <span>{plan.max_invoices_per_month} factures/mois</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-gray-700">
                        <Package size={16} className="text-blue-600" />
                        <span>{plan.max_products_services} produits/services</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-gray-700">
                        <Mail size={16} className="text-blue-600" />
                        <span>{plan.max_emails} emails</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-gray-700">
                        <UserCheck size={16} className="text-blue-600" />
                        <span>{plan.max_employees} employés RH</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-gray-700">
                        <HardDrive size={16} className="text-blue-600" />
                        <span>{plan.max_storage_gb} GB de stockage</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-gray-700">
                        <Calendar size={16} className="text-blue-600" />
                        <span>{plan.trial_days ? `${plan.trial_days} jours d'essai` : 'Pas d\'essai gratuit'}</span>
                      </div>
                    </div>

                    <div className="border-t border-gray-300 pt-4 mb-4">
                      <p className="text-xs font-semibold text-gray-700 mb-2 uppercase">Fonctionnalités:</p>
                      <ul className="space-y-1">
                        {Array.isArray(plan.features) && plan.features.length > 0 ? (
                          plan.features.map((feature, idx) => (
                            <li key={idx} className="flex items-start gap-2 text-sm text-gray-700">
                              <Check size={16} className="text-green-600 mt-0.5 flex-shrink-0" />
                              <span>{feature}</span>
                            </li>
                          ))
                        ) : (
                          <li className="text-sm text-gray-500 italic">Aucune fonctionnalité définie</li>
                        )}
                      </ul>
                    </div>

                    <div className="flex gap-2">
                      <button
                        onClick={() => handleEditPlan(plan)}
                        className="flex-1 flex items-center justify-center gap-2 px-3 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-100 transition-colors"
                      >
                        <Edit size={16} />
                        Modifier
                      </button>
                      <button
                        onClick={() => handleTogglePlanStatus(plan.id, plan.active)}
                        className={`flex-1 px-3 py-2 rounded-lg transition-colors ${
                          plan.active
                            ? 'bg-yellow-100 text-yellow-700 hover:bg-yellow-200'
                            : 'bg-green-100 text-green-700 hover:bg-green-200'
                        }`}
                      >
                        {plan.active ? 'Désactiver' : 'Activer'}
                      </button>
                      <button
                        onClick={() => handleDeletePlan(plan.id)}
                        className="px-3 py-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {plans.length === 0 && (
                <div className="text-center py-12">
                  <CreditCard className="mx-auto text-gray-400 mb-3" size={48} />
                  <p className="text-gray-600">Aucun plan d'abonnement</p>
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl max-w-lg w-full">
            <div className="p-6 border-b border-gray-200">
              <h3 className="text-xl font-bold text-gray-900">Nouvel Abonnement</h3>
            </div>

            <form onSubmit={handleSubmitSubscription} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Entreprise *
                </label>
                <select
                  required
                  value={formData.company_id}
                  onChange={(e) => setFormData({ ...formData, company_id: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Sélectionner une entreprise</option>
                  {companies
                    .filter(company => !company.country || activeCountries.includes(company.country))
                    .map(company => (
                      <option key={company.id} value={company.id}>{company.name}</option>
                    ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Plan *
                </label>
                <select
                  required
                  value={formData.plan_id}
                  onChange={(e) => setFormData({ ...formData, plan_id: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Sélectionner un plan</option>
                  {plans.filter(p => p.active).map(plan => (
                    <option key={plan.id} value={plan.id}>
                      {plan.name} - {plan.price_monthly.toLocaleString()} {BASE_CURRENCY}/mois
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Cycle de facturation *
                </label>
                <select
                  value={formData.billing_cycle}
                  onChange={(e) => setFormData({ ...formData, billing_cycle: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="monthly">Mensuel</option>
                  <option value="yearly">Annuel</option>
                </select>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="auto_renew"
                  checked={formData.auto_renew}
                  onChange={(e) => setFormData({ ...formData, auto_renew: e.target.checked })}
                  className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                />
                <label htmlFor="auto_renew" className="text-sm text-gray-700">
                  Renouvellement automatique
                </label>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false);
                    resetForm();
                  }}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium"
                >
                  Créer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showPlanModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200">
              <h3 className="text-xl font-bold text-gray-900">
                {editingPlan ? 'Modifier le Plan' : 'Nouveau Plan'}
              </h3>
            </div>

            <form onSubmit={handleSubmitPlan} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Nom du plan *
                  </label>
                  <input
                    type="text"
                    required
                    value={planFormData.name}
                    onChange={(e) => setPlanFormData({ ...planFormData, name: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="col-span-2">
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Description
                  </label>
                  <textarea
                    value={planFormData.description}
                    onChange={(e) => setPlanFormData({ ...planFormData, description: e.target.value })}
                    rows={2}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Prix mensuel ({BASE_CURRENCY}) *
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={planFormData.price_monthly}
                    onChange={(e) => setPlanFormData({ ...planFormData, price_monthly: parseFloat(e.target.value) })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Réduction annuelle (%) *
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    max="100"
                    step="0.01"
                    value={planFormData.annual_discount_percentage}
                    onChange={(e) => setPlanFormData({ ...planFormData, annual_discount_percentage: parseFloat(e.target.value) || 0 })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                  <p className="mt-2 text-sm text-gray-600">
                    Prix annuel calculé : <span className="font-semibold text-blue-600">
                      {(planFormData.price_monthly * 12 * (1 - planFormData.annual_discount_percentage / 100)).toLocaleString()} {BASE_CURRENCY}
                    </span> (au lieu de {(planFormData.price_monthly * 12).toLocaleString()} {BASE_CURRENCY})
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Utilisateurs max *
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={planFormData.max_users}
                    onChange={(e) => setPlanFormData({ ...planFormData, max_users: parseInt(e.target.value) })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Projets max *
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={planFormData.max_projects}
                    onChange={(e) => setPlanFormData({ ...planFormData, max_projects: parseInt(e.target.value) })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Factures par mois *
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={planFormData.max_invoices_per_month}
                    onChange={(e) => setPlanFormData({ ...planFormData, max_invoices_per_month: parseInt(e.target.value) })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Produits / Services *
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={planFormData.max_products_services}
                    onChange={(e) => setPlanFormData({ ...planFormData, max_products_services: parseInt(e.target.value) })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Emailing (max) *
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={planFormData.max_emails}
                    onChange={(e) => setPlanFormData({ ...planFormData, max_emails: parseInt(e.target.value) })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Employés RH *
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={planFormData.max_employees}
                    onChange={(e) => setPlanFormData({ ...planFormData, max_employees: parseInt(e.target.value) })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Stockage (GB) *
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={planFormData.max_storage_gb}
                    onChange={(e) => setPlanFormData({ ...planFormData, max_storage_gb: parseInt(e.target.value) })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Période d'essai (jours) *
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={planFormData.trial_days}
                    onChange={(e) => setPlanFormData({ ...planFormData, trial_days: parseInt(e.target.value) })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                  <p className="mt-1 text-xs text-gray-500">
                    0 = pas de période d'essai gratuite
                  </p>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-3">
                  <label className="block text-sm font-semibold text-gray-700">
                    Fonctionnalités (Modules) *
                  </label>
                  <button
                    type="button"
                    onClick={toggleAllModules}
                    className="text-sm font-medium text-blue-600 hover:text-blue-700 flex items-center gap-1"
                  >
                    {planFormData.selectedModules.length === modules.length ? (
                      <>
                        <X size={16} />
                        Désélectionner tout
                      </>
                    ) : (
                      <>
                        <Check size={16} />
                        Sélectionner tout
                      </>
                    )}
                  </button>
                </div>
                <div className="border border-gray-300 rounded-lg p-4 max-h-96 overflow-y-auto">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {modules.map((module) => (
                      <label
                        key={module.module_code}
                        className="flex items-start gap-3 p-3 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={planFormData.selectedModules.includes(module.module_code)}
                          onChange={() => toggleModule(module.module_code)}
                          className="mt-1 w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                        />
                        <div className="flex-1">
                          <div className="font-medium text-gray-900">{module.module_name}</div>
                          <div className="text-xs text-gray-500">{module.description}</div>
                        </div>
                      </label>
                    ))}
                  </div>
                </div>
                <p className="mt-2 text-xs text-gray-500">
                  {planFormData.selectedModules.length} module(s) sélectionné(s)
                </p>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="plan_active"
                  checked={planFormData.active}
                  onChange={(e) => setPlanFormData({ ...planFormData, active: e.target.checked })}
                  className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                />
                <label htmlFor="plan_active" className="text-sm text-gray-700">
                  Plan actif
                </label>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowPlanModal(false);
                    setEditingPlan(null);
                    resetPlanForm();
                  }}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium"
                >
                  {editingPlan ? 'Mettre à jour' : 'Créer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showHistoryModal && selectedSubscription && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50" onClick={() => setShowHistoryModal(false)}>
          <div className="bg-white rounded-xl shadow-xl max-w-4xl w-full max-h-[90vh] overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="p-6 border-b border-gray-200 bg-gradient-to-r from-blue-50 to-white">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                    <History size={24} className="text-blue-600" />
                    Historique de l'abonnement
                  </h3>
                  <p className="text-gray-600 mt-1">
                    <span className="font-semibold">{selectedSubscription.company_name}</span>
                    {' - '}
                    <span>{selectedSubscription.plan_name}</span>
                  </p>
                </div>
                <button
                  onClick={() => setShowHistoryModal(false)}
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  <X size={24} className="text-gray-500" />
                </button>
              </div>
            </div>

            <div className="p-6 overflow-y-auto max-h-[calc(90vh-120px)]">
              {subscriptionHistory.length > 0 ? (
                <div className="space-y-4">
                  {subscriptionHistory.map((item, index) => (
                    <div
                      key={item.id}
                      className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow"
                    >
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center gap-3">
                          <span className={`px-3 py-1 rounded-full text-sm font-semibold ${getActionColor(item.action)}`}>
                            {getActionLabel(item.action)}
                          </span>
                          <span className="text-gray-500 text-sm">
                            {new Date(item.created_at).toLocaleDateString('fr-FR', {
                              day: 'numeric',
                              month: 'long',
                              year: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </span>
                        </div>
                        {item.creator_name && (
                          <span className="text-sm text-gray-600">
                            Par: <span className="font-medium">{item.creator_name}</span>
                          </span>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-4 text-sm">
                        {item.old_status && item.new_status && (
                          <div>
                            <span className="text-gray-600">Statut:</span>
                            <div className="flex items-center gap-2 mt-1">
                              <span className="text-gray-700">{item.old_status}</span>
                              <span className="text-gray-400">→</span>
                              <span className="font-semibold text-gray-900">{item.new_status}</span>
                            </div>
                          </div>
                        )}

                        {item.old_plan_name && item.new_plan_name && (
                          <div>
                            <span className="text-gray-600">Plan:</span>
                            <div className="flex items-center gap-2 mt-1">
                              <span className="text-gray-700">{item.old_plan_name}</span>
                              <span className="text-gray-400">→</span>
                              <span className="font-semibold text-gray-900">{item.new_plan_name}</span>
                            </div>
                          </div>
                        )}

                        {item.price && (
                          <div>
                            <span className="text-gray-600">Prix:</span>
                            <div className="font-semibold text-gray-900 mt-1">
                              {item.price.toLocaleString()} {getCompanyCurrency(selectedSubscription.company_id)}
                            </div>
                          </div>
                        )}
                      </div>

                      {item.notes && (
                        <div className="mt-3 pt-3 border-t border-gray-200">
                          <span className="text-gray-600 text-sm">Note:</span>
                          <p className="text-gray-700 text-sm mt-1">{item.notes}</p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <History className="mx-auto text-gray-400 mb-3" size={48} />
                  <p className="text-gray-600">Aucun historique disponible</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
