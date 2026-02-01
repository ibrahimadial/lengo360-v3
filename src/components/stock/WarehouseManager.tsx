import { useState, useEffect } from 'react';
import { Plus, Warehouse as WarehouseIcon } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import WarehouseForm from './WarehouseForm';
import WarehouseList from './WarehouseList';

interface Warehouse {
  id?: string;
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

export default function WarehouseManager() {
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingWarehouse, setEditingWarehouse] = useState<Warehouse | null>(null);

  useEffect(() => {
    fetchWarehouses();
  }, []);

  const fetchWarehouses = async () => {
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
        .from('warehouses')
        .select('*')
        .eq('company_id', profile.company_id)
        .order('name');

      if (error) throw error;
      setWarehouses(data || []);
    } catch (error) {
      alert('Erreur lors du chargement des entrepôts');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (warehouse: Warehouse) => {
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

      if (editingWarehouse?.id) {
        const { error } = await supabase
          .from('warehouses')
          .update({
            name: warehouse.name,
            code: warehouse.code,
            address: warehouse.address,
            city: warehouse.city,
            country: warehouse.country,
            phone: warehouse.phone,
            email: warehouse.email,
            manager_name: warehouse.manager_name,
            capacity: warehouse.capacity,
            status: warehouse.status,
            notes: warehouse.notes,
            updated_at: new Date().toISOString()
          })
          .eq('id', editingWarehouse.id);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('warehouses')
          .insert([{
            company_id: profile.company_id,
            name: warehouse.name,
            code: warehouse.code,
            address: warehouse.address,
            city: warehouse.city,
            country: warehouse.country,
            phone: warehouse.phone,
            email: warehouse.email,
            manager_name: warehouse.manager_name,
            capacity: warehouse.capacity,
            status: warehouse.status,
            notes: warehouse.notes
          }]);

        if (error) throw error;
      }

      await fetchWarehouses();
      setShowForm(false);
      setEditingWarehouse(null);
    } catch (error: any) {
      alert(error.message || 'Erreur lors de l\'enregistrement de l\'entrepôt');
    }
  };

  const handleEdit = (warehouse: Warehouse) => {
    setEditingWarehouse(warehouse);
    setShowForm(true);
  };

  const handleDelete = async (warehouse: Warehouse) => {
    if (!confirm(`Êtes-vous sûr de vouloir supprimer l'entrepôt "${warehouse.name}" ?`)) {
      return;
    }

    try {
      const { error } = await supabase
        .from('warehouses')
        .delete()
        .eq('id', warehouse.id);

      if (error) throw error;
      await fetchWarehouses();
    } catch (error: any) {
      alert(error.message || 'Erreur lors de la suppression de l\'entrepôt');
    }
  };

  const handleCancel = () => {
    setShowForm(false);
    setEditingWarehouse(null);
  };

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
            <WarehouseIcon className="text-blue-600" size={32} />
            Gestion des Entrepôts
          </h2>
          <p className="text-gray-600 mt-1">
            Gérez vos entrepôts et leurs informations
          </p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
        >
          <Plus size={20} />
          Nouvel entrepôt
        </button>
      </div>

      <WarehouseList
        warehouses={warehouses}
        onEdit={handleEdit}
        onDelete={handleDelete}
      />

      {showForm && (
        <WarehouseForm
          warehouse={editingWarehouse}
          onSave={handleSave}
          onCancel={handleCancel}
        />
      )}
    </div>
  );
}
