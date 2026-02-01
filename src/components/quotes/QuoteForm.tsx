import { useState, useEffect } from 'react';
import { X, Save, Plus, Trash2, FileText, User, Calendar, DollarSign } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { useCompanyCurrency } from '../../hooks/useCompanyCurrency';
import { useCompanyModules } from '../../hooks/useCompanyModules';
import { useNumberInput } from '../../hooks/useNumberInput';
import ModificationHistory from '../common/ModificationHistory';

interface QuoteItem {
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
}

interface QuoteFormProps {
  quote?: any;
  onClose: () => void;
  onSave: () => void;
}

export default function QuoteForm({ quote, onClose, onSave }: QuoteFormProps) {
  const { user } = useAuth();
  const { currency: companyCurrency } = useCompanyCurrency();
  const { handleFocus } = useNumberInput();
  const { hasProducts, hasServices } = useCompanyModules();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [customers, setCustomers] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [services, setServices] = useState<any[]>([]);
  const [nextQuoteNumber, setNextQuoteNumber] = useState('');

  const [formData, setFormData] = useState({
    customer_id: '',
    title: '',
    description: '',
    status: 'draft',
    issue_date: new Date().toISOString().split('T')[0],
    expiry_date: '',
    valid_until: '',
    currency: companyCurrency,
    payment_terms: '30 jours',
    payment_method: 'Virement bancaire',
    notes: '',
    terms_conditions: ''
  });

  const [items, setItems] = useState<QuoteItem[]>([]);

  // Initialiser le premier item avec le bon type selon les modules
  useEffect(() => {
    
    if (items.length === 0 && !quote) {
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
        order_index: 0
      }]);
    }

    // Corriger le type du premier article si les modules ont changé
    if (items.length === 1 && !quote && items[0].name === '' && items[0].product_id === undefined) {
      const correctType = hasServices() && !hasProducts() ? 'service' : 'product';
      if (items[0].item_type !== correctType) {
                setItems([{ ...items[0], item_type: correctType }]);
      }
    }
  }, [quote, hasProducts, hasServices, items]);

  useEffect(() => {
    if (companyCurrency && !quote) {
      setFormData(prev => ({ ...prev, currency: companyCurrency }));
    }
  }, [companyCurrency, quote]);

  useEffect(() => {
    fetchCustomers();
    fetchProductsAndServices();
    fetchCompanySettings();
    if (!quote?.id) {
      generateNextQuoteNumber();
    }
    if (quote) {
      setFormData({
        customer_id: quote.customer_id || '',
        title: quote.title || `DEVIS | ${quote.quote_number}`,
        description: quote.description || '',
        status: quote.status || 'draft',
        issue_date: quote.issue_date || new Date().toISOString().split('T')[0],
        expiry_date: quote.expiry_date || '',
        valid_until: quote.valid_until || '',
        currency: quote.currency || companyCurrency,
        payment_terms: quote.payment_terms || '30 jours',
        payment_method: quote.payment_method || 'Virement bancaire',
        notes: quote.notes || '',
        terms_conditions: quote.terms_conditions || ''
      });
      fetchQuoteItems(quote.id);
    }
  }, [quote]);

  const fetchCustomers = async () => {
    try {
      const { data: profileData } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user?.id)
        .maybeSingle();

      if (!profileData?.company_id) return;

      const { data, error } = await supabase
        .from('customers')
        .select('id, name, company_name, type')
        .eq('company_id', profileData.company_id)
        .eq('status', 'client')
        .order('name');

      if (error) throw error;
      setCustomers(data || []);
    } catch (error) {
    }
  };

  const fetchProductsAndServices = async () => {
    try {
      
      const { data: profileData } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user?.id)
        .maybeSingle();

      if (!profileData?.company_id) return;

      const { data: productsData, error: productsError } = await supabase
        .from('products')
        .select('id, name, description, code, unit_price, tax_rate')
        .eq('company_id', profileData.company_id)
        .eq('type', 'product')
        .eq('is_active', true)
        .order('name');

      const { data: servicesData, error: servicesError } = await supabase
        .from('products')
        .select('id, name, description, code, unit_price, tax_rate')
        .eq('company_id', profileData.company_id)
        .eq('type', 'service')
        .eq('is_active', true)
        .order('name');

      if (productsError) throw productsError;
      if (servicesError) throw servicesError;

      
      setProducts(productsData || []);
      setServices(servicesData || []);
    } catch (error) {
          }
  };

  const fetchCompanySettings = async () => {
    try {
      const { data: profileData } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user?.id)
        .maybeSingle();

      if (!profileData?.company_id) return;

      const { data: settings, error } = await supabase
        .from('company_settings')
        .select('sales_conditions')
        .eq('company_id', profileData.company_id)
        .maybeSingle();

      if (error) throw error;

      // Charger automatiquement les conditions générales uniquement pour les nouveaux devis
      if (settings?.sales_conditions && !quote?.id) {
        setFormData(prev => ({ ...prev, terms_conditions: settings.sales_conditions }));
      }
    } catch (error) {
    }
  };

  const fetchQuoteItems = async (quoteId: string) => {
    try {
      const { data, error } = await supabase
        .from('quote_items')
        .select('*')
        .eq('quote_id', quoteId)
        .order('order_index');

      if (error) throw error;
      if (data && data.length > 0) {
        setItems(data.map(item => ({
          id: item.id,
          item_type: item.item_type || 'product',
          name: item.name || '',
          description: item.description || '',
          quantity: item.quantity || 1,
          unit_price: item.unit_price || 0,
          tax_rate: item.tax_rate || 0,
          discount_rate: item.discount_rate || 0,
          total: item.total || 0,
          order_index: item.order_index || 0
        })));
      }
    } catch (error) {
    }
  };

  const generateNextQuoteNumber = async () => {
    try {
      const { data: profileData } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user?.id)
        .maybeSingle();

      if (!profileData?.company_id) return;

      const { count } = await supabase
        .from('quotes')
        .select('*', { count: 'exact', head: true })
        .eq('company_id', profileData.company_id);

      const year = new Date().getFullYear();
      const number = `DEV${year}-${String((count || 0) + 1).padStart(5, '0')}`;
      setNextQuoteNumber(number);
      setFormData(prev => ({ ...prev, title: `DEVIS | ${number}` }));
    } catch (error) {
    }
  };

  const calculateItemTotal = (item: QuoteItem) => {
    const subtotal = item.quantity * item.unit_price;
    const discountAmount = (subtotal * item.discount_rate) / 100;
    const afterDiscount = subtotal - discountAmount;
    const taxAmount = (afterDiscount * item.tax_rate) / 100;
    return afterDiscount + taxAmount;
  };

  const updateItemTotal = (index: number, updatedItem: Partial<QuoteItem>) => {
    const newItems = [...items];
    newItems[index] = { ...newItems[index], ...updatedItem };
    newItems[index].total = calculateItemTotal(newItems[index]);
    setItems(newItems);
  };

  const handleProductServiceSelect = (index: number, productId: string) => {
    if (!productId) return;

    const item = items[index];
    const catalog = item.item_type === 'product' ? products : services;
    const selected = catalog.find(p => p.id === productId);

    if (selected) {
      updateItemTotal(index, {
        name: selected.name,
        description: selected.description || '',
        unit_price: selected.unit_price || 0,
        tax_rate: selected.tax_rate || 18
      });
    }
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
        order_index: items.length
      }
    ]);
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

    const total = subtotal + taxAmount;

    return { subtotal, taxAmount, discountAmount, total };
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
        throw new Error('Veuillez ajouter au moins un article au devis');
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

      const quoteData = {
        company_id: profileData.company_id,
        customer_id: formData.customer_id,
        quote_number: quote?.quote_number || nextQuoteNumber,
        title: formData.title,
        description: formData.description,
        status: formData.status,
        issue_date: formData.issue_date,
        expiry_date: formData.expiry_date || null,
        valid_until: formData.valid_until || null,
        subtotal: totals.subtotal,
        tax_amount: totals.taxAmount,
        discount_amount: totals.discountAmount,
        total_amount: totals.total,
        currency: formData.currency,
        payment_terms: formData.payment_terms,
        payment_method: formData.payment_method,
        notes: formData.notes,
        terms_conditions: formData.terms_conditions,
        created_by: user?.id
      };

      let quoteId = quote?.id;

      if (quote?.id) {
        const { error: updateError } = await supabase
          .from('quotes')
          .update({ ...quoteData, updated_by: user?.id })
          .eq('id', quote.id);

        if (updateError) throw updateError;

        await supabase
          .from('quote_items')
          .delete()
          .eq('quote_id', quote.id);
      } else {
        const { data: newQuote, error: insertError } = await supabase
          .from('quotes')
          .insert([quoteData])
          .select()
          .single();

        if (insertError) throw insertError;
        quoteId = newQuote.id;
      }

      const itemsToInsert = validItems.map((item, index) => ({
        quote_id: quoteId,
        item_type: item.item_type,
        name: item.name.trim(),
        description: item.description?.trim() || '',
        quantity: item.quantity,
        unit_price: item.unit_price,
        tax_rate: item.tax_rate,
        discount_rate: item.discount_rate,
        total: item.total,
        order_index: index,
        amount: item.unit_price * item.quantity
      }));


      const { data: insertedItems, error: itemsError } = await supabase
        .from('quote_items')
        .insert(itemsToInsert)
        .select();

      if (itemsError) {
        throw itemsError;
      }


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
          {quote ? 'Modifier le Devis' : 'Nouveau Devis'}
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
              <FileText size={20} className="text-primary" />
              Informations du Devis
            </h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Numéro de devis
                </label>
                <input
                  type="text"
                  value={quote?.quote_number || nextQuoteNumber}
                  disabled
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg bg-gray-50 text-gray-500"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Client *
                </label>
                <select
                  required
                  value={formData.customer_id}
                  onChange={(e) => setFormData({ ...formData, customer_id: e.target.value })}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
                >
                  <option value="">Sélectionner un client</option>
                  {customers.map((customer) => (
                    <option key={customer.id} value={customer.id}>
                      {customer.type === 'company' ? customer.company_name : customer.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Titre
                </label>
                <input
                  type="text"
                  value={formData.title}
                  disabled
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg bg-gray-50 text-gray-700 font-semibold"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Mode de règlement
                </label>
                <select
                  value={formData.payment_method}
                  onChange={(e) => setFormData({ ...formData, payment_method: e.target.value })}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
                >
                  <option value="Virement bancaire">Virement bancaire</option>
                  <option value="Lengo Pay">Lengo Pay</option>
                  <option value="Paiement en ligne">Paiement en ligne</option>
                  <option value="Espèce">Espèce</option>
                </select>
              </div>

            </div>
          </div>

          <div>
            <h3 className="text-lg font-bold text-dark mb-4 flex items-center gap-2">
              <Calendar size={20} className="text-primary" />
              Dates et Conditions
            </h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Date d'émission *
                </label>
                <input
                  type="date"
                  required
                  value={formData.issue_date}
                  onChange={(e) => setFormData({ ...formData, issue_date: e.target.value })}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Valide jusqu'au
                </label>
                <input
                  type="date"
                  value={formData.valid_until}
                  onChange={(e) => setFormData({ ...formData, valid_until: e.target.value })}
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
                  Conditions de règlement
                </label>
                <input
                  type="text"
                  value={formData.payment_terms}
                  onChange={(e) => setFormData({ ...formData, payment_terms: e.target.value })}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  placeholder="Ex: 30 jours, A réception, etc."
                />
              </div>
            </div>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold text-dark flex items-center gap-2">
              <DollarSign size={20} className="text-primary" />
              Lignes du Devis
            </h3>
            <button
              type="button"
              onClick={addItem}
              className="flex items-center gap-2 px-4 py-2 bg-primary/10 text-primary rounded-lg hover:bg-primary/20 transition-colors font-semibold"
            >
              <Plus size={18} />
              Ajouter une ligne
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
                      onChange={(e) => updateItemTotal(index, { item_type: e.target.value as 'product' | 'service' })}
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
                        value={item.name ? (item.item_type === 'product' ? products : services).find(p => p.name === item.name)?.id || '' : ''}
                        onChange={(e) => {
                          if (e.target.value) {
                            handleProductServiceSelect(index, e.target.value);
                          }
                        }}
                        className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary"
                      >
                        <option value="">Sélectionner...</option>
                        {(item.item_type === 'product' ? products : services).map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.code ? `[${p.code}] ` : ''}{p.name}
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

                  <div className="flex justify-end">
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
            <div className="max-w-2xl ml-auto">
              <div className="grid grid-cols-3 gap-4 mb-4">
                <div className="text-center">
                  <div className="text-sm text-gray-600 mb-1">Sous-total HT</div>
                  <div className="font-semibold text-gray-700">{totals.subtotal.toFixed(2)} {formData.currency}</div>
                </div>
                <div className="text-center">
                  <div className="text-sm text-gray-600 mb-1">Remise</div>
                  <div className="font-semibold text-orange-600">-{totals.discountAmount.toFixed(2)} {formData.currency}</div>
                </div>
                <div className="text-center">
                  <div className="text-sm text-gray-600 mb-1">TVA</div>
                  <div className="font-semibold text-gray-700">{totals.taxAmount.toFixed(2)} {formData.currency}</div>
                </div>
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
              placeholder="Notes internes"
            />
          </div>

        </div>

        {/* Historique des modifications (uniquement en mode édition) */}
        {quote?.id && (
          <div className="mt-6 pt-6 border-t border-gray-200">
            <ModificationHistory tableName="quotes" recordId={quote.id} showCompact={true} />
          </div>
        )}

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
            {loading ? 'Enregistrement...' : quote ? 'Mettre à jour' : 'Créer le devis'}
          </button>
        </div>
      </form>
    </div>
  );
}
