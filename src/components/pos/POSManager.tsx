import { useState, useEffect } from 'react';
import { ShoppingCart, Plus, Minus, Trash2, DollarSign, User, X, Search, Package, Grid, List, CreditCard, Wallet, Smartphone, CheckCircle2, Printer } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { formatCurrency } from '../../utils/formatCurrency';

interface Product {
  id: string;
  name: string;
  unit_price: number;
  stock_quantity: number;
  sku?: string;
  category?: string;
}

interface Customer {
  id: string;
  name: string;
  email?: string;
  phone?: string;
}

interface CartItem {
  product: Product;
  quantity: number;
  subtotal: number;
}

type PaymentMethod = 'cash' | 'card' | 'mobile';

export default function POSManager() {
  const { user } = useAuth();

  const [companyId, setCompanyId] = useState<string>('');
  const [products, setProducts] = useState<Product[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [loading, setLoading] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [amountPaid, setAmountPaid] = useState('');
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    loadCompanyId();
  }, [user]);

  useEffect(() => {
    if (companyId) {
      loadProducts();
      loadCustomers();
    }
  }, [companyId]);

  const loadCompanyId = async () => {
    if (!user) return;
    const { data } = await supabase
      .from('profiles')
      .select('company_id')
      .eq('id', user.id)
      .single();
    if (data?.company_id) {
      setCompanyId(data.company_id);
    }
  };

  const loadProducts = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .eq('company_id', companyId)
        .eq('is_active', true)
        .gt('stock_quantity', 0)
        .order('name');

      if (error) throw error;
      setProducts(data || []);
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  const loadCustomers = async () => {
    const { data } = await supabase
      .from('customers')
      .select('id, name, email, phone')
      .eq('company_id', companyId)
      .order('name')
      .limit(50);

    if (data) {
      setCustomers(data);
    }
  };

  const addToCart = (product: Product) => {
    const existingItem = cart.find(item => item.product.id === product.id);

    if (existingItem) {
      if (existingItem.quantity >= product.stock_quantity) {
        alert('Stock insuffisant');
        return;
      }

      setCart(cart.map(item =>
        item.product.id === product.id
          ? {
              ...item,
              quantity: item.quantity + 1,
              subtotal: (item.quantity + 1) * product.unit_price
            }
          : item
      ));
    } else {
      setCart([...cart, {
        product,
        quantity: 1,
        subtotal: product.unit_price
      }]);
    }
  };

  const updateQuantity = (productId: string, newQuantity: number) => {
    const item = cart.find(i => i.product.id === productId);
    if (!item) return;

    if (newQuantity <= 0) {
      removeFromCart(productId);
      return;
    }

    if (newQuantity > item.product.stock_quantity) {
      alert('Stock insuffisant');
      return;
    }

    setCart(cart.map(item =>
      item.product.id === productId
        ? {
            ...item,
            quantity: newQuantity,
            subtotal: newQuantity * item.product.unit_price
          }
        : item
    ));
  };

  const removeFromCart = (productId: string) => {
    setCart(cart.filter(item => item.product.id !== productId));
  };

  const clearCart = () => {
    setCart([]);
    setSelectedCustomer(null);
    setAmountPaid('');
  };

  const getCartTotal = () => {
    return cart.reduce((sum, item) => sum + item.subtotal, 0);
  };

  const getChange = () => {
    const total = getCartTotal();
    const paid = parseFloat(amountPaid) || 0;
    return paid - total;
  };

  const handleCheckout = () => {
    if (cart.length === 0) {
      alert('Le panier est vide');
      return;
    }
    setShowPaymentModal(true);
  };

  const processPayment = async () => {
    if (!companyId) return;

    const total = getCartTotal();
    const paid = parseFloat(amountPaid) || 0;

    if (paymentMethod === 'cash' && paid < total) {
      alert('Montant insuffisant');
      return;
    }

    setProcessing(true);

    try {
      const invoiceNumber = `INV-${Date.now()}`;

      const { data: invoice, error: invoiceError } = await supabase
        .from('invoices')
        .insert({
          company_id: companyId,
          customer_id: selectedCustomer?.id,
          invoice_number: invoiceNumber,
          date: new Date().toISOString(),
          due_date: new Date().toISOString(),
          subtotal: total,
          tax_amount: 0,
          total_amount: total,
          amount_paid: paymentMethod === 'cash' ? paid : total,
          balance_due: 0,
          status: 'paid',
          payment_method: paymentMethod,
          notes: 'Vente POS'
        })
        .select()
        .single();

      if (invoiceError) throw invoiceError;

      const invoiceItems = cart.map(item => ({
        invoice_id: invoice.id,
        product_id: item.product.id,
        description: item.product.name,
        quantity: item.quantity,
        unit_price: item.product.unit_price,
        total: item.subtotal
      }));

      const { error: itemsError } = await supabase
        .from('invoice_items')
        .insert(invoiceItems);

      if (itemsError) throw itemsError;

      for (const item of cart) {
        await supabase
          .from('products')
          .update({
            stock_quantity: item.product.stock_quantity - item.quantity
          })
          .eq('id', item.product.id);
      }

      if (paymentMethod === 'cash' || paymentMethod === 'card') {
        await supabase
          .from('payments')
          .insert({
            company_id: companyId,
            invoice_id: invoice.id,
            customer_id: selectedCustomer?.id,
            amount: paymentMethod === 'cash' ? paid : total,
            payment_method: paymentMethod,
            payment_date: new Date().toISOString(),
            status: 'completed'
          });
      }

      alert('Vente enregistrée avec succès');

      clearCart();
      setShowPaymentModal(false);
      loadProducts();

    } catch (error) {
      alert('Erreur lors du traitement du paiement');
    } finally {
      setProcessing(false);
    }
  };

  const filteredProducts = products.filter(product =>
    product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    product.sku?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-black text-dark mb-2">Point de Vente (POS)</h1>
          <p className="text-gray-600">Système de caisse pour ventes rapides</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white rounded-2xl shadow-sm border-2 border-gray-100 p-6">
            <div className="flex items-center gap-4 mb-4">
              <div className="flex-1 relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Rechercher un produit..."
                  className="w-full pl-12 pr-4 py-3 rounded-xl border-2 border-gray-200 focus:border-primary focus:ring-4 focus:ring-primary/10 outline-none transition"
                />
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setViewMode('grid')}
                  className={`p-3 rounded-xl transition ${
                    viewMode === 'grid'
                      ? 'bg-primary text-white'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  <Grid size={20} />
                </button>
                <button
                  onClick={() => setViewMode('list')}
                  className={`p-3 rounded-xl transition ${
                    viewMode === 'list'
                      ? 'bg-primary text-white'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  <List size={20} />
                </button>
              </div>
            </div>

            {loading ? (
              <div className="text-center py-12">
                <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto"></div>
              </div>
            ) : (
              <div className={viewMode === 'grid' ? 'grid grid-cols-2 sm:grid-cols-3 gap-4' : 'space-y-2'}>
                {filteredProducts.map((product) => (
                  <button
                    key={product.id}
                    onClick={() => addToCart(product)}
                    className={`${
                      viewMode === 'grid'
                        ? 'p-4 rounded-xl border-2 border-gray-200 hover:border-primary hover:shadow-lg transition text-left'
                        : 'flex items-center gap-4 p-4 rounded-xl border-2 border-gray-200 hover:border-primary hover:shadow-lg transition'
                    }`}
                  >
                    <div className={`${viewMode === 'grid' ? 'w-12 h-12 mx-auto mb-3' : 'w-12 h-12'} bg-primary/10 rounded-xl flex items-center justify-center`}>
                      <Package className="text-primary" size={24} />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-bold text-dark mb-1">{product.name}</h3>
                      <p className="text-lg font-bold text-primary">{formatCurrency(product.unit_price)}</p>
                      <p className="text-xs text-gray-500">Stock: {product.stock_quantity}</p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="space-y-4">
          <div className="bg-white rounded-2xl shadow-sm border-2 border-gray-100 p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-dark flex items-center gap-2">
                <ShoppingCart size={24} className="text-primary" />
                Panier
              </h2>
              {cart.length > 0 && (
                <button
                  onClick={clearCart}
                  className="text-red-600 hover:text-red-700 transition"
                >
                  <Trash2 size={20} />
                </button>
              )}
            </div>

            {selectedCustomer && (
              <div className="mb-4 p-3 bg-primary/5 rounded-xl flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <User size={16} className="text-primary" />
                  <span className="text-sm font-semibold">{selectedCustomer.name}</span>
                </div>
                <button
                  onClick={() => setSelectedCustomer(null)}
                  className="text-gray-500 hover:text-gray-700"
                >
                  <X size={16} />
                </button>
              </div>
            )}

            {!selectedCustomer && customers.length > 0 && (
              <div className="mb-4">
                <select
                  onChange={(e) => {
                    const customer = customers.find(c => c.id === e.target.value);
                    setSelectedCustomer(customer || null);
                  }}
                  className="w-full px-4 py-2 rounded-xl border-2 border-gray-200 focus:border-primary focus:ring-4 focus:ring-primary/10 outline-none transition"
                >
                  <option value="">Sélectionner un client (optionnel)</option>
                  {customers.map((customer) => (
                    <option key={customer.id} value={customer.id}>
                      {customer.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="space-y-2 mb-4 max-h-96 overflow-y-auto">
              {cart.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                  <ShoppingCart size={48} className="mx-auto mb-3 opacity-20" />
                  <p>Panier vide</p>
                </div>
              ) : (
                cart.map((item) => (
                  <div key={item.product.id} className="p-3 bg-gray-50 rounded-xl">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex-1">
                        <h3 className="font-semibold text-dark">{item.product.name}</h3>
                        <p className="text-sm text-gray-600">{formatCurrency(item.product.unit_price)} × {item.quantity}</p>
                      </div>
                      <button
                        onClick={() => removeFromCart(item.product.id)}
                        className="text-red-600 hover:text-red-700 transition"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => updateQuantity(item.product.id, item.quantity - 1)}
                          className="w-8 h-8 bg-gray-200 hover:bg-gray-300 rounded-lg flex items-center justify-center transition"
                        >
                          <Minus size={16} />
                        </button>
                        <span className="w-12 text-center font-bold">{item.quantity}</span>
                        <button
                          onClick={() => updateQuantity(item.product.id, item.quantity + 1)}
                          className="w-8 h-8 bg-primary hover:bg-primary/90 text-white rounded-lg flex items-center justify-center transition"
                        >
                          <Plus size={16} />
                        </button>
                      </div>
                      <p className="text-lg font-bold text-primary">{formatCurrency(item.subtotal)}</p>
                    </div>
                  </div>
                ))
              )}
            </div>

            {cart.length > 0 && (
              <>
                <div className="border-t-2 border-gray-200 pt-4 mb-4">
                  <div className="flex items-center justify-between text-2xl font-bold">
                    <span>Total</span>
                    <span className="text-primary">{formatCurrency(getCartTotal())}</span>
                  </div>
                </div>

                <button
                  onClick={handleCheckout}
                  className="w-full bg-primary hover:bg-primary/90 text-white py-4 rounded-xl font-bold text-lg shadow-lg transition flex items-center justify-center gap-2"
                >
                  <DollarSign size={24} />
                  Paiement
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {showPaymentModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
            <div className="p-6 border-b-2 border-gray-100">
              <h2 className="text-2xl font-bold text-dark">Paiement</h2>
            </div>

            <div className="p-6 space-y-6">
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-3">
                  Mode de paiement
                </label>
                <div className="grid grid-cols-3 gap-3">
                  <button
                    onClick={() => setPaymentMethod('cash')}
                    className={`p-4 rounded-xl border-2 transition flex flex-col items-center gap-2 ${
                      paymentMethod === 'cash'
                        ? 'border-primary bg-primary/5'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <Wallet className={paymentMethod === 'cash' ? 'text-primary' : 'text-gray-600'} size={24} />
                    <span className="text-sm font-semibold">Espèces</span>
                  </button>
                  <button
                    onClick={() => setPaymentMethod('card')}
                    className={`p-4 rounded-xl border-2 transition flex flex-col items-center gap-2 ${
                      paymentMethod === 'card'
                        ? 'border-primary bg-primary/5'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <CreditCard className={paymentMethod === 'card' ? 'text-primary' : 'text-gray-600'} size={24} />
                    <span className="text-sm font-semibold">Carte</span>
                  </button>
                  <button
                    onClick={() => setPaymentMethod('mobile')}
                    className={`p-4 rounded-xl border-2 transition flex flex-col items-center gap-2 ${
                      paymentMethod === 'mobile'
                        ? 'border-primary bg-primary/5'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <Smartphone className={paymentMethod === 'mobile' ? 'text-primary' : 'text-gray-600'} size={24} />
                    <span className="text-sm font-semibold">Mobile</span>
                  </button>
                </div>
              </div>

              <div className="bg-gray-50 rounded-xl p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-gray-600">Total à payer</span>
                  <span className="text-2xl font-bold text-primary">{formatCurrency(getCartTotal())}</span>
                </div>
              </div>

              {paymentMethod === 'cash' && (
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">
                    Montant reçu
                  </label>
                  <input
                    type="number"
                    value={amountPaid}
                    onChange={(e) => setAmountPaid(e.target.value)}
                    placeholder="0.00"
                    className="w-full px-4 py-3 rounded-xl border-2 border-gray-200 focus:border-primary focus:ring-4 focus:ring-primary/10 outline-none transition text-lg font-bold"
                    autoFocus
                  />
                  {amountPaid && parseFloat(amountPaid) >= getCartTotal() && (
                    <div className="mt-3 p-3 bg-green-50 rounded-xl">
                      <div className="flex items-center justify-between">
                        <span className="text-gray-700 font-semibold">Monnaie à rendre</span>
                        <span className="text-xl font-bold text-green-600">
                          {formatCurrency(getChange())}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="p-6 border-t-2 border-gray-100 flex gap-3">
              <button
                onClick={() => {
                  setShowPaymentModal(false);
                  setAmountPaid('');
                }}
                disabled={processing}
                className="flex-1 px-6 py-3 rounded-xl border-2 border-gray-300 hover:bg-gray-50 transition font-semibold disabled:opacity-50"
              >
                Annuler
              </button>
              <button
                onClick={processPayment}
                disabled={processing || (paymentMethod === 'cash' && (!amountPaid || parseFloat(amountPaid) < getCartTotal()))}
                className="flex-1 bg-primary hover:bg-primary/90 text-white px-6 py-3 rounded-xl font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {processing ? (
                  <>
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    Traitement...
                  </>
                ) : (
                  <>
                    <CheckCircle2 size={20} />
                    Confirmer
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
