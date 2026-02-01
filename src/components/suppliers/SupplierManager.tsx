import { useState, useEffect } from 'react';
import { Plus, Search } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import SupplierForm from './SupplierForm';
import SupplierList from './SupplierList';

export default function SupplierManager() {
  const { user } = useAuth();
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [filteredSuppliers, setFilteredSuppliers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [selectedSupplier, setSelectedSupplier] = useState<any>(null);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchSuppliers();
  }, []);

  useEffect(() => {
    filterSuppliers();
  }, [searchTerm, suppliers]);

  const fetchSuppliers = async () => {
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

      const { data, error } = await supabase
        .from('customers')
        .select('*')
        .eq('company_id', profileData.company_id)
        .eq('third_party_nature', 'supplier')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setSuppliers(data || []);
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  const filterSuppliers = () => {
    if (!searchTerm.trim()) {
      setFilteredSuppliers(suppliers);
      return;
    }

    const term = searchTerm.toLowerCase();
    const filtered = suppliers.filter(supplier =>
      supplier.name?.toLowerCase().includes(term) ||
      supplier.company_name?.toLowerCase().includes(term) ||
      supplier.email?.toLowerCase().includes(term) ||
      supplier.phone?.includes(term) ||
      supplier.supplier_code?.toLowerCase().includes(term) ||
      supplier.tags?.toLowerCase().includes(term)
    );
    setFilteredSuppliers(filtered);
  };

  const handleEdit = (supplier: any) => {
    setSelectedSupplier(supplier);
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    try {
      const { error } = await supabase
        .from('customers')
        .delete()
        .eq('id', id);

      if (error) throw error;
      fetchSuppliers();
    } catch (error) {
    }
  };

  const handleCloseForm = () => {
    setShowForm(false);
    setSelectedSupplier(null);
  };

  const handleSave = () => {
    fetchSuppliers();
    handleCloseForm();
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
            <div>
              <h2 className="text-2xl font-black text-dark">Gestion des Fournisseurs</h2>
              <p className="text-gray-600 text-sm mt-1">Gérez vos fournisseurs et leurs informations</p>
            </div>
            <button
              onClick={() => setShowForm(true)}
              className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors"
            >
              <Plus size={20} />
              Nouveau Fournisseur
            </button>
          </div>

          <div className="flex gap-4 items-center">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
              <input
                type="text"
                placeholder="Rechercher un fournisseur..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
          </div>

          <SupplierList
            suppliers={filteredSuppliers}
            onEdit={handleEdit}
            onDelete={handleDelete}
          />
        </>
      ) : (
        <SupplierForm
          supplier={selectedSupplier}
          onClose={handleCloseForm}
          onSave={handleSave}
        />
      )}
    </div>
  );
}
