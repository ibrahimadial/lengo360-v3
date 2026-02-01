import { useState, useEffect } from 'react';
import { Plus, Package, Briefcase } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useCompanyCurrency } from '../../hooks/useCompanyCurrency';
import ProductForm from './ProductForm';
import ProductList from './ProductList';

interface Product {
  id: string;
  type: 'product' | 'service';
  name: string;
  code: string | null;
  description: string;
  unit: string;
  cost_price: number;
  unit_price: number;
  margin_amount: number;
  margin_percentage: number;
  tax_rate: number;
  is_active: boolean;
}

interface ProductManagerProps {
  view: 'products' | 'services';
}

export default function ProductManager({ view }: ProductManagerProps) {
  const { currency } = useCompanyCurrency();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [stats, setStats] = useState({
    totalProducts: 0,
    averageMargin: 0,
    totalValue: 0
  });

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (!profile?.company_id) return;

      const { data } = await supabase
        .from('products')
        .select('*')
        .eq('company_id', profile.company_id)
        .order('created_at', { ascending: false });

      if (data) {
        const productsWithMargins = data.map(product => {
          const margin_amount = product.unit_price - product.cost_price;
          const margin_percentage = product.cost_price > 0
            ? (margin_amount / product.cost_price) * 100
            : 0;
          return {
            ...product,
            margin_amount,
            margin_percentage
          };
        });
        setProducts(productsWithMargins);
        calculateStats(productsWithMargins);
      }
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  const calculateStats = (data: Product[]) => {
    const filtered = data.filter(p => p.type === view.slice(0, -1) as 'product' | 'service' && p.is_active);
    const totalProducts = filtered.length;
    const averageMargin = totalProducts > 0
      ? filtered.reduce((sum, p) => sum + p.margin_percentage, 0) / totalProducts
      : 0;
    const totalValue = filtered.reduce((sum, p) => sum + p.unit_price, 0);

    setStats({ totalProducts, averageMargin, totalValue });
  };

  useEffect(() => {
    if (products.length > 0) {
      calculateStats(products);
    }
  }, [view, products]);

  const handleEdit = (product: Product) => {
    setEditingProduct(product);
    setShowForm(true);
  };

  const handleToggleStatus = async (product: Product) => {
    const newStatus = !product.is_active;
    const type = product.type;

    if (!confirm(`Voulez-vous ${newStatus ? 'activer' : 'désactiver'} ce ${type === 'product' ? 'produit' : 'service'} ?`)) {
      return;
    }

    try {
      const { error } = await supabase
        .from('products')
        .update({ is_active: newStatus })
        .eq('id', product.id);

      if (error) throw error;

      alert(`${type === 'product' ? 'Produit' : 'Service'} ${newStatus ? 'activé' : 'désactivé'} avec succès`);
      await fetchProducts();
    } catch (error) {
      alert('Erreur lors de la mise à jour du statut');
    }
  };

  const handleDelete = async (product: Product) => {
    if (!confirm(`Êtes-vous sûr de vouloir supprimer "${product.name}" ?\n\nCette action est irréversible.`)) {
      return;
    }

    try {
      const { error } = await supabase
        .from('products')
        .delete()
        .eq('id', product.id);

      if (error) throw error;

      alert(`${type === 'product' ? 'Produit' : 'Service'} supprimé avec succès`);
      await fetchProducts();
    } catch (error) {
      alert('Erreur lors de la suppression');
    }
  };

  const handleCloseForm = () => {
    setShowForm(false);
    setEditingProduct(null);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">Chargement...</div>
      </div>
    );
  }

  const isProducts = view === 'products';
  const type = isProducts ? 'product' : 'service';
  const Icon = isProducts ? Package : Briefcase;
  const label = isProducts ? 'Produits' : 'Services';

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">{label}</h2>
          <p className="text-gray-600 mt-1">
            Gestion des {label.toLowerCase()} avec calcul automatique des marges
          </p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
        >
          <Plus size={20} />
          {isProducts ? 'Nouveau produit' : 'Nouveau service'}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <Icon className="text-blue-600" size={32} />
          </div>
          <h3 className="text-2xl font-bold text-gray-900">{stats.totalProducts}</h3>
          <p className="text-sm text-gray-600 mt-1">
            {label} actifs
          </p>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center">
              <span className="text-green-600 text-lg font-bold">%</span>
            </div>
          </div>
          <h3 className="text-2xl font-bold text-gray-900">
            {stats.averageMargin.toFixed(2)}%
          </h3>
          <p className="text-sm text-gray-600 mt-1">Marge moyenne</p>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="w-8 h-8 rounded-full bg-orange-100 flex items-center justify-center">
              <span className="text-orange-600 text-lg font-bold">{currency}</span>
            </div>
          </div>
          <h3 className="text-2xl font-bold text-gray-900">
            {stats.totalValue.toLocaleString('fr-FR', {
              minimumFractionDigits: 0,
              maximumFractionDigits: 0
            })}
          </h3>
          <p className="text-sm text-gray-600 mt-1">Valeur totale</p>
        </div>
      </div>

      <ProductList
        products={products}
        type={type}
        onEdit={handleEdit}
        onToggleStatus={handleToggleStatus}
        onDelete={handleDelete}
      />

      {showForm && (
        <ProductForm
          type={type}
          product={editingProduct}
          onClose={handleCloseForm}
          onSuccess={fetchProducts}
        />
      )}
    </div>
  );
}
