import { Package, TrendingUp, Edit2, Power, Trash2, Eye } from 'lucide-react';
import { useCompanyCurrency } from '../../hooks/useCompanyCurrency';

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

interface ProductListProps {
  products: Product[];
  type: 'product' | 'service';
  onEdit: (product: Product) => void;
  onToggleStatus: (product: Product) => void;
  onDelete: (product: Product) => void;
}

export default function ProductList({ products, type, onEdit, onToggleStatus, onDelete }: ProductListProps) {
  const { currency } = useCompanyCurrency();

  const formatAmount = (amount: number) => {
    return new Intl.NumberFormat('fr-FR', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount);
  };

  const filteredProducts = products.filter(p => p.type === type);

  if (filteredProducts.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 p-8 text-center">
        <Package className="mx-auto text-gray-400 mb-4" size={64} />
        <h3 className="text-xl font-bold text-gray-900 mb-2">
          Aucun {type === 'product' ? 'produit' : 'service'} enregistré
        </h3>
        <p className="text-gray-600">
          Commencez par ajouter votre premier {type === 'product' ? 'produit' : 'service'}
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Référence</th>
              <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Nom</th>
              <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Unité</th>
              <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Prix d'achat</th>
              <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Prix de vente</th>
              <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Marge</th>
              <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Marge %</th>
              <th className="text-center py-3 px-4 text-sm font-semibold text-gray-700">Statut</th>
              <th className="text-center py-3 px-4 text-sm font-semibold text-gray-700">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {filteredProducts.map((product) => (
              <tr key={product.id} className="hover:bg-gray-50">
                <td className="py-3 px-4 text-sm text-gray-900 font-medium">
                  <div className="flex items-center gap-2">
                    <Eye size={16} className="text-gray-400" />
                    <span>{product.code || '-'}</span>
                  </div>
                </td>
                <td className="py-3 px-4">
                  <div>
                    <p className="text-sm font-medium text-gray-900">{product.name}</p>
                    {product.description && (
                      <p className="text-xs text-gray-500 mt-1 line-clamp-1">
                        {product.description}
                      </p>
                    )}
                  </div>
                </td>
                <td className="py-3 px-4 text-sm text-gray-600">{product.unit}</td>
                <td className="py-3 px-4 text-sm text-right text-gray-900">
                  {formatAmount(product.cost_price)} {currency}
                </td>
                <td className="py-3 px-4 text-sm text-right font-medium text-gray-900">
                  {formatAmount(product.unit_price)} {currency}
                </td>
                <td className="py-3 px-4 text-right">
                  <div className="flex items-center justify-end gap-1">
                    <TrendingUp
                      size={14}
                      className={product.margin_amount >= 0 ? 'text-green-600' : 'text-red-600'}
                    />
                    <span
                      className={`text-sm font-semibold ${
                        product.margin_amount >= 0 ? 'text-green-600' : 'text-red-600'
                      }`}
                    >
                      {formatAmount(product.margin_amount)} {currency}
                    </span>
                  </div>
                </td>
                <td className="py-3 px-4 text-right">
                  <span
                    className={`text-sm font-semibold ${
                      product.margin_percentage >= 0 ? 'text-green-600' : 'text-red-600'
                    }`}
                  >
                    {product.margin_percentage.toFixed(2)}%
                  </span>
                </td>
                <td className="py-3 px-4 text-center">
                  <span
                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      product.is_active
                        ? 'bg-green-100 text-green-800'
                        : 'bg-gray-100 text-gray-800'
                    }`}
                  >
                    {product.is_active ? 'Actif' : 'Inactif'}
                  </span>
                </td>
                <td className="py-3 px-4">
                  <div className="flex items-center justify-center gap-2">
                    <button
                      onClick={() => onEdit(product)}
                      className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                      title="Modifier"
                    >
                      <Edit2 size={16} />
                    </button>
                    <button
                      onClick={() => onToggleStatus(product)}
                      className={`p-1.5 rounded-lg transition-colors ${
                        product.is_active
                          ? 'text-orange-600 hover:bg-orange-50'
                          : 'text-green-600 hover:bg-green-50'
                      }`}
                      title={product.is_active ? 'Désactiver' : 'Activer'}
                    >
                      <Power size={16} />
                    </button>
                    <button
                      onClick={() => onDelete(product)}
                      className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      title="Supprimer"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
