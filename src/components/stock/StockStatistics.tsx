import { useState, useEffect } from 'react';
import { Package, Warehouse, TrendingUp, DollarSign, BarChart3, AlertCircle } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useCompanyCurrency } from '../../hooks/useCompanyCurrency';

interface StockStats {
  totalProducts: number;
  totalWarehouses: number;
  totalStockValue: number;
  totalMovements: number;
  warehouseStats: Array<{
    name: string;
    productCount: number;
    totalValue: number;
  }>;
  topProducts: Array<{
    name: string;
    quantity: number;
    value: number;
  }>;
  recentMovements: {
    in: number;
    out: number;
    transfer: number;
  };
}

export default function StockStatistics() {
  const { currency } = useCompanyCurrency();
  const [stats, setStats] = useState<StockStats>({
    totalProducts: 0,
    totalWarehouses: 0,
    totalStockValue: 0,
    totalMovements: 0,
    warehouseStats: [],
    topProducts: [],
    recentMovements: { in: 0, out: 0, transfer: 0 }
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

      const [stockLevelsRes, warehousesRes, movementsRes, productsRes] = await Promise.all([
        supabase
          .from('stock_levels')
          .select('*, products(name, selling_price), warehouses(name)')
          .eq('company_id', profile.company_id),
        supabase
          .from('warehouses')
          .select('*')
          .eq('company_id', profile.company_id),
        supabase
          .from('stock_movements')
          .select('movement_type')
          .eq('company_id', profile.company_id)
          .gte('created_at', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()),
        supabase
          .from('products')
          .select('*')
          .eq('company_id', profile.company_id)
          .eq('type', 'product')
      ]);

      const stockLevels = stockLevelsRes.data || [];
      const warehouses = warehousesRes.data || [];
      const movements = movementsRes.data || [];
      const products = productsRes.data || [];

      const totalStockValue = stockLevels.reduce((sum, level) => {
        return sum + (level.quantity * (level.products?.selling_price || 0));
      }, 0);

      const warehouseMap = new Map<string, { productCount: number; totalValue: number }>();
      stockLevels.forEach(level => {
        const warehouseName = level.warehouses?.name || 'Sans entrepôt';
        const existing = warehouseMap.get(warehouseName);
        const value = level.quantity * (level.products?.selling_price || 0);

        if (existing) {
          existing.productCount += 1;
          existing.totalValue += value;
        } else {
          warehouseMap.set(warehouseName, { productCount: 1, totalValue: value });
        }
      });

      const warehouseStats = Array.from(warehouseMap.entries())
        .map(([name, stats]) => ({ name, ...stats }))
        .sort((a, b) => b.totalValue - a.totalValue);

      const topProducts = stockLevels
        .map(level => ({
          name: level.products?.name || 'Sans nom',
          quantity: level.quantity,
          value: level.quantity * (level.products?.selling_price || 0)
        }))
        .sort((a, b) => b.value - a.value)
        .slice(0, 5);

      const recentMovements = {
        in: movements.filter(m => m.movement_type === 'in').length,
        out: movements.filter(m => m.movement_type === 'out').length,
        transfer: movements.filter(m => m.movement_type === 'transfer').length
      };

      setStats({
        totalProducts: products.length,
        totalWarehouses: warehouses.length,
        totalStockValue,
        totalMovements: movements.length,
        warehouseStats,
        topProducts,
        recentMovements
      });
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
        <h2 className="text-2xl font-bold text-gray-900">Statistiques de Stock</h2>
        <p className="text-gray-600 mt-1">Vue d'ensemble de votre gestion de stock</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
              <Package className="text-blue-600" size={24} />
            </div>
          </div>
          <div>
            <p className="text-sm text-gray-600 mb-1">Produits en Stock</p>
            <p className="text-3xl font-bold text-gray-900">{stats.totalProducts}</p>
            <p className="text-xs text-gray-500 mt-2">Références actives</p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
              <Warehouse className="text-purple-600" size={24} />
            </div>
          </div>
          <div>
            <p className="text-sm text-gray-600 mb-1">Entrepôts</p>
            <p className="text-3xl font-bold text-gray-900">{stats.totalWarehouses}</p>
            <p className="text-xs text-gray-500 mt-2">Sites de stockage</p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
              <DollarSign className="text-green-600" size={24} />
            </div>
          </div>
          <div>
            <p className="text-sm text-gray-600 mb-1">Valeur du Stock</p>
            <p className="text-3xl font-bold text-gray-900">
              {(stats.totalStockValue / 1000000).toFixed(1)}M
            </p>
            <p className="text-xs text-gray-500 mt-2">
              {stats.totalStockValue.toLocaleString('fr-FR')} {currency}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
              <TrendingUp className="text-orange-600" size={24} />
            </div>
          </div>
          <div>
            <p className="text-sm text-gray-600 mb-1">Mouvements (30j)</p>
            <p className="text-3xl font-bold text-gray-900">{stats.totalMovements}</p>
            <p className="text-xs text-gray-500 mt-2">Entrées/Sorties</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <BarChart3 className="text-blue-600" size={20} />
            Mouvements Récents (30 derniers jours)
          </h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                  <TrendingUp className="text-green-600" size={20} />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-900">Entrées</p>
                  <p className="text-xs text-gray-500">Approvisionnements</p>
                </div>
              </div>
              <p className="text-2xl font-bold text-green-600">
                {stats.recentMovements.in}
              </p>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center">
                  <TrendingUp className="text-red-600 rotate-180" size={20} />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-900">Sorties</p>
                  <p className="text-xs text-gray-500">Ventes et consommations</p>
                </div>
              </div>
              <p className="text-2xl font-bold text-red-600">
                {stats.recentMovements.out}
              </p>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                  <TrendingUp className="text-blue-600 rotate-90" size={20} />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-900">Transferts</p>
                  <p className="text-xs text-gray-500">Entre entrepôts</p>
                </div>
              </div>
              <p className="text-2xl font-bold text-blue-600">
                {stats.recentMovements.transfer}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <Warehouse className="text-blue-600" size={20} />
            Stock par Entrepôt
          </h3>
          {stats.warehouseStats.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <AlertCircle className="mx-auto mb-2" size={48} />
              <p>Aucun entrepôt configuré</p>
            </div>
          ) : (
            <div className="space-y-4">
              {stats.warehouseStats.map((warehouse, index) => (
                <div key={index} className="flex items-center justify-between pb-3 border-b border-gray-100 last:border-0">
                  <div>
                    <p className="font-medium text-gray-900">{warehouse.name}</p>
                    <p className="text-xs text-gray-500">
                      {warehouse.productCount} produit{warehouse.productCount > 1 ? 's' : ''}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-blue-600">
                      {(warehouse.totalValue / 1000000).toFixed(2)}M {currency}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6 lg:col-span-2">
          <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <Package className="text-blue-600" size={20} />
            Top 5 Produits (par valeur en stock)
          </h3>
          {stats.topProducts.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <AlertCircle className="mx-auto mb-2" size={48} />
              <p>Aucun produit en stock</p>
            </div>
          ) : (
            <div className="space-y-4">
              {stats.topProducts.map((product, index) => (
                <div key={index} className="flex items-center justify-between pb-3 border-b border-gray-100 last:border-0">
                  <div className="flex-1">
                    <p className="font-medium text-gray-900">{product.name}</p>
                    <p className="text-xs text-gray-500">
                      Quantité: {product.quantity}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-green-600">
                      {product.value.toLocaleString('fr-FR')} {currency}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
