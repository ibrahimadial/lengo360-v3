import { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useCompanyCurrency } from '../../hooks/useCompanyCurrency';
import { useNumberInput } from '../../hooks/useNumberInput';

interface Category {
  id: string;
  name: string;
}

interface Product {
  id: string;
  name: string;
  code: string | null;
  category_id: string | null;
  description: string;
  unit: string;
  cost_price: number;
  unit_price: number;
  tax_rate: number;
  is_active: boolean;
}

interface ProductFormProps {
  type: 'product' | 'service';
  product?: Product | null;
  onClose: () => void;
  onSuccess: () => void;
}

export default function ProductForm({ type, product, onClose, onSuccess }: ProductFormProps) {
  const { currency } = useCompanyCurrency();
  const { handleFocus } = useNumberInput();
  const [categories, setCategories] = useState<Category[]>([]);
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    category_id: '',
    description: '',
    unit: 'unité',
    cost_price: '',
    unit_price: '',
    tax_rate: '18.00',
    is_active: true
  });

  useEffect(() => {
    fetchCategories();
    if (!product) {
      setFormData(prev => ({
        ...prev,
        unit: type === 'service' ? 'heure' : 'unité',
        category_id: ''
      }));
    }
  }, [type]);

  useEffect(() => {
    if (product) {
      const categoryId = type === 'product' ? product.category_id : (product as any).service_category_id;
      setFormData({
        name: product.name,
        code: product.code || '',
        category_id: categoryId || '',
        description: product.description || '',
        unit: product.unit,
        cost_price: product.cost_price.toString(),
        unit_price: product.unit_price.toString(),
        tax_rate: product.tax_rate.toString(),
        is_active: product.is_active
      });
    }
  }, [product, type]);

  const fetchCategories = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (!profile?.company_id) return;

      const tableName = type === 'product' ? 'product_categories' : 'service_categories';
      const { data } = await supabase
        .from(tableName)
        .select('id, name')
        .eq('company_id', profile.company_id)
        .order('name');

      if (data) setCategories(data);
    } catch (error) {
    }
  };

  const calculateMargin = () => {
    const purchase = parseFloat(formData.cost_price) || 0;
    const selling = parseFloat(formData.unit_price) || 0;
    const marginAmount = selling - purchase;
    const marginPercentage = purchase > 0 ? ((marginAmount / purchase) * 100) : 0;
    return { marginAmount, marginPercentage };
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (!profile?.company_id) {
        alert('Vous devez avoir une entreprise associée à votre compte');
        return;
      }

      if (product) {
        const updateData: any = {
          name: formData.name,
          code: formData.code || null,
          description: formData.description,
          unit: formData.unit,
          cost_price: parseFloat(formData.cost_price) || 0,
          unit_price: parseFloat(formData.unit_price) || 0,
          tax_rate: parseFloat(formData.tax_rate),
          is_active: formData.is_active
        };

        if (type === 'product') {
          updateData.category_id = formData.category_id || null;
          updateData.service_category_id = null;
        } else {
          updateData.service_category_id = formData.category_id || null;
          updateData.category_id = null;
        }

        const { error } = await supabase
          .from('products')
          .update(updateData)
          .eq('id', product.id);

        if (error) throw error;
        alert(`${type === 'product' ? 'Produit' : 'Service'} modifié avec succès`);
      } else {
        const insertData: any = {
          company_id: profile.company_id,
          type: type,
          name: formData.name,
          code: formData.code || null,
          description: formData.description,
          unit: formData.unit,
          cost_price: parseFloat(formData.cost_price) || 0,
          unit_price: parseFloat(formData.unit_price) || 0,
          tax_rate: parseFloat(formData.tax_rate),
          is_active: formData.is_active
        };

        if (type === 'product') {
          insertData.category_id = formData.category_id || null;
          insertData.service_category_id = null;
        } else {
          insertData.service_category_id = formData.category_id || null;
          insertData.category_id = null;
        }

        const { error } = await supabase
          .from('products')
          .insert([insertData]);

        if (error) throw error;
        alert(`${type === 'product' ? 'Produit' : 'Service'} ajouté avec succès`);
      }

      await onSuccess();
      onClose();
    } catch (error) {
      alert(`Erreur lors de la création du ${type === 'product' ? 'produit' : 'service'}`);
    }
  };

  const { marginAmount, marginPercentage } = calculateMargin();

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex justify-between items-center">
          <h2 className="text-xl font-bold text-gray-900">
            {product ? 'Modifier' : type === 'product' ? 'Nouveau Produit' : 'Nouveau Service'}
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X size={24} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Nom {type === 'product' ? 'du produit' : 'du service'} *
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Référence / SKU
              </label>
              <input
                type="text"
                value={formData.code}
                onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Ex: PROD-001"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Catégorie
              </label>
              <select
                value={formData.category_id}
                onChange={(e) => setFormData({ ...formData, category_id: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">-- Sans catégorie --</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Unité
              </label>
              <select
                value={formData.unit}
                onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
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
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Statut
              </label>
              <select
                value={formData.is_active ? 'active' : 'inactive'}
                onChange={(e) => setFormData({ ...formData, is_active: e.target.value === 'active' })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="active">Actif</option>
                <option value="inactive">Inactif</option>
              </select>
            </div>
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Description
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              rows={3}
            />
          </div>

          <div className="border-t border-gray-200 pt-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Prix et Marges</h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Prix d'achat / Coût ({currency}) *
                </label>
                <input
                  type="number"
                  value={formData.cost_price}
                  onFocus={handleFocus}
                  onChange={(e) => setFormData({ ...formData, cost_price: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  min="0"
                  step="0.01"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Prix de vente ({currency}) *
                </label>
                <input
                  type="number"
                  value={formData.unit_price}
                  onFocus={handleFocus}
                  onChange={(e) => setFormData({ ...formData, unit_price: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  min="0"
                  step="0.01"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Taux de TVA (%)
                </label>
                <input
                  type="number"
                  value={formData.tax_rate}
                  onFocus={handleFocus}
                  onChange={(e) => setFormData({ ...formData, tax_rate: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  min="0"
                  max="100"
                  step="0.01"
                />
              </div>
            </div>

            <div className="mt-6 bg-gradient-to-r from-green-50 to-blue-50 border border-green-200 rounded-lg p-4">
              <h4 className="font-semibold text-gray-900 mb-3">Calcul de la marge</h4>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-600 mb-1">Marge en montant</p>
                  <p className="text-2xl font-bold text-green-600">
                    {marginAmount.toLocaleString('fr-FR', {
                      minimumFractionDigits: 0,
                      maximumFractionDigits: 0
                    })} {currency}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-600 mb-1">Marge en pourcentage</p>
                  <p className="text-2xl font-bold text-blue-600">
                    {marginPercentage.toFixed(2)} %
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="flex gap-3 justify-end border-t border-gray-200 pt-6">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors"
            >
              Enregistrer
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
