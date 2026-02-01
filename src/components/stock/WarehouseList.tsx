import { Edit2, Trash2, Warehouse as WarehouseIcon, MapPin, User } from 'lucide-react';

interface Warehouse {
  id: string;
  name: string;
  code: string;
  address: string;
  city: string;
  country: string;
  phone: string;
  email: string;
  manager_name: string;
  capacity: number;
  status: string;
  notes: string;
}

interface WarehouseListProps {
  warehouses: Warehouse[];
  onEdit: (warehouse: Warehouse) => void;
  onDelete: (warehouse: Warehouse) => void;
}

export default function WarehouseList({ warehouses, onEdit, onDelete }: WarehouseListProps) {
  if (warehouses.length === 0) {
    return (
      <div className="text-center py-12 bg-white rounded-xl border border-gray-200">
        <WarehouseIcon className="mx-auto text-gray-400 mb-4" size={48} />
        <p className="text-gray-500 mb-2">Aucun entrepôt enregistré</p>
        <p className="text-sm text-gray-400">
          Commencez par ajouter votre premier entrepôt
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {warehouses.map((warehouse) => (
        <div
          key={warehouse.id}
          className="bg-white rounded-xl border border-gray-200 p-6 hover:shadow-lg transition-shadow"
        >
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                <WarehouseIcon className="text-blue-600" size={24} />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">{warehouse.name}</h3>
                <p className="text-sm text-gray-500">Code: {warehouse.code}</p>
              </div>
            </div>
            <span
              className={`px-2 py-1 text-xs rounded-full ${
                warehouse.status === 'active'
                  ? 'bg-green-100 text-green-700'
                  : 'bg-gray-100 text-gray-700'
              }`}
            >
              {warehouse.status === 'active' ? 'Actif' : 'Inactif'}
            </span>
          </div>

          <div className="space-y-2 mb-4">
            {warehouse.address && (
              <div className="flex items-start gap-2 text-sm text-gray-600">
                <MapPin size={16} className="mt-0.5 flex-shrink-0" />
                <div>
                  <p>{warehouse.address}</p>
                  {warehouse.city && (
                    <p>{warehouse.city}{warehouse.country && `, ${warehouse.country}`}</p>
                  )}
                </div>
              </div>
            )}

            {warehouse.manager_name && (
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <User size={16} />
                <span>{warehouse.manager_name}</span>
              </div>
            )}

            {warehouse.capacity > 0 && (
              <div className="text-sm text-gray-600">
                <span className="font-medium">Capacité:</span> {warehouse.capacity} m³
              </div>
            )}

            {warehouse.phone && (
              <div className="text-sm text-gray-600">
                <span className="font-medium">Tél:</span> {warehouse.phone}
              </div>
            )}

            {warehouse.email && (
              <div className="text-sm text-gray-600">
                <span className="font-medium">Email:</span> {warehouse.email}
              </div>
            )}
          </div>

          {warehouse.notes && (
            <div className="mb-4 p-3 bg-gray-50 rounded-lg">
              <p className="text-xs text-gray-600">{warehouse.notes}</p>
            </div>
          )}

          <div className="flex gap-2 pt-4 border-t border-gray-200">
            <button
              onClick={() => onEdit(warehouse)}
              className="flex-1 px-3 py-2 text-blue-600 hover:bg-blue-50 rounded-lg flex items-center justify-center gap-2 transition-colors"
            >
              <Edit2 size={16} />
              Modifier
            </button>
            <button
              onClick={() => onDelete(warehouse)}
              className="flex-1 px-3 py-2 text-red-600 hover:bg-red-50 rounded-lg flex items-center justify-center gap-2 transition-colors"
            >
              <Trash2 size={16} />
              Supprimer
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
