import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { X, Save, Package, DollarSign, TrendingUp, Sparkles, CheckCircle2 } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { useCompanyCurrency } from '../../hooks/useCompanyCurrency';
import { useCompanyModules } from '../../hooks/useCompanyModules';
import { useNumberInput } from '../../hooks/useNumberInput';

interface Product {
  id: string;
  company_id: string;
  type: 'product' | 'service';
  name: string;
  code: string | null;
  description: string | null;
  unit: string;
  cost_price: number;
  unit_price: number;
  tax_rate: number;
  is_active: boolean;
  track_stock: boolean;
  current_stock: number;
  min_stock_level: number;
  category_id?: string | null;
  service_category_id?: string | null;
}

interface Category {
  id: string;
  name: string;
}

interface QuickCreateProductModalProps {
  isOpen: boolean;
  onClose: () => void;
  onProductCreated: (product: Product) => void;
  defaultType?: 'product' | 'service';
}

interface FormData {
  type: 'product' | 'service';
  name: string;
  code: string;
  description: string;
  unit: string;
  cost_price: string;
  unit_price: string;
  tax_rate: string;
  category_id: string;
  is_active: boolean;
}

const VAT_RATES = {
  MOROCCO: 20,
  DEFAULT: 18
} as const;

export default function QuickCreateProductModal({
  isOpen,
  onClose,
  onProductCreated,
  defaultType = 'product'
}: QuickCreateProductModalProps) {
  const { user } = useAuth();
  const { currency } = useCompanyCurrency();
  const { handleFocus } = useNumberInput();
  const { hasProducts, hasServices, loading: modulesLoading } = useCompanyModules();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [categories, setCategories] = useState<Category[]>([]);
  const [defaultVatRate, setDefaultVatRate] = useState(VAT_RATES.DEFAULT);
  const [companyId, setCompanyId] = useState<string | null>(null);

  const modalRef = useRef<HTMLDivElement>(null);
  const firstInputRef = useRef<HTMLInputElement>(null);

  const getInitialFormData = useCallback((type: 'product' | 'service'): FormData => ({
    type,
    name: '',
    code: '',
    description: '',
    unit: type === 'service' ? 'heure' : 'unité',
    cost_price: '',
    unit_price: '',
    tax_rate: defaultVatRate.toFixed(2),
    category_id: '',
    is_active: true
  }), [defaultVatRate]);

  const [formData, setFormData] = useState<FormData>(() => getInitialFormData(defaultType));

  // Déterminer le type disponible selon les modules activés
  const determineAvailableType = useCallback((): 'product' | 'service' => {
    const hasProductModule = hasProducts();
    const hasServiceModule = hasServices();

    if (hasProductModule && !hasServiceModule) return 'product';
    if (hasServiceModule && !hasProductModule) return 'service';

    return defaultType;
  }, [hasProducts, hasServices, defaultType]);

  // Vérifier si on peut afficher le sélecteur de type
  const canShowTypeSelector = useMemo(() => {
    return hasProducts() && hasServices();
  }, [hasProducts, hasServices]);

  // Charger la company_id de l'utilisateur
  useEffect(() => {
    let isMounted = true;

    async function fetchCompanyId() {
      if (!user) {
        setCompanyId(null);
        return;
      }

      try {
        const { data: profile, error } = await supabase
          .from('profiles')
          .select('company_id')
          .eq('id', user.id)
          .maybeSingle();

        if (error) throw error;

        if (isMounted) {
          setCompanyId(profile?.company_id || null);
        }
      } catch (err) {
        if (isMounted) {
          setCompanyId(null);
          setError('Impossible de charger les informations de l\'entreprise.');
        }
      }
    }

    fetchCompanyId();

    return () => {
      isMounted = false;
    };
  }, [user]);

  // Charger le pays de l'entreprise pour la TVA par défaut
  const loadCompanyCountry = useCallback(async () => {
    if (!companyId) return;

    try {
      const { data: companyData, error } = await supabase
        .from('companies')
        .select('country')
        .eq('id', companyId)
        .maybeSingle();

      if (error) throw error;

      if (companyData?.country === 'Maroc') {
        setDefaultVatRate(VAT_RATES.MOROCCO);
      } else {
        setDefaultVatRate(VAT_RATES.DEFAULT);
      }
    } catch (err) {
      setDefaultVatRate(VAT_RATES.DEFAULT);
    }
  }, [companyId]);

  // Charger les catégories selon le type
  const fetchCategories = useCallback(async (type: 'product' | 'service') => {
    if (!companyId) {
      setCategories([]);
      return;
    }

    try {
      const tableName = type === 'product' ? 'product_categories' : 'service_categories';

      const { data, error } = await supabase
        .from(tableName)
        .select('id, name')
        .eq('company_id', companyId)
        .order('name');

      if (error) throw error;

      setCategories(data || []);
    } catch (err) {
      setCategories([]);
      setError(`Impossible de charger les catégories de ${type === 'product' ? 'produits' : 'services'}.`);
    }
  }, [companyId]);

  // Initialiser le formulaire à l'ouverture du modal
  useEffect(() => {
    if (isOpen && companyId && !modulesLoading) {
      const initialType = determineAvailableType();
      setFormData(getInitialFormData(initialType));
      setError('');
      setSuccessMessage('');
      fetchCategories(initialType);
      loadCompanyCountry();

      // Focus sur le premier champ
      setTimeout(() => {
        firstInputRef.current?.focus();
      }, 100);
    }
  }, [isOpen, companyId, modulesLoading, determineAvailableType, getInitialFormData, fetchCategories, loadCompanyCountry]);

  // Recharger les catégories quand le type change
  useEffect(() => {
    if (isOpen && companyId) {
      fetchCategories(formData.type);
    }
  }, [formData.type, isOpen, companyId, fetchCategories]);

  // Gestion de la touche ESC pour fermer le modal
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen && !loading) {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener('keydown', handleEscape);
      document.body.style.overflow = 'hidden';
    }

    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = 'unset';
    };
  }, [isOpen, loading, onClose]);

  // Calcul de la marge avec useMemo pour optimiser
  const marginCalculation = useMemo(() => {
    const purchase = parseFloat(formData.cost_price) || 0;
    const selling = parseFloat(formData.unit_price) || 0;
    const marginAmount = selling - purchase;
    const marginPercentage = purchase > 0 ? ((marginAmount / purchase) * 100) : 0;

    return {
      marginAmount,
      marginPercentage,
      isNegative: marginAmount < 0
    };
  }, [formData.cost_price, formData.unit_price]);

  // Validation du formulaire
  const validateForm = useCallback((): string | null => {
    if (!formData.name.trim()) {
      return 'Le nom est obligatoire.';
    }

    if (formData.name.trim().length > 200) {
      return 'Le nom ne peut pas dépasser 200 caractères.';
    }

    if (formData.code && formData.code.length > 50) {
      return 'La référence ne peut pas dépasser 50 caractères.';
    }

    if (formData.description && formData.description.length > 1000) {
      return 'La description ne peut pas dépasser 1000 caractères.';
    }

    const costPrice = parseFloat(formData.cost_price);
    const unitPrice = parseFloat(formData.unit_price);

    if (isNaN(costPrice) || costPrice < 0) {
      return 'Le prix d\'achat doit être un nombre positif.';
    }

    if (isNaN(unitPrice) || unitPrice < 0) {
      return 'Le prix de vente doit être un nombre positif.';
    }

    if (unitPrice < costPrice) {
      return 'Attention: Le prix de vente est inférieur au prix d\'achat. Voulez-vous continuer?';
    }

    const taxRate = parseFloat(formData.tax_rate);
    if (isNaN(taxRate) || taxRate < 0 || taxRate > 100) {
      return 'Le taux de TVA doit être entre 0 et 100%.';
    }

    return null;
  }, [formData]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validation
    const validationError = validateForm();
    if (validationError) {
      setError(validationError);
      return;
    }

    setLoading(true);
    setError('');
    setSuccessMessage('');

    try {
      if (!companyId) {
        throw new Error('Entreprise non trouvée. Veuillez vous reconnecter.');
      }

      const insertData = {
        company_id: companyId,
        type: formData.type,
        name: formData.name.trim(),
        code: formData.code.trim() || null,
        description: formData.description.trim() || null,
        unit: formData.unit,
        cost_price: parseFloat(formData.cost_price),
        unit_price: parseFloat(formData.unit_price),
        tax_rate: parseFloat(formData.tax_rate),
        is_active: formData.is_active,
        track_stock: formData.type === 'product',
        current_stock: 0,
        min_stock_level: 0,
        category_id: formData.type === 'product' ? (formData.category_id || null) : null,
        service_category_id: formData.type === 'service' ? (formData.category_id || null) : null
      };

      const { data: newProduct, error: insertError } = await supabase
        .from('products')
        .insert([insertData])
        .select()
        .single();

      if (insertError) {
        if (insertError.code === '23505') {
          throw new Error('Cette référence existe déjà. Veuillez utiliser une référence unique.');
        }
        throw insertError;
      }

      // Succès
      setSuccessMessage(`${formData.type === 'product' ? 'Produit' : 'Service'} créé avec succès!`);
      onProductCreated(newProduct as Product);

      // Fermer après un court délai pour montrer le message de succès
      setTimeout(() => {
        onClose();
      }, 1500);

    } catch (err: any) {
      const errorMessage = err.message || 'Une erreur est survenue lors de la création. Veuillez réessayer.';
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[60] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !loading) {
          onClose();
        }
      }}
    >
      <div
        ref={modalRef}
        className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 bg-gradient-to-r from-blue-600 to-blue-700 text-white px-6 py-5 shadow-lg z-10">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-white/20 rounded-xl backdrop-blur-sm">
                <Sparkles size={26} />
              </div>
              <div>
                <h3 id="modal-title" className="text-xl font-bold">Création express</h3>
                <p className="text-sm text-white/90">
                  {canShowTypeSelector
                    ? `Ajouter un nouveau ${formData.type === 'product' ? 'produit' : 'service'} au catalogue`
                    : hasProducts()
                      ? 'Ajouter un nouveau produit au catalogue'
                      : 'Ajouter un nouveau service au catalogue'
                  }
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="p-2 hover:bg-white/20 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              aria-label="Fermer le modal"
            >
              <X size={22} />
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6 overflow-y-auto max-h-[calc(90vh-88px)]">
          {successMessage && (
            <div className="p-4 bg-green-50 border-l-4 border-green-500 rounded-lg text-green-700 text-sm flex items-center gap-2 animate-pulse">
              <CheckCircle2 size={20} />
              <span><strong>Succès :</strong> {successMessage}</span>
            </div>
          )}

          {error && (
            <div className="p-4 bg-red-50 border-l-4 border-red-500 rounded-lg text-red-700 text-sm">
              <strong>Erreur :</strong> {error}
            </div>
          )}

          <div className="bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-200 rounded-xl p-5">
            <h4 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
              <Package className="text-primary" size={20} />
              Informations générales
            </h4>

            <div className="grid md:grid-cols-2 gap-4">
              {canShowTypeSelector && (
                <div>
                  <label htmlFor="product-type" className="block text-sm font-semibold text-gray-700 mb-2">
                    Type *
                  </label>
                  <select
                    id="product-type"
                    required
                    value={formData.type}
                    onChange={(e) => {
                      const newType = e.target.value as 'product' | 'service';
                      setFormData({
                        ...formData,
                        type: newType,
                        category_id: '',
                        unit: newType === 'service' ? 'heure' : 'unité'
                      });
                    }}
                    disabled={loading}
                    className="w-full px-4 py-2.5 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    aria-label="Type de produit ou service"
                  >
                    <option value="product">Produit</option>
                    <option value="service">Service</option>
                  </select>
                </div>
              )}

              {!canShowTypeSelector && (
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Type
                  </label>
                  <div className="px-4 py-2.5 bg-gray-100 border-2 border-gray-300 rounded-lg text-gray-700 font-medium">
                    {hasProducts() ? 'Produit' : 'Service'}
                  </div>
                </div>
              )}

              <div>
                <label htmlFor="product-code" className="block text-sm font-semibold text-gray-700 mb-2">
                  Référence / SKU
                </label>
                <input
                  id="product-code"
                  type="text"
                  value={formData.code}
                  onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                  disabled={loading}
                  maxLength={50}
                  className="w-full px-4 py-2.5 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  placeholder="Ex: PROD-001 ou SRV-123"
                  aria-label="Référence ou SKU du produit"
                />
              </div>

              <div className={canShowTypeSelector ? 'md:col-span-2' : ''}>
                <label htmlFor="product-name" className="block text-sm font-semibold text-gray-700 mb-2">
                  Nom {formData.type === 'product' ? 'du produit' : 'du service'} *
                </label>
                <input
                  id="product-name"
                  ref={firstInputRef}
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  disabled={loading}
                  maxLength={200}
                  className="w-full px-4 py-2.5 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  placeholder={formData.type === 'product' ? 'Ex: Ordinateur portable HP EliteBook' : 'Ex: Consultation juridique personnalisée'}
                  aria-label={`Nom ${formData.type === 'product' ? 'du produit' : 'du service'}`}
                  aria-required="true"
                />
              </div>

              <div className="md:col-span-2">
                <label htmlFor="product-description" className="block text-sm font-semibold text-gray-700 mb-2">
                  Description
                </label>
                <textarea
                  id="product-description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  disabled={loading}
                  maxLength={1000}
                  rows={3}
                  className="w-full px-4 py-2.5 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition-all resize-none disabled:opacity-50 disabled:cursor-not-allowed"
                  placeholder={`Décrivez brièvement ce ${formData.type === 'product' ? 'produit' : 'service'}...`}
                  aria-label="Description du produit ou service"
                />
                <p className="text-xs text-gray-500 mt-1">{formData.description.length}/1000 caractères</p>
              </div>

              <div>
                <label htmlFor="product-category" className="block text-sm font-semibold text-gray-700 mb-2">
                  Catégorie
                </label>
                <select
                  id="product-category"
                  value={formData.category_id}
                  onChange={(e) => setFormData({ ...formData, category_id: e.target.value })}
                  disabled={loading}
                  className="w-full px-4 py-2.5 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  aria-label="Catégorie du produit ou service"
                >
                  <option value="">-- Sans catégorie --</option>
                  {categories.map(cat => (
                    <option key={cat.id} value={cat.id}>{cat.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="product-unit" className="block text-sm font-semibold text-gray-700 mb-2">
                  Unité de mesure
                </label>
                <select
                  id="product-unit"
                  value={formData.unit}
                  onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                  disabled={loading}
                  className="w-full px-4 py-2.5 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  aria-label="Unité de mesure"
                >
                  <option value="unité">Unité</option>
                  <option value="pièce">Pièce</option>
                  <option value="kg">Kilogramme</option>
                  <option value="litre">Litre</option>
                  <option value="mètre">Mètre</option>
                  <option value="heure">Heure</option>
                  <option value="jour">Jour</option>
                  <option value="forfait">Forfait</option>
                </select>
              </div>

              <div>
                <label htmlFor="product-status" className="block text-sm font-semibold text-gray-700 mb-2">
                  Statut
                </label>
                <select
                  id="product-status"
                  value={formData.is_active ? 'active' : 'inactive'}
                  onChange={(e) => setFormData({ ...formData, is_active: e.target.value === 'active' })}
                  disabled={loading}
                  className="w-full px-4 py-2.5 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  aria-label="Statut du produit"
                >
                  <option value="active">Actif</option>
                  <option value="inactive">Inactif</option>
                </select>
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-br from-green-50 to-emerald-50 border border-green-200 rounded-xl p-5">
            <h4 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
              <DollarSign className="text-green-600" size={20} />
              Tarification et marges
            </h4>

            <div className="grid md:grid-cols-3 gap-4 mb-5">
              <div>
                <label htmlFor="cost-price" className="block text-sm font-semibold text-gray-700 mb-2">
                  Prix d'achat / Coût ({currency}) *
                </label>
                <input
                  id="cost-price"
                  type="number"
                  required
                  min="0"
                  step="0.01"
                  value={formData.cost_price}
                  onFocus={handleFocus}
                  onChange={(e) => setFormData({ ...formData, cost_price: e.target.value })}
                  disabled={loading}
                  className="w-full px-4 py-2.5 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500/30 focus:border-green-500 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  placeholder="0.00"
                  aria-label="Prix d'achat ou coût"
                  aria-required="true"
                />
              </div>

              <div>
                <label htmlFor="unit-price" className="block text-sm font-semibold text-gray-700 mb-2">
                  Prix de vente ({currency}) *
                </label>
                <input
                  id="unit-price"
                  type="number"
                  required
                  min="0"
                  step="0.01"
                  value={formData.unit_price}
                  onFocus={handleFocus}
                  onChange={(e) => setFormData({ ...formData, unit_price: e.target.value })}
                  disabled={loading}
                  className="w-full px-4 py-2.5 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500/30 focus:border-green-500 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  placeholder="0.00"
                  aria-label="Prix de vente"
                  aria-required="true"
                />
              </div>

              <div>
                <label htmlFor="tax-rate" className="block text-sm font-semibold text-gray-700 mb-2">
                  Taux de TVA (%)
                </label>
                <input
                  id="tax-rate"
                  type="number"
                  min="0"
                  max="100"
                  step="0.01"
                  value={formData.tax_rate}
                  onFocus={handleFocus}
                  onChange={(e) => setFormData({ ...formData, tax_rate: e.target.value })}
                  disabled={loading}
                  className="w-full px-4 py-2.5 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500/30 focus:border-green-500 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  placeholder="18.00"
                  aria-label="Taux de TVA"
                />
              </div>
            </div>

            <div className={`bg-gradient-to-r ${marginCalculation.isNegative ? 'from-red-100 to-orange-100 border-red-300' : 'from-green-100 to-blue-100 border-green-300'} border-2 rounded-xl p-5`}>
              <div className="flex items-center gap-2 mb-3">
                <TrendingUp className={marginCalculation.isNegative ? 'text-red-700' : 'text-green-700'} size={20} />
                <h5 className="font-bold text-gray-900">Calcul de la marge</h5>
                {marginCalculation.isNegative && (
                  <span className="text-xs bg-red-500 text-white px-2 py-1 rounded-full">Attention: Marge négative!</span>
                )}
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-white/70 rounded-lg p-4">
                  <p className="text-sm text-gray-600 mb-1 font-medium">Marge en montant</p>
                  <p className={`text-2xl font-bold ${marginCalculation.isNegative ? 'text-red-600' : 'text-green-600'}`}>
                    {marginCalculation.marginAmount.toLocaleString('fr-FR', {
                      minimumFractionDigits: 0,
                      maximumFractionDigits: 0
                    })} {currency}
                  </p>
                </div>
                <div className="bg-white/70 rounded-lg p-4">
                  <p className="text-sm text-gray-600 mb-1 font-medium">Marge en pourcentage</p>
                  <p className={`text-2xl font-bold ${marginCalculation.isNegative ? 'text-red-600' : 'text-blue-600'}`}>
                    {marginCalculation.marginPercentage.toFixed(2)} %
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="flex gap-3 pt-2 border-t border-gray-200">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="flex-1 px-6 py-3 border-2 border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-all font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
              aria-label="Annuler la création"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={loading || !companyId}
              className="flex-1 flex items-center justify-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl hover:shadow-lg hover:from-blue-700 hover:to-blue-800 transition-all font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
              aria-label={loading ? 'Création en cours' : 'Créer le produit ou service'}
            >
              {loading ? (
                <>
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  Création en cours...
                </>
              ) : (
                <>
                  <Save size={20} />
                  Créer et utiliser
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
