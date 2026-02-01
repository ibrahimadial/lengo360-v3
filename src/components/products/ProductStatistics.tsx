import { useState, useEffect } from 'react';
import { Package, TrendingUp, DollarSign, AlertCircle, BarChart3 } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useCompanyCurrency } from '../../hooks/useCompanyCurrency';

interface ProductStats {
  totalProducts: number;
  activeProducts: number;
  inactiveProducts: number;
  totalValue: number;
  averageMargin: number;
  topProducts: Array<{
    name: string;
    quantity: number;
    revenue: number;
  }>;
  categoryDistribution: Array<{
    category: string;
    count: number;
  }>;
}

export default function ProductStatistics() {
  const { currency } = useCompanyCurrency();
  const [stats, setStats] = useState<ProductStats>({
    totalProducts: 0,
    activeProducts: 0,
    inactiveProducts: 0,
    totalValue: 0,
    averageMargin: 0,
    topProducts: [],
    categoryDistribution: []
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStatistics();
  }, []);

  const fetchStatistics = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (!profile?.company_id) return;

      const { data: products } = await supabase
        .from('products')
        .select('*, category_id, product_categories(name)')
        .eq('company_id', profile.company_id)
        .eq('type', 'product');

      if (products) {
        const active = products.filter(p => p.is_active === true).length;
        const inactive = products.filter(p => p.is_active === false).length;

        const totalValue = products.reduce((sum, p) => sum + (p.unit_price || 0), 0);

        const margins = products.map(p => {
          const purchase = p.cost_price || 0;
          const selling = p.unit_price || 0;
          return purchase > 0 ? ((selling - purchase) / purchase) * 100 : 0;
        });
        const averageMargin = margins.length > 0
          ? margins.reduce((sum, m) => sum + m, 0) / margins.length
          : 0;

        const { data: invoiceItems } = await supabase
          .from('invoice_items')
          .select('product_id, quantity, unit_price, invoices!inner(company_id)')
          .eq('invoices.company_id', profile.company_id);

        const productRevenue = new Map<string, { name: string; quantity: number; revenue: number }>();

        if (invoiceItems) {
          invoiceItems.forEach(item => {
            if (item.product_id) {
              const product = products.find(p => p.id === item.product_id);
              if (product) {
                const existing = productRevenue.get(item.product_id);
                const revenue = item.quantity * item.unit_price;
                if (existing) {
                  existing.quantity += item.quantity;
                  existing.revenue += revenue;
                } else {
                  productRevenue.set(item.product_id, {
                    name: product.name,
                    quantity: item.quantity,
                    revenue: revenue
                  });
                }
              }
            }
          });
        }

        const topProducts = Array.from(productRevenue.values())
          .sort((a, b) => b.revenue - a.revenue)
          .slice(0, 5);

        const categoryMap = new Map<string, number>();
        products.forEach(product => {
          const categoryName = product.product_categories?.name || 'Sans catégorie';
          categoryMap.set(categoryName, (categoryMap.get(categoryName) || 0) + 1);
        });

        const categoryDistribution = Array.from(categoryMap.entries())
          .map(([category, count]) => ({ category, count }))
          .sort((a, b) => b.count - a.count);

        setStats({
          totalProducts: products.length,
          activeProducts: active,
          inactiveProducts: inactive,
          totalValue,
          averageMargin,
          topProducts,
          categoryDistribution
        });
      }
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">Chargement des statistiques...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Statistiques des Produits</h2>
        <p className="text-gray-600 mt-1">Analyse et performance de vos produits</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
              <Package className="text-blue-600" size={24} />
            </div>
          </div>
          <div>
            <p className="text-sm text-gray-600 mb-1">Total Produits</p>
            <p className="text-3xl font-bold text-gray-900">{stats.totalProducts}</p>
            <p className="text-xs text-gray-500 mt-2">
              {stats.activeProducts} actifs, {stats.inactiveProducts} inactifs
            </p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
              <DollarSign className="text-green-600" size={24} />
            </div>
          </div>
          <div>
            <p className="text-sm text-gray-600 mb-1">Valeur Totale</p>
            <p className="text-3xl font-bold text-gray-900">
              {stats.totalValue.toLocaleString('fr-FR')} {currency}
            </p>
            <p className="text-xs text-gray-500 mt-2">Prix de vente cumulés</p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
              <TrendingUp className="text-purple-600" size={24} />
            </div>
          </div>
          <div>
            <p className="text-sm text-gray-600 mb-1">Marge Moyenne</p>
            <p className="text-3xl font-bold text-gray-900">
              {stats.averageMargin.toFixed(1)}%
            </p>
            <p className="text-xs text-gray-500 mt-2">Sur l'ensemble des produits</p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
              <BarChart3 className="text-orange-600" size={24} />
            </div>
          </div>
          <div>
            <p className="text-sm text-gray-600 mb-1">Catégories</p>
            <p className="text-3xl font-bold text-gray-900">
              {stats.categoryDistribution.length}
            </p>
            <p className="text-xs text-gray-500 mt-2">Catégories actives</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <TrendingUp className="text-blue-600" size={20} />
            Top 5 Produits (Chiffre d'affaires)
          </h3>
          {stats.topProducts.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <AlertCircle className="mx-auto mb-2" size={48} />
              <p>Aucune vente enregistrée</p>
            </div>
          ) : (
            <div className="space-y-4">
              {stats.topProducts.map((product, index) => (
                <div key={index} className="flex items-center justify-between pb-3 border-b border-gray-100 last:border-0">
                  <div className="flex-1">
                    <p className="font-medium text-gray-900">{product.name}</p>
                    <p className="text-xs text-gray-500">
                      {product.quantity} unité(s) vendues
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-green-600">
                      {product.revenue.toLocaleString('fr-FR')} {currency}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <Package className="text-blue-600" size={20} />
            Répartition par Catégories
          </h3>
          {stats.categoryDistribution.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <AlertCircle className="mx-auto mb-2" size={48} />
              <p>Aucune catégorie définie</p>
            </div>
          ) : (
            <div className="space-y-3">
              {stats.categoryDistribution.map((item, index) => {
                const percentage = (item.count / stats.totalProducts) * 100;
                return (
                  <div key={index}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-medium text-gray-700">
                        {item.category}
                      </span>
                      <span className="text-sm text-gray-600">
                        {item.count} produit{item.count > 1 ? 's' : ''}
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-blue-600 h-2 rounded-full transition-all"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
