import { useState, useEffect } from 'react';
import { X, Save, Plus, Trash2, Receipt, User, Calendar, DollarSign } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { useCompanyCurrency } from '../../hooks/useCompanyCurrency';
import { useCompanyModules } from '../../hooks/useCompanyModules';
import { getTaxLabels } from '../../utils/accountingSystem';
import { useNumberInput } from '../../hooks/useNumberInput';
import PaymentScheduleManager from './PaymentScheduleManager';
import ModificationHistory from '../common/ModificationHistory';

interface InvoiceItem {
  id?: string;
  item_type: 'product' | 'service';
  product_id?: string;
  name: string;
  description: string;
  quantity: number;
  unit_price: number;
  tax_rate: number;
  discount_rate: number;
  total: number;
  order_index: number;
}

interface InvoiceFormProps {
  invoice?: any;
  onClose: () => void;
  onSave: () => void;
}

export default function InvoiceForm({ invoice, onClose, onSave }: InvoiceFormProps) {
  const { user } = useAuth();
  const { currency: companyCurrency } = useCompanyCurrency();
  const { handleFocus } = useNumberInput();
  const { hasProducts, hasServices } = useCompanyModules();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [customers, setCustomers] = useState<any[]>([]);
  const [banks, setBanks] = useState<any[]>([]);
  const [projects, setProjects] = useState<any[]>([]);
  const [predefinedProducts, setPredefinedProducts] = useState<any[]>([]);
  const [predefinedServices, setPredefinedServices] = useState<any[]>([]);
  const [nextInvoiceNumber, setNextInvoiceNumber] = useState('');
  const [companyCountry, setCompanyCountry] = useState('');
  const [defaultVatRate, setDefaultVatRate] = useState(18);

  const [formData, setFormData] = useState({
    customer_id: '',
    title: '',
    description: '',
    status: 'draft',
    issue_date: new Date().toISOString().split('T')[0],
    due_date: '',
    currency: companyCurrency,
    payment_method: 'Virement bancaire',
    payment_terms: '30 jours',
    bank: '',
    project: '',
    notes: '',
    terms_conditions: ''
  });

  const [items, setItems] = useState<InvoiceItem[]>([]);
  const [paymentSchedules, setPaymentSchedules] = useState<any[]>([]);
  const [paymentType, setPaymentType] = useState<'full' | 'installments'>('full');
  const [installmentPlan, setInstallmentPlan] = useState<string | undefined>(undefined);

  useEffect(() => {
    loadCompanyCountry();
  }, [user]);

  useEffect(() => {
    if (companyCurrency && !invoice) {
      setFormData(prev => ({ ...prev, currency: companyCurrency }));
    }
  }, [companyCurrency, invoice]);

  useEffect(() => {
    
    if (defaultVatRate && items.length === 0 && !invoice) {
      const defaultType = hasServices() && !hasProducts() ? 'service' : 'product';
      
      setItems([{
        item_type: defaultType,
        name: '',
        description: '',
        quantity: 1,
        unit_price: 0,
        tax_rate: defaultVatRate,
        discount_rate: 0,
        total: 0,
        order_index: 0
      }]);
    }

    // Corriger le type du premier article si les modules ont changé
    if (items.length === 1 && !invoice && items[0].name === '' && items[0].product_id === undefined) {
      const correctType = hasServices() && !hasProducts() ? 'service' : 'product';
      if (items[0].item_type !== correctType) {
                setItems([{ ...items[0], item_type: correctType }]);
      }
    }
  }, [defaultVatRate, invoice, hasProducts, hasServices, items]);

  useEffect(() => {
    fetchCustomers();
    fetchBanks();
    fetchProjects();
    fetchPredefinedItems();
    fetchCompanySettings();
    if (!invoice?.id) {
      generateNextInvoiceNumber();
    }
    if (invoice) {
      setFormData({
        customer_id: invoice.customer_id || '',
        title: invoice.title || `FACTURE | ${invoice.invoice_number}`,
        description: invoice.description || '',
        status: invoice.status || 'draft',
        issue_date: invoice.issue_date || new Date().toISOString().split('T')[0],
        due_date: invoice.due_date || '',
        currency: invoice.currency || companyCurrency,
        payment_method: invoice.payment_method || 'Virement bancaire',
        payment_terms: invoice.payment_terms || '30 jours',
        bank: invoice.bank || '',
        project: invoice.project || '',
        notes: invoice.notes || '',
        terms_conditions: invoice.terms_conditions || ''
      });
      fetchInvoiceItems(invoice.id);
    }
  }, [invoice]);

  const loadCompanyCountry = async () => {
    try {
      const { data: profileData } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user?.id)
        .maybeSingle();

      if (profileData?.company_id) {
        const { data: companyData } = await supabase
          .from('companies')
          .select('country')
          .eq('id', profileData.company_id)
          .maybeSingle();

        if (companyData?.country) {
          setCompanyCountry(companyData.country);
          const taxLabels = getTaxLabels(companyData.country);
          setDefaultVatRate(taxLabels.defaultVatRate);
        }
      }
    } catch (error) {
    }
  };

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

  const fetchBanks = async () => {
    try {
      const { data: profileData } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user?.id)
        .maybeSingle();

      if (!profileData?.company_id) return;

      const { data, error } = await supabase
        .from('banks')
        .select('id, bank_name, account_number')
        .eq('company_id', profileData.company_id)
        .eq('is_active', true)
        .order('bank_name');

      if (error) throw error;
      setBanks(data || []);
    } catch (error) {
    }
  };

  const fetchProjects = async () => {
    try {
      const { data: profileData } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user?.id)
        .maybeSingle();

      if (!profileData?.company_id) return;

      const { data, error } = await supabase
        .from('projects')
        .select('id, name, status')
        .eq('company_id', profileData.company_id)
        .in('status', ['draft', 'active'])
        .order('name');

      if (error) throw error;
      setProjects(data || []);
    } catch (error) {
    }
  };

  const fetchPredefinedItems = async () => {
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

      if (productsError) throw productsError;

      const { data: servicesData, error: servicesError } = await supabase
        .from('products')
        .select('id, name, description, code, unit_price, tax_rate')
        .eq('company_id', profileData.company_id)
        .eq('type', 'service')
        .eq('is_active', true)
        .order('name');

      if (servicesError) throw servicesError;

      
      setPredefinedProducts(productsData || []);
      setPredefinedServices(servicesData || []);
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

      // Charger automatiquement les conditions générales uniquement pour les nouvelles factures
      if (settings?.sales_conditions && !invoice?.id) {
        setFormData(prev => ({ ...prev, terms_conditions: settings.sales_conditions }));
      }
    } catch (error) {
    }
  };

  const generateNextInvoiceNumber = async () => {
    try {
      const { data: profileData } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user?.id)
        .maybeSingle();

      if (!profileData?.company_id) return;

      const year = new Date().getFullYear();
      const month = String(new Date().getMonth() + 1).padStart(2, '0');

      const { data, error } = await supabase
        .from('invoices')
        .select('invoice_number')
        .eq('company_id', profileData.company_id)
        .like('invoice_number', `FAC-${year}${month}%`)
        .order('invoice_number', { ascending: false })
        .limit(1);

      if (error) throw error;

      let nextNumber = 1;
      if (data && data.length > 0) {
        const lastNumber = data[0].invoice_number.split('-')[2];
        nextNumber = parseInt(lastNumber) + 1;
      }

      const invoiceNumber = `FAC-${year}${month}-${String(nextNumber).padStart(4, '0')}`;
      setNextInvoiceNumber(invoiceNumber);
      setFormData(prev => ({ ...prev, title: `FACTURE | ${invoiceNumber}` }));
    } catch (error) {
    }
  };

  const fetchInvoiceItems = async (invoiceId: string) => {
    try {
      const { data, error } = await supabase
        .from('invoice_items')
        .select('*')
        .eq('invoice_id', invoiceId)
        .order('order_index');

      if (error) throw error;
      if (data && data.length > 0) {
        const loadedItems = data.map(item => ({
          ...item,
          product_id: item.product_id || '',
          is_custom: item.is_custom || false,
          description: item.description || '',
          name: item.name || ''
        }));
        setItems(loadedItems);

        // Détecter si les items sont prédéfinis (ont un product_id)
        const hasPredefinedItems = loadedItems.some(item => item.product_id);
        if (hasPredefinedItems) {
          setItemMode('predefined');
        }
      } else {
        // Si aucun item n'existe, créer un item par défaut pour l'édition
        setItems([{
          item_type: 'product',
          name: '',
          description: '',
          quantity: 1,
          unit_price: 0,
          tax_rate: defaultVatRate || 18,
          discount_rate: 0,
          total: 0,
          order_index: 0
        }]);
      }
    } catch (error) {
    }
  };

  const calculateItemTotal = (item: InvoiceItem) => {
    const subtotal = item.quantity * item.unit_price;
    const discountAmount = subtotal * (item.discount_rate / 100);
    const afterDiscount = subtotal - discountAmount;
    const taxAmount = afterDiscount * (item.tax_rate / 100);
    return afterDiscount + taxAmount;
  };

  const updateItem = (index: number, field: keyof InvoiceItem, value: any) => {
    const newItems = [...items];
    newItems[index] = { ...newItems[index], [field]: value };
    newItems[index].total = calculateItemTotal(newItems[index]);
    setItems(newItems);
  };

  const selectPredefinedItem = (index: number, itemId: string, itemType: 'product' | 'service') => {
    const selectedItem = itemType === 'product'
      ? predefinedProducts.find(p => p.id === itemId)
      : predefinedServices.find(s => s.id === itemId);

    if (selectedItem) {
      const newItems = [...items];
      newItems[index] = {
        ...newItems[index],
        product_id: selectedItem.id,
        name: selectedItem.name,
        description: selectedItem.description || '',
        unit_price: selectedItem.unit_price || 0,
        tax_rate: selectedItem.tax_rate || defaultVatRate,
      };
      newItems[index].total = calculateItemTotal(newItems[index]);
      setItems(newItems);
    }
  };


  const addItem = () => {
    const defaultType = hasServices() && !hasProducts() ? 'service' : 'product';
    setItems([...items, {
      item_type: defaultType,
      name: '',
      description: '',
      quantity: 1,
      unit_price: 0,
      tax_rate: defaultVatRate,
      discount_rate: 0,
      total: 0,
      order_index: items.length
    }]);
  };

  const removeItem = (index: number) => {
    if (items.length > 1) {
      setItems(items.filter((_, i) => i !== index));
    }
  };

  const calculateTotals = () => {
    let subtotal = 0;
    let taxAmount = 0;
    let discountAmount = 0;

    items.forEach(item => {
      const itemSubtotal = item.quantity * item.unit_price;
      subtotal += itemSubtotal;
      const itemDiscount = itemSubtotal * (item.discount_rate / 100);
      discountAmount += itemDiscount;
      const afterDiscount = itemSubtotal - itemDiscount;
      taxAmount += afterDiscount * (item.tax_rate / 100);
    });

    const total = subtotal - discountAmount + taxAmount;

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
        throw new Error('Veuillez ajouter au moins un article à la facture');
      }

      const { data: profileData } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user?.id)
        .maybeSingle();

      if (!profileData?.company_id) {
        throw new Error('Company not found');
      }

      const totals = calculateTotals();

      const invoiceData = {
        company_id: profileData.company_id,
        customer_id: formData.customer_id,
        invoice_number: invoice?.invoice_number || nextInvoiceNumber,
        title: formData.title,
        description: formData.description,
        status: formData.status,
        issue_date: formData.issue_date,
        due_date: formData.due_date || null,
        subtotal: totals.subtotal,
        tax_amount: totals.taxAmount,
        discount_amount: totals.discountAmount,
        total_amount: totals.total,
        amount_paid: invoice?.amount_paid || 0,
        amount_due: invoice ? totals.total - (invoice.amount_paid || 0) : totals.total,
        currency: formData.currency,
        payment_method: formData.payment_method,
        payment_terms: formData.payment_terms,
        bank: formData.bank,
        project: formData.project,
        notes: formData.notes,
        terms_conditions: formData.terms_conditions,
        payment_type: paymentType,
        installment_plan: paymentType === 'installments' ? installmentPlan : null,
        installments_count: paymentType === 'installments' ? paymentSchedules.length : null,
        created_by: user?.id
      };

      let invoiceId = invoice?.id;

      if (invoice?.id) {
        const { error: updateError } = await supabase
          .from('invoices')
          .update({ ...invoiceData, updated_by: user?.id })
          .eq('id', invoice.id);

        if (updateError) throw updateError;

        const { error: deleteItemsError } = await supabase
          .from('invoice_items')
          .delete()
          .eq('invoice_id', invoice.id);

        if (deleteItemsError) throw deleteItemsError;

        const { error: deleteSchedulesError } = await supabase
          .from('payment_schedules')
          .delete()
          .eq('invoice_id', invoice.id);

        if (deleteSchedulesError) throw deleteSchedulesError;
      } else {
        const { data: newInvoice, error: insertError } = await supabase
          .from('invoices')
          .insert([invoiceData])
          .select()
          .single();

        if (insertError) throw insertError;
        invoiceId = newInvoice.id;
      }

      const itemsToInsert = items.map((item, index) => ({
        invoice_id: invoiceId,
        item_type: item.item_type,
        product_id: item.product_id || null,
        name: item.name,
        description: item.description,
        quantity: item.quantity,
        unit_price: item.unit_price,
        tax_rate: item.tax_rate,
        discount_rate: item.discount_rate,
        total: item.total,
        order_index: index
      }));

      const { error: itemsError } = await supabase
        .from('invoice_items')
        .insert(itemsToInsert);

      if (itemsError) throw itemsError;

      if (paymentType === 'installments' && paymentSchedules.length > 0) {
        const schedulesToInsert = paymentSchedules.map(schedule => ({
          invoice_id: invoiceId,
          company_id: profileData.company_id,
          installment_number: schedule.installment_number,
          due_date: schedule.due_date,
          amount: schedule.amount,
          notes: schedule.notes || null,
          status: 'pending'
        }));

        const { error: schedulesError } = await supabase
          .from('payment_schedules')
          .insert(schedulesToInsert);

        if (schedulesError) throw schedulesError;
      }

      await onSave();
      onClose();
    } catch (error: any) {
      setError(error.message || 'Une erreur est survenue lors de la sauvegarde');
    } finally {
      setLoading(false);
    }
  };

  const totals = calculateTotals();

  return (
    <div className="fixed inset-0 bg-black/50 flex items-start justify-center z-50 overflow-y-auto p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-6xl my-8">
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 rounded-t-2xl flex items-center justify-between z-10">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-primary/10 rounded-lg">
              <Receipt className="text-primary" size={24} />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-dark">
                {invoice?.id ? 'Modifier la facture' : 'Nouvelle facture'}
              </h2>
              {nextInvoiceNumber && !invoice?.id && (
                <p className="text-sm text-gray-500">N° {nextInvoiceNumber}</p>
              )}
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X size={24} className="text-gray-500" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6">
          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
              {error}
            </div>
          )}

          <div className="grid md:grid-cols-2 gap-6 mb-6">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                <User size={16} className="inline mr-1" />
                Client *
              </label>
              <select
                required
                value={formData.customer_id}
                onChange={(e) => setFormData({ ...formData, customer_id: e.target.value })}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
              >
                <option value="">Sélectionner un client</option>
                {customers.map(customer => (
                  <option key={customer.id} value={customer.id}>
                    {customer.type === 'company' ? customer.company_name : customer.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                <Calendar size={16} className="inline mr-1" />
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
                <Calendar size={16} className="inline mr-1" />
                Date d'échéance
              </label>
              <input
                type="date"
                value={formData.due_date}
                onChange={(e) => setFormData({ ...formData, due_date: e.target.value })}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Banque
              </label>
              <select
                value={formData.bank}
                onChange={(e) => setFormData({ ...formData, bank: e.target.value })}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
              >
                <option value="">Sélectionner une banque</option>
                {banks.map(bank => (
                  <option key={bank.id} value={bank.bank_name}>
                    {bank.bank_name} {bank.account_number ? `- ${bank.account_number}` : ''}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Projet
              </label>
              <select
                value={formData.project}
                onChange={(e) => setFormData({ ...formData, project: e.target.value })}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
              >
                <option value="">Sélectionner un projet</option>
                {projects.map(project => (
                  <option key={project.id} value={project.name}>
                    {project.name}
                  </option>
                ))}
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
                <option value="Virement bancaire">Virement bancaire</option>
                <option value="Chèque">Chèque</option>
                <option value="Espèces">Espèces</option>
                <option value="Carte bancaire">Carte bancaire</option>
                <option value="Prélèvement automatique">Prélèvement automatique</option>
                <option value="Lengo Pay">Lengo Pay</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Conditions de règlement
              </label>
              <select
                value={formData.payment_terms}
                onChange={(e) => setFormData({ ...formData, payment_terms: e.target.value })}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
              >
                <option value="À réception">À réception</option>
                <option value="15 jours">15 jours</option>
                <option value="30 jours">30 jours</option>
                <option value="45 jours">45 jours</option>
                <option value="60 jours">60 jours</option>
                <option value="90 jours">90 jours</option>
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
                readOnly
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg bg-gray-100 text-gray-600 cursor-not-allowed"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                <DollarSign size={16} className="inline mr-1" />
                Devise
              </label>
              <select
                value={formData.currency}
                onChange={(e) => setFormData({ ...formData, currency: e.target.value })}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
              >
                <option value="GNF">GNF - Franc Guinéen</option>
                <option value="MAD">MAD - Dirham Marocain</option>
                <option value="XOF">XOF - Franc CFA</option>
                <option value="USD">USD - Dollar américain</option>
                <option value="EUR">EUR - Euro</option>
              </select>
            </div>
          </div>


          <div className="mb-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-dark">Articles / Services</h3>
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
                <div key={index} className="p-4 border border-gray-200 rounded-lg bg-gray-50">
                  <div className="grid md:grid-cols-2 gap-4 mb-4">
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">Type</label>
                      <select
                        value={item.item_type}
                        onChange={(e) => updateItem(index, 'item_type', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary text-sm"
                        disabled={!hasProducts() || !hasServices()}
                      >
                        {hasProducts() && <option value="product">Produit</option>}
                        {hasServices() && <option value="service">Service</option>}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">
                        {item.item_type === 'product' ? 'Produit' : 'Service'} *
                      </label>
                      <div className="flex gap-2">
                        <select
                          required
                          value={item.product_id || ""}
                          onChange={(e) => selectPredefinedItem(index, e.target.value, item.item_type)}
                          className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary text-sm"
                        >
                          <option value="">Sélectionner...</option>
                          {(() => {
                            const itemsList = item.item_type === 'product' ? predefinedProducts : predefinedServices;
                                                        return itemsList.map(predefinedItem => (
                              <option key={predefinedItem.id} value={predefinedItem.id}>
                                {predefinedItem.code ? `[${predefinedItem.code}] ` : ''}{predefinedItem.name}
                              </option>
                            ));
                          })()}
                        </select>
                      </div>
                      {item.name && (
                        <div className="mt-1 text-xs text-gray-600 font-medium">
                          Sélectionné: {item.name}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="mb-4">
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Description</label>
                    <input
                      type="text"
                      value={item.description}
                      onChange={(e) => updateItem(index, 'description', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary text-sm"
                      placeholder="Description"
                    />
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">Quantité</label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={item.quantity}
                        onFocus={handleFocus}
                        onChange={(e) => updateItem(index, 'quantity', parseFloat(e.target.value) || 0)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">Prix unitaire HT</label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={item.unit_price}
                        onFocus={handleFocus}
                        onChange={(e) => updateItem(index, 'unit_price', parseFloat(e.target.value) || 0)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">TVA (%)</label>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="0.01"
                        value={item.tax_rate}
                        onFocus={handleFocus}
                        onChange={(e) => updateItem(index, 'tax_rate', parseFloat(e.target.value) || 0)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">Remise (%)</label>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="0.01"
                        value={item.discount_rate}
                        onFocus={handleFocus}
                        onChange={(e) => updateItem(index, 'discount_rate', parseFloat(e.target.value) || 0)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary text-sm"
                      />
                    </div>
                    <div className="flex items-end">
                      <div className="flex-1">
                        <label className="block text-xs font-semibold text-gray-700 mb-1">Total TTC</label>
                        <input
                          type="text"
                          value={item.total.toFixed(2)}
                          readOnly
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-100 text-sm font-semibold"
                        />
                      </div>
                      {items.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeItem(index)}
                          className="ml-2 p-2 hover:bg-red-50 rounded-lg transition-colors"
                          title="Supprimer"
                        >
                          <Trash2 size={18} className="text-red-500" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-gray-50 rounded-lg p-6 mb-6">
            <div className="space-y-2 max-w-md ml-auto">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Sous-total HT:</span>
                <span className="font-semibold">{totals.subtotal.toFixed(2)} {formData.currency}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Remise:</span>
                <span className="font-semibold text-red-600">-{totals.discountAmount.toFixed(2)} {formData.currency}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">TVA:</span>
                <span className="font-semibold">{totals.taxAmount.toFixed(2)} {formData.currency}</span>
              </div>
              <div className="border-t border-gray-300 pt-2 flex justify-between">
                <span className="font-bold text-dark">Total TTC:</span>
                <span className="font-bold text-primary text-lg">{totals.total.toFixed(2)} {formData.currency}</span>
              </div>
            </div>
          </div>

          <div className="mb-6">
            <PaymentScheduleManager
              totalAmount={totals.total}
              currency={formData.currency}
              issueDate={formData.issue_date}
              onScheduleChange={(schedules, type, plan) => {
                setPaymentSchedules(schedules);
                setPaymentType(type);
                setInstallmentPlan(plan);
              }}
            />
          </div>

          <div className="mb-6">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Notes
              </label>
              <textarea
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                rows={3}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
                placeholder="Notes additionnelles"
              />
            </div>
          </div>

          {/* Historique des modifications (uniquement en mode édition) */}
          {invoice?.id && (
            <div className="mt-6 pt-6 border-t border-gray-200">
              <ModificationHistory tableName="invoices" recordId={invoice.id} showCompact={true} />
            </div>
          )}

          <div className="flex gap-4 justify-end sticky bottom-0 bg-white pt-4 border-t border-gray-200">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2.5 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-semibold"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex items-center gap-2 px-6 py-2.5 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors font-semibold disabled:opacity-50"
            >
              <Save size={20} />
              {loading ? 'Enregistrement...' : 'Enregistrer'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
