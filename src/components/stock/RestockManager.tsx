import { useState, useEffect } from 'react';
import { AlertTriangle, Package, TrendingDown } from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface StockLevel {
  id: string;
  product_id: string;
  warehouse_id: string;
  quantity: number;
  min_quantity: number;
  reorder_point: number;
  reorder_quantity: number;
  products?: { name: string; selling_price: number };
  warehouses?: { name: string };
}

export default function RestockManager() {
  const [stockLevels, setStockLevels] = useState<StockLevel[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'critical' | 'low'>('all');

  useEffect(() => {
    fetchStockLevels();
  }, []);

  const fetchStockLevels = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (!profile?.company_id) return;

      const { data, error } = await supabase
        .from('stock_levels')
        .select(`
          *,
          products(name, selling_price),
          warehouses(name)
        `)
        .eq('company_id', profile.company_id)
        .order('quantity', { ascending: true });

      if (error) throw error;
      setStockLevels(data || []);
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  const updateStockLevel = async (id: string, updates: Partial<StockLevel>) => {
    try {
      const { error } = await supabase
        .from('stock_levels')
        .update({
          ...updates,
          updated_at: new Date().toISOString()
        })
        .eq('id', id);

      if (error) throw error;
      await fetchStockLevels();
    } catch (error: any) {
      alert(error.message || 'Erreur lors de la mise à jour');
    }
  };

  const getStockStatus = (level: StockLevel) => {
    if (level.quantity === 0) return 'critical';
    if (level.quantity <= level.min_quantity) return 'critical';
    if (level.quantity <= level.reorder_point) return 'low';
    return 'ok';
  };

  const filteredStockLevels = stockLevels.filter(level => {
    const status = getStockStatus(level);
    if (filter === 'all') return true;
    return status === filter;
  });

  const criticalCount = stockLevels.filter(l => getStockStatus(l) === 'critical').length;
  const lowCount = stockLevels.filter(l => getStockStatus(l) === 'low').length;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">Chargement...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Réapprovisionnement</h2>
        <p className="text-gray-600 mt-1">Gérez les niveaux de stock et les alertes</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center">
              <AlertTriangle className="text-red-600" size={24} />
            </div>
          </div>
          <div>
            <p className="text-sm text-gray-600 mb-1">Stock Critique</p>
            <p className="text-3xl font-bold text-gray-900">{criticalCount}</p>
            <p className="text-xs text-gray-500 mt-2">Produits à réapprovisionner</p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
              <TrendingDown className="text-orange-600" size={24} />
            </div>
          </div>
          <div>
            <p className="text-sm text-gray-600 mb-1">Stock Faible</p>
            <p className="text-3xl font-bold text-gray-900">{lowCount}</p>
            <p className="text-xs text-gray-500 mt-2">Sous le point de commande</p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
              <Package className="text-green-600" size={24} />
            </div>
          </div>
          <div>
            <p className="text-sm text-gray-600 mb-1">Total Produits</p>
            <p className="text-3xl font-bold text-gray-900">{stockLevels.length}</p>
            <p className="text-xs text-gray-500 mt-2">En gestion de stock</p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <div className="flex gap-2 mb-6">
          <button
            onClick={() => setFilter('all')}
            className={`px-4 py-2 rounded-lg transition-colors ${
              filter === 'all'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Tous
          </button>
          <button
            onClick={() => setFilter('critical')}
            className={`px-4 py-2 rounded-lg transition-colors ${
              filter === 'critical'
                ? 'bg-red-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Critique ({criticalCount})
          </button>
          <button
            onClick={() => setFilter('low')}
            className={`px-4 py-2 rounded-lg transition-colors ${
              filter === 'low'
                ? 'bg-orange-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Faible ({lowCount})
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left py-3 px-4 font-semibold text-gray-700">Statut</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-700">Produit</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-700">Entrepôt</th>
                <th className="text-right py-3 px-4 font-semibold text-gray-700">Stock actuel</th>
                <th className="text-right py-3 px-4 font-semibold text-gray-700">Stock min</th>
                <th className="text-right py-3 px-4 font-semibold text-gray-700">Point de commande</th>
                <th className="text-right py-3 px-4 font-semibold text-gray-700">Qté à commander</th>
                <th className="text-center py-3 px-4 font-semibold text-gray-700">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredStockLevels.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-8 text-gray-500">
                    Aucun produit trouvé
                  </td>
                </tr>
              ) : (
                filteredStockLevels.map((level) => {
                  const status = getStockStatus(level);
                  return (
                    <tr key={level.id} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex px-2 py-1 text-xs rounded-full ${
                            status === 'critical'
                              ? 'bg-red-100 text-red-700'
                              : status === 'low'
                              ? 'bg-orange-100 text-orange-700'
                              : 'bg-green-100 text-green-700'
                          }`}
                        >
                          {status === 'critical' ? 'Critique' : status === 'low' ? 'Faible' : 'OK'}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span className="text-sm font-medium text-gray-900">
                          {level.products?.name}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span className="text-sm text-gray-600">{level.warehouses?.name}</span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <span className={`text-sm font-medium ${
                          status === 'critical' ? 'text-red-600' :
                          status === 'low' ? 'text-orange-600' :
                          'text-gray-900'
                        }`}>
                          {level.quantity}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <input
                          type="number"
                          value={level.min_quantity}
                          onChange={(e) => updateStockLevel(level.id, { min_quantity: parseFloat(e.target.value) || 0 })}
                          className="w-20 px-2 py-1 text-sm border border-gray-300 rounded text-right"
                          min="0"
                        />
                      </td>
                      <td className="py-3 px-4 text-right">
                        <input
                          type="number"
                          value={level.reorder_point}
                          onChange={(e) => updateStockLevel(level.id, { reorder_point: parseFloat(e.target.value) || 0 })}
                          className="w-20 px-2 py-1 text-sm border border-gray-300 rounded text-right"
                          min="0"
                        />
                      </td>
                      <td className="py-3 px-4 text-right">
                        <input
                          type="number"
                          value={level.reorder_quantity}
                          onChange={(e) => updateStockLevel(level.id, { reorder_quantity: parseFloat(e.target.value) || 0 })}
                          className="w-20 px-2 py-1 text-sm border border-gray-300 rounded text-right"
                          min="0"
                        />
                      </td>
                      <td className="py-3 px-4 text-center">
                        {(status === 'critical' || status === 'low') && (
                          <button
                            className="px-3 py-1 bg-blue-600 text-white text-xs rounded hover:bg-blue-700"
                          >
                            Commander
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
