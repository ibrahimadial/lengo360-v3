import { useState, useEffect } from 'react';
import { X, Save, Plus, Trash2, ShoppingCart, User, Calendar, DollarSign, MapPin, Truck, Upload, FileText, Download } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { useCompanyCurrency } from '../../hooks/useCompanyCurrency';
import { useCompanyModules } from '../../hooks/useCompanyModules';
import { useNumberInput } from '../../hooks/useNumberInput';

interface OrderItem {
  id?: string;
  item_type: 'product' | 'service';
  name: string;
  description: string;
  quantity: number;
  unit_price: number;
  tax_rate: number;
  discount_rate: number;
  total: number;
  order_index: number;
  is_custom?: boolean;
  product_id?: string;
}

interface OrderFormProps {
  order?: any;
  orderType: 'internal' | 'supplier';
  onClose: () => void;
  onSave: () => void;
}

export default function OrderForm({ order, orderType, onClose, onSave }: OrderFormProps) {
  const { user } = useAuth();
  const { currency: companyCurrency } = useCompanyCurrency();
  const { handleFocus } = useNumberInput();
  const { hasProducts, hasServices } = useCompanyModules();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [customers, setCustomers] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [nextOrderNumber, setNextOrderNumber] = useState('');
  const [uploadingFile, setUploadingFile] = useState(false);
  const [purchaseOrderFile, setPurchaseOrderFile] = useState<string>('');
  const [purchaseOrderFilename, setPurchaseOrderFilename] = useState<string>('');

  const [formData, setFormData] = useState({
    customer_id: '',
    supplier_id: '',
    title: '',
    description: '',
    status: 'pending',
    order_date: new Date().toISOString().split('T')[0],
    expected_delivery_date: '',
    actual_delivery_date: '',
    currency: companyCurrency || 'GNF',
    payment_method: 'virement',
    payment_status: 'unpaid',
    shipping_address: '',
    shipping_city: '',
    shipping_country: 'Guinée',
    shipping_cost: 0,
    delivery_method: 'physical',
    notes: '',
    internal_notes: '',
    tracking_number: ''
  });

  const [items, setItems] = useState<OrderItem[]>([]);

  // Initialiser le premier item avec le bon type selon les modules
  useEffect(() => {
    
    if (items.length === 0 && !order) {
      const defaultType = hasServices() && !hasProducts() ? 'service' : 'product';
      
      setItems([{
        item_type: defaultType,
        name: '',
        description: '',
        quantity: 1,
        unit_price: 0,
        tax_rate: 18,
        discount_rate: 0,
        total: 0,
        order_index: 0,
        is_custom: false,
        product_id: ''
      }]);
    }

    // Corriger le type du premier article si les modules ont changé
    if (items.length === 1 && !order && items[0].name === '' && items[0].product_id === '') {
      const correctType = hasServices() && !hasProducts() ? 'service' : 'product';
      if (items[0].item_type !== correctType) {
                setItems([{ ...items[0], item_type: correctType }]);
      }
    }
  }, [order, hasProducts, hasServices, items]);

  useEffect(() => {
    if (companyCurrency && !order) {
      setFormData(prev => ({ ...prev, currency: companyCurrency }));
    }
  }, [companyCurrency, order]);

  useEffect(() => {
    fetchCustomers();
    fetchProducts();
    if (!order?.id) {
      generateNextOrderNumber();
      generateTrackingNumber();
    }
    if (order) {
      setFormData({
        customer_id: order.customer_id || '',
        supplier_id: order.supplier_id || '',
        title: order.title || '',
        description: order.description || '',
        status: order.status || 'pending',
        order_date: order.order_date || new Date().toISOString().split('T')[0],
        expected_delivery_date: order.expected_delivery_date || '',
        actual_delivery_date: order.actual_delivery_date || '',
        currency: order.currency || companyCurrency || 'GNF',
        payment_method: order.payment_method || 'virement',
        payment_status: order.payment_status || 'unpaid',
        shipping_address: order.shipping_address || '',
        shipping_city: order.shipping_city || '',
        shipping_country: order.shipping_country || 'Guinée',
        shipping_cost: order.shipping_cost || 0,
        delivery_method: order.delivery_method || 'physical',
        notes: order.notes || '',
        internal_notes: order.internal_notes || '',
        tracking_number: order.tracking_number || ''
      });
      setPurchaseOrderFile(order.purchase_order_file || '');
      setPurchaseOrderFilename(order.purchase_order_filename || '');
      fetchOrderItems(order.id);
    }
  }, [order]);

  const fetchCustomers = async () => {
    try {
      const { data: profileData } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user?.id)
        .maybeSingle();

      if (!profileData?.company_id) return;

      let query = supabase
        .from('customers')
        .select('id, name, company_name, type, third_party_nature')
        .eq('company_id', profileData.company_id);

      if (orderType === 'internal') {
        query = query.or('third_party_nature.eq.client,third_party_nature.eq.both,third_party_nature.eq.client_prospect');
      } else {
        query = query.or('third_party_nature.eq.supplier,third_party_nature.eq.both');
      }

      const { data, error } = await query.order('name');

      if (error) throw error;
      setCustomers(data || []);
    } catch (error) {
    }
  };

  const fetchProducts = async () => {
    try {
      
      const { data: profileData } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user?.id)
        .maybeSingle();

      if (!profileData?.company_id) {
        return;
      }

      const { data, error } = await supabase
        .from('products')
        .select('id, type, name, code, description, unit_price, tax_rate, unit')
        .eq('company_id', profileData.company_id)
        .eq('is_active', true)
        .order('name');

      if (error) {
        throw error;
      }

      
      setProducts(data || []);
    } catch (error) {
          }
  };

  const fetchOrderItems = async (orderId: string) => {
    try {
      const { data, error } = await supabase
        .from('order_items')
        .select('*')
        .eq('order_id', orderId)
        .order('order_index', { ascending: true });

      if (error) throw error;
      if (data && data.length > 0) {
        setItems(data.map((item, index) => ({
          id: item.id,
          item_type: item.item_type || (item.product_id ? 'product' : 'service'),
          name: item.name || item.description,
          description: item.description || '',
          quantity: Number(item.quantity),
          unit_price: Number(item.unit_price),
          tax_rate: Number(item.tax_rate || 0),
          discount_rate: Number(item.discount_rate || 0),
          total: Number(item.total || item.amount),
          order_index: item.order_index !== undefined ? item.order_index : index,
          is_custom: !item.product_id,
          product_id: item.product_id || ''
        })));
      }
    } catch (error) {
    }
  };

  const generateNextOrderNumber = async () => {
    try {
      const { data: profileData } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user?.id)
        .maybeSingle();

      if (!profileData?.company_id) return;

      const { count } = await supabase
        .from('orders')
        .select('*', { count: 'exact', head: true })
        .eq('company_id', profileData.company_id)
        .eq('order_type', orderType);

      const year = new Date().getFullYear();
      const prefix = orderType === 'internal' ? 'CMD' : 'BCF';
      const number = `${prefix}${year}-${String((count || 0) + 1).padStart(5, '0')}`;
      setNextOrderNumber(number);
    } catch (error) {
    }
  };

  const generateTrackingNumber = () => {
    const timestamp = Date.now();
    const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
    const prefix = orderType === 'internal' ? 'TRK' : 'TRKF';
    const trackingNum = `${prefix}-${timestamp}-${random}`;
    setFormData(prev => ({ ...prev, tracking_number: trackingNum }));
  };

  const calculateItemTotal = (item: OrderItem) => {
    const subtotal = item.quantity * item.unit_price;
    const discountAmount = (subtotal * item.discount_rate) / 100;
    const afterDiscount = subtotal - discountAmount;
    const taxAmount = (afterDiscount * item.tax_rate) / 100;
    return afterDiscount + taxAmount;
  };

  const updateItemTotal = (index: number, updatedItem: Partial<OrderItem>) => {
    const newItems = [...items];
    newItems[index] = { ...newItems[index], ...updatedItem };
    newItems[index].total = calculateItemTotal(newItems[index]);
    setItems(newItems);
  };

  const addItem = () => {
    const defaultType = hasServices() && !hasProducts() ? 'service' : 'product';
    setItems([
      ...items,
      {
        item_type: defaultType,
        name: '',
        description: '',
        quantity: 1,
        unit_price: 0,
        tax_rate: 18,
        discount_rate: 0,
        total: 0,
        order_index: items.length,
        is_custom: false,
        product_id: ''
      }
    ]);
  };

  const handleProductSelect = (index: number, productId: string) => {
    const selectedProduct = products.find(p => p.id === productId);
    if (selectedProduct) {
      updateItemTotal(index, {
        product_id: productId,
        item_type: selectedProduct.type,
        name: selectedProduct.name,
        description: selectedProduct.description || '',
        unit_price: selectedProduct.unit_price || 0,
        tax_rate: selectedProduct.tax_rate || 18
      });
    }
  };


  const removeItem = (index: number) => {
    if (items.length > 1) {
      setItems(items.filter((_, i) => i !== index));
    }
  };

  const calculateTotals = () => {
    const subtotal = items.reduce((sum, item) => {
      return sum + (item.quantity * item.unit_price - (item.quantity * item.unit_price * item.discount_rate / 100));
    }, 0);

    const taxAmount = items.reduce((sum, item) => {
      const afterDiscount = item.quantity * item.unit_price - (item.quantity * item.unit_price * item.discount_rate / 100);
      return sum + (afterDiscount * item.tax_rate / 100);
    }, 0);

    const discountAmount = items.reduce((sum, item) => {
      return sum + (item.quantity * item.unit_price * item.discount_rate / 100);
    }, 0);

    const total = subtotal + taxAmount + parseFloat(formData.shipping_cost.toString());

    return { subtotal, taxAmount, discountAmount, total };
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Vérifier le type de fichier (PDF, images, documents)
    const allowedTypes = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
    if (!allowedTypes.includes(file.type)) {
      alert('Type de fichier non supporté. Veuillez uploader un PDF, une image (JPG, PNG) ou un document Word.');
      return;
    }

    // Vérifier la taille (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      alert('Le fichier est trop volumineux. Taille maximum : 5 MB');
      return;
    }

    setUploadingFile(true);
    try {
      const { data: profileData } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user?.id)
        .maybeSingle();

      if (!profileData?.company_id) {
        throw new Error('Company ID not found');
      }

      // Générer un nom de fichier unique
      const fileExt = file.name.split('.').pop();
      const fileName = `${profileData.company_id}/${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;

      // Upload vers le bucket company-assets
      const { error: uploadError, data } = await supabase.storage
        .from('company-assets')
        .upload(fileName, file, {
          cacheControl: '3600',
          upsert: false
        });

      if (uploadError) throw uploadError;

      // Obtenir l'URL publique
      const { data: { publicUrl } } = supabase.storage
        .from('company-assets')
        .getPublicUrl(fileName);

      setPurchaseOrderFile(publicUrl);
      setPurchaseOrderFilename(file.name);

    } catch (error: any) {
      alert('Erreur lors de l\'upload du fichier : ' + error.message);
    } finally {
      setUploadingFile(false);
    }
  };

  const handleRemoveFile = async () => {
    if (!purchaseOrderFile) return;

    try {
      // Extraire le chemin du fichier de l'URL
      const url = new URL(purchaseOrderFile);
      const pathParts = url.pathname.split('/company-assets/');
      if (pathParts.length > 1) {
        const filePath = pathParts[1];

        // Supprimer le fichier du storage
        await supabase.storage
          .from('company-assets')
          .remove([filePath]);
      }

      setPurchaseOrderFile('');
      setPurchaseOrderFilename('');
    } catch (error) {
          }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      // Validation : vérifier qu'il y a au moins un item avec des données valides
      const validItems = items.filter(item =>
        item.name.trim() !== '' && item.quantity > 0 && item.unit_price >= 0
      );

      if (validItems.length === 0) {
        throw new Error('Veuillez ajouter au moins un article à la commande');
      }

      const { data: profileData } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user?.id)
        .maybeSingle();

      if (!profileData?.company_id) {
        throw new Error('Company ID not found');
      }

      const totals = calculateTotals();

      const orderData = {
        ...formData,
        expected_delivery_date: formData.expected_delivery_date || null,
        actual_delivery_date: formData.actual_delivery_date || null,
        company_id: profileData.company_id,
        order_type: orderType,
        order_number: order?.order_number || nextOrderNumber,
        subtotal: totals.subtotal,
        tax_amount: totals.taxAmount,
        discount_amount: totals.discountAmount,
        total_amount: totals.total,
        purchase_order_file: purchaseOrderFile || null,
        purchase_order_filename: purchaseOrderFilename || null,
        created_by: user?.id
      };

      if (orderType === 'internal') {
        delete (orderData as any).supplier_id;
      } else {
        delete (orderData as any).customer_id;
      }

      let orderId = order?.id;

      if (order?.id) {
        const { error: updateError } = await supabase
          .from('orders')
          .update(orderData)
          .eq('id', order.id);

        if (updateError) throw updateError;

        await supabase
          .from('order_items')
          .delete()
          .eq('order_id', order.id);
      } else {
        const { data: newOrder, error: insertError } = await supabase
          .from('orders')
          .insert([orderData])
          .select()
          .single();

        if (insertError) throw insertError;
        orderId = newOrder.id;
      }

      const itemsToInsert = items.map((item, index) => ({
        order_id: orderId,
        item_type: item.item_type || 'product',
        name: item.name,
        product_id: item.product_id || null,
        description: item.description || '',
        quantity: item.quantity,
        unit_price: item.unit_price,
        tax_rate: item.tax_rate || 0,
        discount_rate: item.discount_rate || 0,
        amount: item.total,
        total: item.total,
        order_index: index
      }));

      const { error: itemsError } = await supabase
        .from('order_items')
        .insert(itemsToInsert);

      if (itemsError) throw itemsError;

      await onSave();
    } catch (err: any) {
      setError(err.message || 'Une erreur est survenue');
    } finally {
      setLoading(false);
    }
  };

  const totals = calculateTotals();

  return (
    <div className="bg-white rounded-2xl shadow-lg border border-gray-200">
      <div className="flex items-center justify-between p-6 border-b border-gray-200">
        <h2 className="text-2xl font-bold text-dark">
          {order ? 'Modifier la Commande' : orderType === 'internal' ? 'Nouvelle Commande Client' : 'Nouveau Bon de Commande Fournisseur'}
        </h2>
        <button
          onClick={onClose}
          className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
        >
          <X size={24} className="text-gray-600" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="p-6 space-y-8">
        {error && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
            {error}
          </div>
        )}

        <div className="grid md:grid-cols-2 gap-6">
          <div>
            <h3 className="text-lg font-bold text-dark mb-4 flex items-center gap-2">
              <ShoppingCart size={20} className="text-primary" />
              Informations de la Commande
            </h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Numéro de commande
                </label>
                <input
                  type="text"
                  value={order?.order_number || nextOrderNumber}
                  disabled
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg bg-gray-50 text-gray-500"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  {orderType === 'internal' ? 'Client *' : 'Fournisseur *'}
                </label>
                <select
                  required
                  value={orderType === 'internal' ? formData.customer_id : formData.supplier_id}
                  onChange={(e) => setFormData({
                    ...formData,
                    [orderType === 'internal' ? 'customer_id' : 'supplier_id']: e.target.value
                  })}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
                >
                  <option value="">Sélectionner</option>
                  {customers.map((customer) => (
                    <option key={customer.id} value={customer.id}>
                      {customer.type === 'company' ? customer.company_name : customer.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Titre *
                </label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  placeholder="Titre de la commande"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Description
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={3}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary resize-none"
                  placeholder="Description de la commande"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Bon de commande client
                </label>
                {!purchaseOrderFile ? (
                  <div className="relative">
                    <input
                      type="file"
                      id="purchase-order-file"
                      accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                      onChange={handleFileUpload}
                      disabled={uploadingFile}
                      className="hidden"
                    />
                    <label
                      htmlFor="purchase-order-file"
                      className={`flex items-center justify-center gap-2 w-full px-4 py-3 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-primary hover:bg-blue-50 transition-colors ${
                        uploadingFile ? 'opacity-50 cursor-not-allowed' : ''
                      }`}
                    >
                      {uploadingFile ? (
                        <>
                          <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-primary"></div>
                          <span className="text-sm text-gray-600">Upload en cours...</span>
                        </>
                      ) : (
                        <>
                          <Upload size={20} className="text-gray-500" />
                          <span className="text-sm text-gray-600">Cliquer pour uploader (PDF, Image, Word)</span>
                        </>
                      )}
                    </label>
                    <p className="text-xs text-gray-500 mt-1">Max 5 MB</p>
                  </div>
                ) : (
                  <div className="flex items-center justify-between p-3 bg-blue-50 border border-blue-200 rounded-lg">
                    <div className="flex items-center gap-2 flex-1 min-w-0">
                      <FileText size={18} className="text-blue-600 flex-shrink-0" />
                      <span className="text-sm text-gray-700 truncate">{purchaseOrderFilename}</span>
                    </div>
                    <div className="flex items-center gap-2 ml-2">
                      <a
                        href={purchaseOrderFile}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-1.5 hover:bg-blue-100 rounded transition-colors"
                        title="Télécharger"
                      >
                        <Download size={16} className="text-blue-600" />
                      </a>
                      <button
                        type="button"
                        onClick={handleRemoveFile}
                        className="p-1.5 hover:bg-red-100 rounded transition-colors"
                        title="Supprimer"
                      >
                        <X size={16} className="text-red-600" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div>
            <h3 className="text-lg font-bold text-dark mb-4 flex items-center gap-2">
              <Calendar size={20} className="text-primary" />
              Dates et Paiement
            </h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Date de commande *
                </label>
                <input
                  type="date"
                  required
                  value={formData.order_date}
                  onChange={(e) => setFormData({ ...formData, order_date: e.target.value })}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Date de livraison prévue
                </label>
                <input
                  type="date"
                  value={formData.expected_delivery_date}
                  onChange={(e) => setFormData({ ...formData, expected_delivery_date: e.target.value })}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Devise
                </label>
                <select
                  value={formData.currency}
                  onChange={(e) => setFormData({ ...formData, currency: e.target.value })}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
                >
                  <option value="GNF">Franc Guinéen (GNF)</option>
                  <option value="MAD">Dirham Marocain (MAD)</option>
                  <option value="XOF">Franc CFA (XOF)</option>
                  <option value="EUR">Euro (EUR)</option>
                  <option value="USD">Dollar (USD)</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Méthode de paiement
                </label>
                <select
                  value={formData.payment_method}
                  onChange={(e) => setFormData({ ...formData, payment_method: e.target.value })}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
                >
                  <option value="virement">Virement bancaire</option>
                  <option value="cheque">Chèque</option>
                  <option value="cash">Espèces</option>
                  <option value="mobile">Lengo Pay</option>
                  <option value="carte">Carte bancaire</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Statut de paiement
                </label>
                <select
                  value={formData.payment_status}
                  onChange={(e) => setFormData({ ...formData, payment_status: e.target.value })}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
                >
                  <option value="unpaid">Non payé</option>
                  <option value="partial">Partiellement payé</option>
                  <option value="paid">Payé</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        <div>
          <h3 className="text-lg font-bold text-dark mb-4 flex items-center gap-2">
            <MapPin size={20} className="text-primary" />
            Adresse de Livraison
          </h3>
          <div className="grid md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Pays
              </label>
              <input
                type="text"
                value={formData.shipping_country}
                onChange={(e) => setFormData({ ...formData, shipping_country: e.target.value })}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
                placeholder="Pays"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Ville
              </label>
              <input
                type="text"
                value={formData.shipping_city}
                onChange={(e) => setFormData({ ...formData, shipping_city: e.target.value })}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
                placeholder="Ville"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Adresse
              </label>
              <input
                type="text"
                value={formData.shipping_address}
                onChange={(e) => setFormData({ ...formData, shipping_address: e.target.value })}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
                placeholder="Adresse de livraison"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                <Truck className="inline mr-1" size={16} />
                Méthode de livraison
              </label>
              <select
                value={formData.delivery_method}
                onChange={(e) => setFormData({ ...formData, delivery_method: e.target.value })}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
              >
                <option value="physical">Livraison physique</option>
                <option value="digital">Livraison numerique</option>
                <option value="mixed">Mixte (physique + numerique)</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                <Truck className="inline mr-1" size={16} />
                Numéro de suivi
              </label>
              <input
                type="text"
                value={formData.tracking_number}
                readOnly
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg bg-gray-50 text-gray-600 cursor-not-allowed"
                placeholder="Auto-généré automatiquement"
              />
            </div>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold text-dark flex items-center gap-2">
              <DollarSign size={20} className="text-primary" />
              Articles de la Commande
            </h3>
            <button
              type="button"
              onClick={addItem}
              className="flex items-center gap-2 px-4 py-2 bg-primary/10 text-primary rounded-lg hover:bg-primary/20 transition-colors font-semibold"
            >
              <Plus size={18} />
              Ajouter un article
            </button>
          </div>

          <div className="space-y-4">
            {items.map((item, index) => (
              <div key={index} className="p-4 border-2 border-gray-200 rounded-xl space-y-3">
                <div className="grid md:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">
                      Type
                    </label>
                    <select
                      value={item.item_type}
                      onChange={(e) => {
                        const newType = e.target.value as 'product' | 'service';
                        updateItemTotal(index, {
                          item_type: newType,
                          product_id: '',
                          name: '',
                          description: '',
                          unit_price: 0,
                          tax_rate: 18
                        });
                      }}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary"
                      disabled={!hasProducts() || !hasServices()}
                    >
                      {hasProducts() && <option value="product">Produit</option>}
                      {hasServices() && <option value="service">Service</option>}
                    </select>
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-xs font-semibold text-gray-600 mb-1">
                      {item.item_type === 'product' ? 'Produit' : 'Service'} *
                    </label>
                    <div className="flex gap-2">
                      <select
                        required
                        value={item.product_id || ''}
                        onChange={(e) => handleProductSelect(index, e.target.value)}
                        className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary"
                      >
                        <option value="">Sélectionner...</option>
                        {products
                          .filter(p => p.type === item.item_type)
                          .map((product) => (
                            <option key={product.id} value={product.id}>
                              {product.code ? `[${product.code}] ` : ''}{product.name}
                            </option>
                          ))}
                      </select>
                    </div>
                    {item.name && (
                      <div className="mt-1 text-xs text-gray-600 font-medium">
                        Sélectionné: {item.name}
                      </div>
                    )}
                  </div>

                  <div className="flex justify-end items-start">
                    {items.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeItem(index)}
                        className="p-2 hover:bg-red-50 rounded-lg transition-colors"
                        title="Supprimer"
                      >
                        <Trash2 size={18} className="text-red-600" />
                      </button>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">
                    Description
                  </label>
                  <input
                    type="text"
                    value={item.description}
                    onChange={(e) => updateItemTotal(index, { description: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary"
                    placeholder="Description"
                  />
                </div>

                <div className="grid grid-cols-5 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">
                      Quantité
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={item.quantity}
                      onFocus={handleFocus}
                      onChange={(e) => updateItemTotal(index, { quantity: parseFloat(e.target.value) || 0 })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">
                      Prix U. HT
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={item.unit_price}
                      onFocus={handleFocus}
                      onChange={(e) => updateItemTotal(index, { unit_price: parseFloat(e.target.value) || 0 })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">
                      Remise (%)
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.01"
                      value={item.discount_rate}
                      onFocus={handleFocus}
                      onChange={(e) => updateItemTotal(index, { discount_rate: parseFloat(e.target.value) || 0 })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">
                      TVA (%)
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.01"
                      value={item.tax_rate}
                      onFocus={handleFocus}
                      onChange={(e) => updateItemTotal(index, { tax_rate: parseFloat(e.target.value) || 0 })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">
                      Total
                    </label>
                    <input
                      type="text"
                      value={item.total.toFixed(2)}
                      disabled
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-gray-50 font-semibold"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 bg-gradient-to-br from-primary/5 to-secondary/5 rounded-xl p-6">
            <div className="space-y-3 max-w-md ml-auto">
              <div className="flex justify-between text-gray-700">
                <span>Sous-total HT:</span>
                <span className="font-semibold">{totals.subtotal.toFixed(2)} {formData.currency}</span>
              </div>
              <div className="flex justify-between text-gray-700">
                <span>Remise:</span>
                <span className="font-semibold text-orange-600">-{totals.discountAmount.toFixed(2)} {formData.currency}</span>
              </div>
              <div className="flex justify-between text-gray-700">
                <span>TVA:</span>
                <span className="font-semibold">{totals.taxAmount.toFixed(2)} {formData.currency}</span>
              </div>
              <div className="flex justify-between text-gray-700">
                <div>
                  <label className="text-sm mr-2">Frais de livraison:</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={formData.shipping_cost}
                    onChange={(e) => setFormData({ ...formData, shipping_cost: parseFloat(e.target.value) || 0 })}
                    className="w-32 px-2 py-1 border border-gray-300 rounded text-sm"
                  />
                </div>
                <span className="font-semibold">{parseFloat(formData.shipping_cost.toString()).toFixed(2)} {formData.currency}</span>
              </div>
              <div className="flex justify-between text-xl font-bold text-dark pt-3 border-t-2 border-gray-300">
                <span>Total TTC:</span>
                <span className="text-primary">{totals.total.toFixed(2)} {formData.currency}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Notes
            </label>
            <textarea
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              rows={4}
              className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary resize-none"
              placeholder="Notes pour le client/fournisseur"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Notes internes
            </label>
            <textarea
              value={formData.internal_notes}
              onChange={(e) => setFormData({ ...formData, internal_notes: e.target.value })}
              rows={4}
              className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary resize-none"
              placeholder="Notes internes (non visibles par le client/fournisseur)"
            />
          </div>
        </div>

        <div className="flex gap-4 pt-6 border-t border-gray-200">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 px-6 py-3 border-2 border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-semibold"
          >
            Annuler
          </button>
          <button
            type="submit"
            disabled={loading}
            className="flex-1 px-6 py-3 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors font-semibold disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            <Save size={20} />
            {loading ? 'Enregistrement...' : order ? 'Mettre à jour' : 'Créer la commande'}
          </button>
        </div>
      </form>
    </div>
  );
}
