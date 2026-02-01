import { Edit2, Trash2, Package, Truck, CheckCircle, Clock, XCircle } from 'lucide-react';
import { useCompanyCurrency } from '../../hooks/useCompanyCurrency';

interface Shipment {
  id: string;
  shipment_number: string;
  shipment_date: string;
  expected_delivery_date: string;
  status: string;
  carrier: string;
  tracking_number: string;
  shipping_method: string;
  shipping_cost: number;
  customers?: { company_name: string };
  warehouses?: { name: string };
}

interface ShipmentListProps {
  shipments: Shipment[];
  onEdit: (shipment: Shipment) => void;
  onDelete: (shipment: Shipment) => void;
  onViewDetails: (shipment: Shipment) => void;
}

export default function ShipmentList({ shipments, onEdit, onDelete, onViewDetails }: ShipmentListProps) {
  const { currency } = useCompanyCurrency();
  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending':
        return <Clock className="text-orange-600" size={20} />;
      case 'in_transit':
        return <Truck className="text-blue-600" size={20} />;
      case 'delivered':
        return <CheckCircle className="text-green-600" size={20} />;
      case 'cancelled':
        return <XCircle className="text-red-600" size={20} />;
      default:
        return null;
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'pending':
        return 'En attente';
      case 'in_transit':
        return 'En transit';
      case 'delivered':
        return 'Livré';
      case 'cancelled':
        return 'Annulé';
      default:
        return status;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return 'bg-orange-100 text-orange-700';
      case 'in_transit':
        return 'bg-blue-100 text-blue-700';
      case 'delivered':
        return 'bg-green-100 text-green-700';
      case 'cancelled':
        return 'bg-red-100 text-red-700';
      default:
        return 'bg-gray-100 text-gray-700';
    }
  };

  const getMethodLabel = (method: string) => {
    switch (method) {
      case 'express':
        return 'Express';
      case 'standard':
        return 'Standard';
      case 'pickup':
        return 'Enlèvement';
      default:
        return method;
    }
  };

  if (shipments.length === 0) {
    return (
      <div className="text-center py-12 bg-white rounded-xl border border-gray-200">
        <Package className="mx-auto text-gray-400 mb-4" size={48} />
        <p className="text-gray-500 mb-2">Aucune expédition enregistrée</p>
        <p className="text-sm text-gray-400">
          Commencez par créer votre première expédition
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
              <th className="text-left py-3 px-4 font-semibold text-gray-700">N° Expédition</th>
              <th className="text-left py-3 px-4 font-semibold text-gray-700">Client</th>
              <th className="text-left py-3 px-4 font-semibold text-gray-700">Date</th>
              <th className="text-left py-3 px-4 font-semibold text-gray-700">Statut</th>
              <th className="text-left py-3 px-4 font-semibold text-gray-700">Méthode</th>
              <th className="text-left py-3 px-4 font-semibold text-gray-700">Transporteur</th>
              <th className="text-left py-3 px-4 font-semibold text-gray-700">Suivi</th>
              <th className="text-right py-3 px-4 font-semibold text-gray-700">Coût</th>
              <th className="text-center py-3 px-4 font-semibold text-gray-700">Actions</th>
            </tr>
          </thead>
          <tbody>
            {shipments.map((shipment) => (
              <tr key={shipment.id} className="border-t border-gray-100 hover:bg-gray-50">
                <td className="py-3 px-4">
                  <button
                    onClick={() => onViewDetails(shipment)}
                    className="text-blue-600 hover:text-blue-800 font-medium"
                  >
                    {shipment.shipment_number}
                  </button>
                </td>
                <td className="py-3 px-4">
                  <span className="text-sm text-gray-900">{shipment.customers?.company_name}</span>
                </td>
                <td className="py-3 px-4">
                  <span className="text-sm text-gray-600">
                    {new Date(shipment.shipment_date).toLocaleDateString('fr-FR')}
                  </span>
                </td>
                <td className="py-3 px-4">
                  <div className="flex items-center gap-2">
                    {getStatusIcon(shipment.status)}
                    <span className={`px-2 py-1 text-xs rounded-full ${getStatusColor(shipment.status)}`}>
                      {getStatusLabel(shipment.status)}
                    </span>
                  </div>
                </td>
                <td className="py-3 px-4">
                  <span className="text-sm text-gray-600">
                    {getMethodLabel(shipment.shipping_method)}
                  </span>
                </td>
                <td className="py-3 px-4">
                  <span className="text-sm text-gray-600">{shipment.carrier || '-'}</span>
                </td>
                <td className="py-3 px-4">
                  <span className="text-sm text-gray-600 font-mono">
                    {shipment.tracking_number || '-'}
                  </span>
                </td>
                <td className="py-3 px-4 text-right">
                  <span className="text-sm font-medium text-gray-900">
                    {shipment.shipping_cost.toLocaleString('fr-FR')} {currency}
                  </span>
                </td>
                <td className="py-3 px-4">
                  <div className="flex items-center justify-center gap-2">
                    <button
                      onClick={() => onEdit(shipment)}
                      className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                      title="Modifier"
                    >
                      <Edit2 size={16} />
                    </button>
                    <button
                      onClick={() => onDelete(shipment)}
                      className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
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
