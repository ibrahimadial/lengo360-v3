import { useState, useEffect } from 'react';
import { Plus, Search, Truck, X } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import ShipmentForm from './ShipmentForm';
import ShipmentList from './ShipmentList';
import { useCompanyCurrency } from '../../hooks/useCompanyCurrency';

interface Shipment {
  id?: string;
  shipment_number: string;
  order_id: string;
  invoice_id: string;
  customer_id: string;
  warehouse_id: string;
  shipment_date: string;
  expected_delivery_date: string;
  status: string;
  carrier: string;
  tracking_number: string;
  shipping_method: string;
  shipping_address: string;
  city: string;
  country: string;
  postal_code: string;
  contact_name: string;
  contact_phone: string;
  contact_email: string;
  weight: number;
  dimensions: string;
  shipping_cost: number;
  notes: string;
  items: any[];
}

export default function ShipmentManager() {
  const { currency } = useCompanyCurrency();
  const [shipments, setShipments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingShipment, setEditingShipment] = useState<Shipment | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [showDetails, setShowDetails] = useState<any>(null);

  useEffect(() => {
    fetchShipments();
  }, []);

  const fetchShipments = async () => {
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
        .from('shipments')
        .select(`
          *,
          customers(company_name),
          warehouses(name)
        `)
        .eq('company_id', profile.company_id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setShipments(data || []);
    } catch (error) {
      alert('Erreur lors du chargement des expéditions');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (shipment: Shipment) => {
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

      const shipmentData: any = {
        company_id: profile.company_id,
        shipment_number: shipment.shipment_number,
        customer_id: shipment.customer_id,
        shipment_date: shipment.shipment_date,
        expected_delivery_date: shipment.expected_delivery_date || null,
        status: shipment.status,
        carrier: shipment.carrier,
        tracking_number: shipment.tracking_number,
        shipping_method: shipment.shipping_method,
        shipping_address: shipment.shipping_address,
        city: shipment.city,
        country: shipment.country,
        postal_code: shipment.postal_code,
        contact_name: shipment.contact_name,
        contact_phone: shipment.contact_phone,
        contact_email: shipment.contact_email,
        weight: shipment.weight,
        dimensions: shipment.dimensions,
        shipping_cost: shipment.shipping_cost,
        notes: shipment.notes,
        created_by: user.id
      };

      if (shipment.order_id) shipmentData.order_id = shipment.order_id;
      if (shipment.invoice_id) shipmentData.invoice_id = shipment.invoice_id;
      if (shipment.warehouse_id) shipmentData.warehouse_id = shipment.warehouse_id;

      if (editingShipment?.id) {
        const { error } = await supabase
          .from('shipments')
          .update({
            ...shipmentData,
            updated_at: new Date().toISOString()
          })
          .eq('id', editingShipment.id);

        if (error) throw error;

        await supabase
          .from('shipment_items')
          .delete()
          .eq('shipment_id', editingShipment.id);

        if (shipment.items.length > 0) {
          const items = shipment.items.map(item => ({
            shipment_id: editingShipment.id,
            product_id: item.product_id,
            quantity: item.quantity,
            notes: item.notes
          }));

          const { error: itemsError } = await supabase
            .from('shipment_items')
            .insert(items);

          if (itemsError) throw itemsError;
        }
      } else {
        const { data: newShipment, error } = await supabase
          .from('shipments')
          .insert([shipmentData])
          .select()
          .single();

        if (error) throw error;

        if (shipment.items.length > 0) {
          const items = shipment.items.map(item => ({
            shipment_id: newShipment.id,
            product_id: item.product_id,
            quantity: item.quantity,
            notes: item.notes
          }));

          const { error: itemsError } = await supabase
            .from('shipment_items')
            .insert(items);

          if (itemsError) throw itemsError;
        }
      }

      await fetchShipments();
      setShowForm(false);
      setEditingShipment(null);
    } catch (error: any) {
      alert(error.message || 'Erreur lors de l\'enregistrement de l\'expédition');
    }
  };

  const handleEdit = async (shipment: any) => {
    try {
      const { data: items } = await supabase
        .from('shipment_items')
        .select('*, products(name)')
        .eq('shipment_id', shipment.id);

      const formattedItems = (items || []).map(item => ({
        product_id: item.product_id,
        product_name: item.products?.name,
        quantity: item.quantity,
        notes: item.notes || ''
      }));

      setEditingShipment({
        ...shipment,
        items: formattedItems
      });
      setShowForm(true);
    } catch (error) {
      alert('Erreur lors du chargement de l\'expédition');
    }
  };

  const handleDelete = async (shipment: any) => {
    if (!confirm(`Êtes-vous sûr de vouloir supprimer l'expédition "${shipment.shipment_number}" ?`)) {
      return;
    }

    try {
      const { error } = await supabase
        .from('shipments')
        .delete()
        .eq('id', shipment.id);

      if (error) throw error;
      await fetchShipments();
    } catch (error: any) {
      alert(error.message || 'Erreur lors de la suppression de l\'expédition');
    }
  };

  const handleViewDetails = async (shipment: any) => {
    try {
      const { data: items } = await supabase
        .from('shipment_items')
        .select('*, products(name)')
        .eq('shipment_id', shipment.id);

      setShowDetails({ ...shipment, items: items || [] });
    } catch (error) {
    }
  };

  const handleCancel = () => {
    setShowForm(false);
    setEditingShipment(null);
  };

  const filteredShipments = shipments.filter(shipment => {
    const matchesSearch = shipment.shipment_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         shipment.customers?.company_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         shipment.tracking_number?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = filterStatus === 'all' || shipment.status === filterStatus;
    return matchesSearch && matchesStatus;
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
          <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Truck className="text-blue-600" size={32} />
            Gestion des Expéditions
          </h2>
          <p className="text-gray-600 mt-1">
            Suivez vos livraisons et expéditions
          </p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
        >
          <Plus size={20} />
          Nouvelle expédition
        </button>
      </div>

      <div className="flex flex-col md:flex-row gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
          <input
            type="text"
            placeholder="Rechercher par n°, client ou suivi..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        >
          <option value="all">Tous les statuts</option>
          <option value="pending">En attente</option>
          <option value="in_transit">En transit</option>
          <option value="delivered">Livré</option>
          <option value="cancelled">Annulé</option>
        </select>
      </div>

      <ShipmentList
        shipments={filteredShipments}
        onEdit={handleEdit}
        onDelete={handleDelete}
        onViewDetails={handleViewDetails}
      />

      {showForm && (
        <ShipmentForm
          shipment={editingShipment}
          onSave={handleSave}
          onCancel={handleCancel}
        />
      )}

      {showDetails && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <h3 className="text-xl font-semibold text-gray-900">
                Détails de l'expédition - {showDetails.shipment_number}
              </h3>
              <button onClick={() => setShowDetails(null)} className="text-gray-400 hover:text-gray-600">
                <X size={24} />
              </button>
            </div>

            <div className="p-6 space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-600">Client</p>
                  <p className="font-medium text-gray-900">{showDetails.customers?.company_name}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Date d'expédition</p>
                  <p className="font-medium text-gray-900">
                    {new Date(showDetails.shipment_date).toLocaleDateString('fr-FR')}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Transporteur</p>
                  <p className="font-medium text-gray-900">{showDetails.carrier || '-'}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">N° de suivi</p>
                  <p className="font-medium text-gray-900">{showDetails.tracking_number || '-'}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Adresse</p>
                  <p className="font-medium text-gray-900">
                    {showDetails.shipping_address}<br />
                    {showDetails.city}, {showDetails.country}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Coût d'expédition</p>
                  <p className="font-medium text-gray-900">
                    {showDetails.shipping_cost.toLocaleString('fr-FR')} {currency}
                  </p>
                </div>
              </div>

              <div>
                <h4 className="font-semibold text-gray-900 mb-3">Articles expédiés</h4>
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="text-left py-2 px-3 text-sm font-semibold text-gray-700">Produit</th>
                      <th className="text-right py-2 px-3 text-sm font-semibold text-gray-700">Quantité</th>
                    </tr>
                  </thead>
                  <tbody>
                    {showDetails.items.map((item: any, index: number) => (
                      <tr key={index} className="border-t border-gray-100">
                        <td className="py-2 px-3 text-sm text-gray-900">{item.products?.name}</td>
                        <td className="py-2 px-3 text-sm text-gray-900 text-right">{item.quantity}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {showDetails.notes && (
                <div>
                  <h4 className="font-semibold text-gray-900 mb-2">Notes</h4>
                  <p className="text-sm text-gray-600">{showDetails.notes}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
