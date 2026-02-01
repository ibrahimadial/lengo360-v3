import { useState, useEffect } from 'react';
import { Plus, Search, Filter } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import OrderForm from './OrderForm';
import OrderList from './OrderList';
import { useCompanyCurrency } from '../../hooks/useCompanyCurrency';

interface OrderManagerProps {
  orderType: 'internal' | 'supplier';
  statusFilter?: string;
}

export default function OrderManager({ orderType, statusFilter }: OrderManagerProps) {
  const { currency } = useCompanyCurrency();
  const { user } = useAuth();
  const [orders, setOrders] = useState<any[]>([]);
  const [filteredOrders, setFilteredOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<any>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentStatusFilter, setCurrentStatusFilter] = useState(statusFilter || 'all');

  useEffect(() => {
    fetchOrders();
  }, [orderType]);

  useEffect(() => {
    setCurrentStatusFilter(statusFilter || 'all');
  }, [statusFilter]);

  useEffect(() => {
    filterOrders();
  }, [searchTerm, currentStatusFilter, orders]);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      const { data: profileData } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user?.id)
        .maybeSingle();

      if (!profileData?.company_id) {
        setLoading(false);
        return;
      }

      const relationField = orderType === 'internal' ? 'customer:customer_id(id, name, company_name, type)' : 'supplier:supplier_id(id, name, company_name, type)';

      const { data, error } = await supabase
        .from('orders')
        .select(`*, ${relationField}`)
        .eq('company_id', profileData.company_id)
        .eq('order_type', orderType)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setOrders(data || []);
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  const filterOrders = () => {
    let filtered = [...orders];

    if (currentStatusFilter !== 'all') {
      if (currentStatusFilter === 'processing_orders') {
        filtered = filtered.filter(o => ['confirmed', 'processing', 'shipped'].includes(o.status));
      } else if (currentStatusFilter === 'delivered_orders') {
        filtered = filtered.filter(o => o.status === 'delivered');
      } else if (currentStatusFilter === 'archived') {
        filtered = filtered.filter(o => o.status === 'archived' || o.status === 'cancelled');
      } else {
        filtered = filtered.filter(o => o.status === currentStatusFilter);
      }
    }

    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(order =>
        order.order_number?.toLowerCase().includes(term) ||
        order.title?.toLowerCase().includes(term) ||
        order.customer?.name?.toLowerCase().includes(term) ||
        order.customer?.company_name?.toLowerCase().includes(term) ||
        order.supplier?.name?.toLowerCase().includes(term) ||
        order.supplier?.company_name?.toLowerCase().includes(term)
      );
    }

    setFilteredOrders(filtered);
  };

  const handleEdit = (order: any) => {
    setSelectedOrder(order);
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    try {
      const { error } = await supabase
        .from('orders')
        .delete()
        .eq('id', id);

      if (error) throw error;
      fetchOrders();
    } catch (error) {
    }
  };

  const handleStatusChange = async (orderId: string, newStatus: string) => {
    try {
      const { error } = await supabase
        .from('orders')
        .update({ status: newStatus })
        .eq('id', orderId);

      if (error) {
        alert('Erreur lors de la mise à jour du statut: ' + error.message);
        return;
      }

      fetchOrders();
    } catch (error: any) {
      alert('Erreur lors de la mise à jour du statut');
    }
  };

  const handleCloseForm = () => {
    setShowForm(false);
    setSelectedOrder(null);
  };

  const handleSave = () => {
    fetchOrders();
    handleCloseForm();
  };

  const getPageTitle = () => {
    const typePrefix = orderType === 'internal' ? 'Commandes Clients' : 'Bons de Commande Fournisseurs';

    switch (currentStatusFilter) {
      case 'all':
        return `Toutes les ${typePrefix}`;
      case 'pending':
        return 'État de la commande';
      case 'processing_orders':
        return orderType === 'internal' ? 'Commandes traitées' : 'Commandes Reçues/Validées';
      case 'archived':
        return 'Commandes Archivées';
      default:
        return typePrefix;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {!showForm ? (
        <>
          <div className="flex items-center justify-between">
            <h1 className="text-3xl font-black text-dark">{getPageTitle()}</h1>
            <button
              onClick={() => setShowForm(true)}
              className="flex items-center gap-2 px-6 py-2.5 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors font-semibold"
            >
              <Plus size={20} />
              {orderType === 'internal' ? 'Nouvelle Commande' : 'Nouveau Bon de Commande'}
            </button>
          </div>

          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                <input
                  type="text"
                  placeholder="Rechercher une commande..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>
            </div>

            <div className="sm:w-64">
              <div className="relative">
                <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                <select
                  value={currentStatusFilter}
                  onChange={(e) => setCurrentStatusFilter(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary appearance-none bg-white"
                >
                  <option value="all">Toutes</option>
                  <option value="draft">Brouillons</option>
                  <option value="pending">État de la commande</option>
                  <option value="confirmed">Confirmées</option>
                  <option value="processing_orders">Commandes traitées</option>
                  <option value="delivered_orders">Livrées</option>
                  <option value="archived">Commandes Archivées</option>
                </select>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg p-4 border border-gray-200">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-600">
                <span className="font-semibold text-dark">{filteredOrders.length}</span> commande(s)
                {searchTerm && ` trouvée(s) pour "${searchTerm}"`}
              </p>
              {filteredOrders.length > 0 && (
                <div className="flex items-center gap-4 text-sm">
                  <div>
                    <span className="text-gray-600">Total: </span>
                    <span className="font-bold text-primary">
                      {filteredOrders.reduce((sum, o) => sum + parseFloat(o.total_amount), 0).toLocaleString()} {currency}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>

          <OrderList
            orders={filteredOrders}
            onEdit={handleEdit}
            onDelete={handleDelete}
            onStatusChange={handleStatusChange}
          />
        </>
      ) : (
        <OrderForm
          order={selectedOrder}
          orderType={orderType}
          onClose={handleCloseForm}
          onSave={handleSave}
        />
      )}
    </div>
  );
}
