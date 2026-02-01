import { useState, useEffect } from 'react';
import { ArrowDownCircle, ArrowRightCircle, ArrowUpCircle, Eye, Plus, RefreshCw, Search } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useCompanyCurrency } from '../../hooks/useCompanyCurrency';

interface Movement {
  id: string;
  product_id: string;
  warehouse_id: string;
  movement_type: string;
  quantity: number;
  unit_cost: number;
  reference: string;
  from_warehouse_id: string | null;
  to_warehouse_id: string | null;
  notes: string;
  created_at: string;
  products?: { name: string };
  warehouses?: { name: string };
  from_warehouse?: { name: string };
  to_warehouse?: { name: string };
}

interface Product {
  id: string;
  name: string;
}

interface Warehouse {
  id: string;
  name: string;
}

export default function StockMovements() {
  const { currency } = useCompanyCurrency();
  const [movements, setMovements] = useState<Movement[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<string>('all');
  const [formData, setFormData] = useState({
    product_id: '',
    warehouse_id: '',
    movement_type: 'in',
    quantity: 0,
    unit_cost: 0,
    reference: '',
    from_warehouse_id: '',
    to_warehouse_id: '',
    notes: ''
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (!profile?.company_id) return;

      const [movementsRes, productsRes, warehousesRes] = await Promise.all([
        supabase
          .from('stock_movements')
          .select(`
            *,
            products(name),
            warehouses:warehouse_id(name),
            from_warehouse:from_warehouse_id(name),
            to_warehouse:to_warehouse_id(name)
          `)
          .eq('company_id', profile.company_id)
          .order('created_at', { ascending: false }),
        supabase
          .from('products')
          .select('id, name')
          .eq('company_id', profile.company_id)
          .eq('type', 'product')
          .eq('status', 'active')
          .order('name'),
        supabase
          .from('warehouses')
          .select('id, name')
          .eq('company_id', profile.company_id)
          .eq('status', 'active')
          .order('name')
      ]);

      if (movementsRes.data) setMovements(movementsRes.data);
      if (productsRes.data) setProducts(productsRes.data);
      if (warehousesRes.data) setWarehouses(warehousesRes.data);
    } catch (error) {
    } finally {
      setLoading(false);
    }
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

      if (!profile?.company_id) return;

      const movementData: any = {
        company_id: profile.company_id,
        product_id: formData.product_id,
        warehouse_id: formData.warehouse_id,
        movement_type: formData.movement_type,
        quantity: formData.quantity,
        unit_cost: formData.unit_cost,
        reference: formData.reference,
        notes: formData.notes,
        created_by: user.id
      };

      if (formData.movement_type === 'transfer') {
        movementData.from_warehouse_id = formData.from_warehouse_id;
        movementData.to_warehouse_id = formData.to_warehouse_id;
      }

      const { error } = await supabase
        .from('stock_movements')
        .insert([movementData]);

      if (error) throw error;

      const { data: stockLevel } = await supabase
        .from('stock_levels')
        .select('*')
        .eq('company_id', profile.company_id)
        .eq('product_id', formData.product_id)
        .eq('warehouse_id', formData.warehouse_id)
        .maybeSingle();

      const quantityChange = formData.movement_type === 'in' ? formData.quantity :
                            formData.movement_type === 'out' ? -formData.quantity : 0;

      if (stockLevel) {
        await supabase
          .from('stock_levels')
          .update({
            quantity: stockLevel.quantity + quantityChange,
            updated_at: new Date().toISOString()
          })
          .eq('id', stockLevel.id);
      } else {
        await supabase
          .from('stock_levels')
          .insert([{
            company_id: profile.company_id,
            product_id: formData.product_id,
            warehouse_id: formData.warehouse_id,
            quantity: Math.max(0, quantityChange)
          }]);
      }

      await fetchData();
      setShowForm(false);
      setFormData({
        product_id: '',
        warehouse_id: '',
        movement_type: 'in',
        quantity: 0,
        unit_cost: 0,
        reference: '',
        from_warehouse_id: '',
        to_warehouse_id: '',
        notes: ''
      });
    } catch (error: any) {
      alert(error.message || 'Erreur lors de la création du mouvement');
    }
  };

  const getMovementIcon = (type: string) => {
    switch (type) {
      case 'in':
        return <ArrowDownCircle className="text-green-600" size={20} />;
      case 'out':
        return <ArrowUpCircle className="text-red-600" size={20} />;
      case 'transfer':
        return <ArrowRightCircle className="text-blue-600" size={20} />;
      case 'adjustment':
        return <RefreshCw className="text-orange-600" size={20} />;
      default:
        return null;
    }
  };

  const getMovementLabel = (type: string) => {
    switch (type) {
      case 'in':
        return 'Entrée';
      case 'out':
        return 'Sortie';
      case 'transfer':
        return 'Transfert';
      case 'adjustment':
        return 'Ajustement';
      default:
        return type;
    }
  };

  const filteredMovements = movements.filter(movement => {
    const matchesSearch = movement.products?.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         movement.reference.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = filterType === 'all' || movement.movement_type === filterType;
    return matchesSearch && matchesType;
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">Chargement...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Mouvements de Stock</h2>
          <p className="text-gray-600 mt-1">Historique des entrées et sorties</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
        >
          <Plus size={20} />
          Nouveau mouvement
        </button>
      </div>

      {showForm && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Nouveau mouvement</h3>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Type de mouvement *
              </label>
              <select
                value={formData.movement_type}
                onChange={(e) => setFormData({ ...formData, movement_type: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
              >
                <option value="in">Entrée</option>
                <option value="out">Sortie</option>
                <option value="transfer">Transfert</option>
                <option value="adjustment">Ajustement</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Produit *
              </label>
              <select
                value={formData.product_id}
                onChange={(e) => setFormData({ ...formData, product_id: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
              >
                <option value="">Sélectionner un produit</option>
                {products.map(product => (
                  <option key={product.id} value={product.id}>{product.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Entrepôt *
              </label>
              <select
                value={formData.warehouse_id}
                onChange={(e) => setFormData({ ...formData, warehouse_id: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
              >
                <option value="">Sélectionner un entrepôt</option>
                {warehouses.map(warehouse => (
                  <option key={warehouse.id} value={warehouse.id}>{warehouse.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Quantité *
              </label>
              <input
                type="number"
                value={formData.quantity}
                onChange={(e) => setFormData({ ...formData, quantity: parseFloat(e.target.value) || 0 })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                min="0"
                step="0.01"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Coût unitaire ({currency})
              </label>
              <input
                type="number"
                value={formData.unit_cost}
                onChange={(e) => setFormData({ ...formData, unit_cost: parseFloat(e.target.value) || 0 })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                min="0"
                step="0.01"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Référence
              </label>
              <input
                type="text"
                value={formData.reference}
                onChange={(e) => setFormData({ ...formData, reference: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Notes
              </label>
              <textarea
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                rows={2}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div className="md:col-span-2 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
              >
                Annuler
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Enregistrer
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <div className="flex flex-col md:flex-row gap-4 mb-6">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="Rechercher par produit ou référence..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="all">Tous les types</option>
            <option value="in">Entrées</option>
            <option value="out">Sorties</option>
            <option value="transfer">Transferts</option>
            <option value="adjustment">Ajustements</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left py-3 px-4 font-semibold text-gray-700">Type</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-700">Produit</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-700">Entrepôt</th>
                <th className="text-right py-3 px-4 font-semibold text-gray-700">Quantité</th>
                <th className="text-right py-3 px-4 font-semibold text-gray-700">Coût</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-700">Référence</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-700">Date</th>
              </tr>
            </thead>
            <tbody>
              {filteredMovements.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-8 text-gray-500">
                    Aucun mouvement trouvé
                  </td>
                </tr>
              ) : (
                filteredMovements.map((movement) => (
                  <tr key={movement.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        {getMovementIcon(movement.movement_type)}
                        <span className="text-sm font-medium">
                          {getMovementLabel(movement.movement_type)}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <span className="text-sm text-gray-900">{movement.products?.name}</span>
                    </td>
                    <td className="py-3 px-4">
                      <span className="text-sm text-gray-600">{movement.warehouses?.name}</span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <span className={`text-sm font-medium ${
                        movement.movement_type === 'in' ? 'text-green-600' :
                        movement.movement_type === 'out' ? 'text-red-600' :
                        'text-gray-900'
                      }`}>
                        {movement.movement_type === 'out' ? '-' : '+'}{movement.quantity}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <span className="text-sm text-gray-600">
                        {movement.unit_cost.toLocaleString('fr-FR')} {currency}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <Eye size={16} className="text-gray-400" />
                        <span className="text-sm text-gray-600">{movement.reference || '-'}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <span className="text-sm text-gray-600">
                        {new Date(movement.created_at).toLocaleDateString('fr-FR')}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
