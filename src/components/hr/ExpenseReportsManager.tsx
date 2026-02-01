import { useState, useEffect } from 'react';
import { Plus, Receipt, Eye, Upload, X, FileText, Image as ImageIcon, Trash2, Download, CheckCircle, XCircle, Clock, Edit, DollarSign, Sparkles, Camera } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { useCompanyCurrency } from '../../hooks/useCompanyCurrency';
import { usePermissions } from '../../hooks/usePermissions';

interface ExpenseItem {
  id?: string;
  date: string;
  category: string;
  description: string;
  amount: number;
  receipt_url?: string;
  receipt_file?: File;
  merchant?: string;
  selected_currency?: string;
  foreign_currency?: string;
  foreign_amount?: number;
}

export default function ExpenseReportsManager() {
  const { currency } = useCompanyCurrency();
  const { isAdmin, isSuperAdmin, roleName } = usePermissions();
  const [employees, setEmployees] = useState<any[]>([]);
  const [reports, setReports] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedReport, setSelectedReport] = useState<any>(null);
  const [expenseItems, setExpenseItems] = useState<ExpenseItem[]>([]);
  const [companyCurrency, setCompanyCurrency] = useState('MAD');
  const [uploading, setUploading] = useState(false);
  const [tempExpenseItems, setTempExpenseItems] = useState<ExpenseItem[]>([]);
  const [analyzingReceipt, setAnalyzingReceipt] = useState(false);
  const [currentEmployeeId, setCurrentEmployeeId] = useState<string>('');
  const [currentEmployeeName, setCurrentEmployeeName] = useState<string>('');
  const { user } = useAuth();
  const isAccountant = roleName?.toLowerCase().includes('comptable');
  const canDelete = isAdmin || isSuperAdmin || isAccountant;
  const canSelectEmployee = isAdmin || isSuperAdmin;

  const [formData, setFormData] = useState({
    employee_id: '',
    title: '',
    description: ''
  });

  const [newExpenseItem, setNewExpenseItem] = useState<ExpenseItem>({
    date: new Date().toISOString().split('T')[0],
    category: 'transport',
    description: '',
    amount: 0,
    merchant: '',
    selected_currency: '',
    foreign_currency: '',
    foreign_amount: 0
  });

  const [convertingCurrency, setConvertingCurrency] = useState(false);

  const currencies = [
    { code: 'GNF', name: 'Franc Guinéen', symbol: 'GNF' },
    { code: 'MAD', name: 'Dirham Marocain', symbol: 'MAD' },
    { code: 'XOF', name: 'Franc CFA (BCEAO)', symbol: 'FCFA' },
    { code: 'XAF', name: 'Franc CFA (BEAC)', symbol: 'FCFA' },
    { code: 'TND', name: 'Dinar Tunisien', symbol: 'TND' },
    { code: 'DZD', name: 'Dinar Algérien', symbol: 'DZD' },
    { code: 'EGP', name: 'Livre Égyptienne', symbol: 'EGP' },
    { code: 'ZAR', name: 'Rand Sud-Africain', symbol: 'ZAR' },
    { code: 'NGN', name: 'Naira Nigérian', symbol: 'NGN' },
    { code: 'KES', name: 'Shilling Kenyan', symbol: 'KES' },
    { code: 'EUR', name: 'Euro', symbol: '€' },
    { code: 'USD', name: 'Dollar US', symbol: '$' },
    { code: 'GBP', name: 'Livre Sterling', symbol: '£' },
    { code: 'CAD', name: 'Dollar Canadien', symbol: 'CAD' },
    { code: 'CHF', name: 'Franc Suisse', symbol: 'CHF' },
    { code: 'JPY', name: 'Yen', symbol: '¥' },
    { code: 'CNY', name: 'Yuan', symbol: '¥' },
    { code: 'AED', name: 'Dirham des EAU', symbol: 'AED' },
    { code: 'SAR', name: 'Riyal Saoudien', symbol: 'SAR' }
  ];

  const expenseCategories = [
    { value: 'transport', label: 'Transport', icon: '🚗' },
    { value: 'meal', label: 'Repas', icon: '🍽️' },
    { value: 'accommodation', label: 'Hébergement', icon: '🏨' },
    { value: 'office_supplies', label: 'Fournitures', icon: '📎' },
    { value: 'communication', label: 'Communication', icon: '📞' },
    { value: 'training', label: 'Formation', icon: '📚' },
    { value: 'entertainment', label: 'Représentation', icon: '🎭' },
    { value: 'other', label: 'Autre', icon: '📄' }
  ];

  useEffect(() => {
    fetchData();
  }, [user]);


  const convertCurrency = async (amount: number, fromCurrency: string, toCurrency: string): Promise<number> => {
    if (!amount || fromCurrency === toCurrency || !fromCurrency) {
      return amount;
    }

    try {
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/convert-currency`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
          },
          body: JSON.stringify({
            from: fromCurrency,
            to: toCurrency,
            amount: amount,
          }),
        }
      );

      if (!response.ok) {
        throw new Error('Erreur de conversion');
      }

      const data = await response.json();

      if (data.success && data.result) {
        return data.result;
      }

      throw new Error(data.error || 'Format de réponse inattendu');
    } catch (error) {
      throw error;
    }
  };

  const handleCurrencyChange = async (selectedCurrency: string) => {
    if (selectedCurrency === companyCurrency) {
      setNewExpenseItem({
        ...newExpenseItem,
        selected_currency: selectedCurrency,
        foreign_currency: '',
        foreign_amount: 0
      });
    } else {
      const currentAmount = newExpenseItem.foreign_amount || newExpenseItem.amount;

      if (currentAmount > 0) {
        setConvertingCurrency(true);
        try {
          const convertedAmount = await convertCurrency(currentAmount, selectedCurrency, companyCurrency);
          setConvertingCurrency(false);

          setNewExpenseItem({
            ...newExpenseItem,
            selected_currency: selectedCurrency,
            foreign_currency: selectedCurrency,
            foreign_amount: currentAmount,
            amount: convertedAmount
          });
        } catch (error) {
          setConvertingCurrency(false);
          alert(`⚠️ Impossible de convertir ${selectedCurrency} en ${companyCurrency}.\nVeuillez vérifier votre connexion internet ou saisir le montant manuellement.`);
          setNewExpenseItem({
            ...newExpenseItem,
            selected_currency: selectedCurrency,
            foreign_currency: selectedCurrency,
            foreign_amount: currentAmount,
            amount: currentAmount
          });
        }
      } else {
        setNewExpenseItem({
          ...newExpenseItem,
          selected_currency: selectedCurrency,
          foreign_currency: selectedCurrency,
          foreign_amount: 0
        });
      }
    }
  };

  const handleAmountChange = async (amount: number) => {
    if (newExpenseItem.selected_currency && newExpenseItem.selected_currency !== companyCurrency) {
      setConvertingCurrency(true);
      try {
        const convertedAmount = await convertCurrency(amount, newExpenseItem.selected_currency, companyCurrency);
        setConvertingCurrency(false);

        setNewExpenseItem({
          ...newExpenseItem,
          foreign_amount: amount,
          amount: convertedAmount
        });
      } catch (error) {
        setConvertingCurrency(false);
        setNewExpenseItem({
          ...newExpenseItem,
          foreign_amount: amount,
          amount: amount
        });
      }
    } else {
      setNewExpenseItem({
        ...newExpenseItem,
        amount: amount
      });
    }
  };

  const fetchData = async () => {
    if (!user) return;

    try {
      const { data: profileData } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (profileData?.company_id) {
        const { data: companyData } = await supabase
          .from('companies')
          .select('currency')
          .eq('id', profileData.company_id)
          .maybeSingle();

        if (companyData?.currency) {
          setCompanyCurrency(companyData.currency);

          setNewExpenseItem(prev => {
            if (prev.selected_currency && prev.selected_currency !== '' && prev.selected_currency !== companyData.currency) {
              return prev;
            }

            return { ...prev, selected_currency: companyData.currency };
          });
        }

        const { data: currentEmployee } = await supabase
          .from('employees')
          .select('id, first_name, last_name')
          .eq('company_id', profileData.company_id)
          .eq('user_id', user.id)
          .eq('status', 'active')
          .maybeSingle();

        if (currentEmployee) {
          setCurrentEmployeeId(currentEmployee.id);
          setCurrentEmployeeName(`${currentEmployee.first_name} ${currentEmployee.last_name}`);
          setFormData(prev => ({ ...prev, employee_id: currentEmployee.id }));
        }

        const { data: employeesData } = await supabase
          .from('employees')
          .select('id, first_name, last_name')
          .eq('company_id', profileData.company_id)
          .eq('status', 'active');

        const { data: reportsData } = await supabase
          .from('expense_reports')
          .select(`
            *,
            employees:employee_id (first_name, last_name)
          `)
          .eq('company_id', profileData.company_id)
          .order('created_at', { ascending: false });

        setEmployees(employeesData || []);
        setReports(reportsData || []);
      }
    } catch (error: any) {
    } finally {
      setLoading(false);
    }
  };

  const fetchExpenseItems = async (reportId: string) => {
    try {
      const { data } = await supabase
        .from('expense_items')
        .select('*')
        .eq('expense_report_id', reportId)
        .order('date', { ascending: false });

      setExpenseItems(data || []);
    } catch (error: any) {
    }
  };

  const generateReportNumber = () => {
    return `NDF-${Date.now().toString().slice(-8)}`;
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>, isCamera: boolean = false) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        alert('Le fichier est trop volumineux. Taille max: 5MB');
        return;
      }

      const validTypes = ['image/jpeg', 'image/png', 'image/jpg', 'image/webp', 'application/pdf'];
      if (!validTypes.includes(file.type)) {
        alert('Format de fichier non supporté. Utilisez JPEG, PNG ou PDF');
        return;
      }

      setNewExpenseItem(prev => ({ ...prev, receipt_file: file }));
    }
  };

  const handleSmartScan = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    if (file.size > 5 * 1024 * 1024) {
      alert('Le fichier est trop volumineux. Taille max: 5MB');
      return;
    }

    const validTypes = ['image/jpeg', 'image/png', 'image/jpg', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      alert('Format non supporté pour le scan intelligent. Utilisez JPEG, PNG ou WebP');
      return;
    }

    try {
      setAnalyzingReceipt(true);

      const { data: profileData } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (!profileData?.company_id) {
        alert('Impossible de récupérer les informations de l\'entreprise');
        return;
      }

      const formData = new FormData();
      formData.append('image', file);
      formData.append('companyId', profileData.company_id);
      formData.append('userId', user.id);

      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/extract-receipt-data`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
          },
          body: formData,
        }
      );

      if (!response.ok) {
        const errorData = await response.json();

        if (response.status === 402 || errorData.error === 'insufficient_tokens') {
          let tokenMessage = '⚠️ Tokens AI insuffisants\n\n';
          tokenMessage += `Vous avez ${errorData.balance || 0} tokens disponibles.\n`;
          tokenMessage += `Cette opération nécessite ${errorData.required || 1} token(s).\n\n`;
          tokenMessage += '💡 Achetez des tokens AI pour continuer à utiliser Yiri IA Scan.\n\n';
          tokenMessage += 'Allez dans: Réseau Professionnel > Yiri IA > Acheter des tokens';

          alert(tokenMessage);
          return;
        }

        let errorMessage = errorData.error || 'Erreur lors de l\'analyse';

        if (errorData.details) {
          errorMessage += `\n\nDétails: ${errorData.details.substring(0, 300)}`;
        }

        if (errorData.status) {
          errorMessage += `\n\nCode d'erreur: ${errorData.status}`;
        }

        errorMessage += '\n\n💡 Solutions possibles:';
        errorMessage += '\n- Vérifiez que la configuration IA est active dans Admin Portal';
        errorMessage += '\n- Assurez-vous que la clé API est valide';
        errorMessage += '\n- Vérifiez que le modèle sélectionné supporte l\'analyse d\'images';

        throw new Error(errorMessage);
      }

      const result = await response.json();

      if (result.success && result.data) {
        const extractedAmount = result.data.amount || 0;
        let extractedCurrency = result.data.currency || companyCurrency;

        const validCurrencies = currencies.map(c => c.code);
        if (!validCurrencies.includes(extractedCurrency)) {
          extractedCurrency = companyCurrency;
        }

        const userHasSelectedCurrency = newExpenseItem.selected_currency &&
                                        newExpenseItem.selected_currency !== '';

        const currencyToUse = userHasSelectedCurrency ? newExpenseItem.selected_currency : extractedCurrency;

        let convertedAmount = extractedAmount;
        let conversionSuccess = true;

        if (currencyToUse && currencyToUse !== companyCurrency) {
          setConvertingCurrency(true);
          try {
            convertedAmount = await convertCurrency(extractedAmount, currencyToUse, companyCurrency);
          } catch (error) {
            convertedAmount = extractedAmount;
            conversionSuccess = false;
          }
          setConvertingCurrency(false);
        }

        const updatedItem = {
          ...newExpenseItem,
          date: result.data.date || newExpenseItem.date,
          category: result.data.category || newExpenseItem.category,
          description: result.data.description || newExpenseItem.description,
          amount: currencyToUse === companyCurrency ? extractedAmount : convertedAmount,
          merchant: result.data.merchant || '',
          selected_currency: currencyToUse,
          foreign_currency: currencyToUse !== companyCurrency ? currencyToUse : '',
          foreign_amount: currencyToUse !== companyCurrency ? extractedAmount : 0,
          receipt_file: file
        };

        setNewExpenseItem(updatedItem);

        let alertMessage = '✅ Données extraites avec succès !';

        if (currencyToUse !== companyCurrency) {
          if (conversionSuccess) {
            alertMessage += `\n\n💱 Conversion:\n${extractedAmount.toLocaleString()} ${currencyToUse} = ${convertedAmount.toLocaleString()} ${companyCurrency}`;
          } else {
            alertMessage += `\n\n⚠️ La conversion automatique a échoué.\nVeuillez vérifier le montant converti manuellement.`;
          }
        }

        alert(alertMessage);
      } else {
        alert('Impossible d\'extraire les données du reçu. Veuillez vérifier la configuration IA dans les paramètres.');
      }
    } catch (error: any) {
      alert('❌ Erreur lors de l\'analyse du reçu\n\n' + error.message);
    } finally {
      setAnalyzingReceipt(false);
    }
  };

  const uploadReceiptFile = async (file: File, reportId: string, itemId: string): Promise<string | null> => {
    try {
      const { data: profileData } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user?.id)
        .maybeSingle();

      if (!profileData?.company_id) return null;

      const fileExt = file.name.split('.').pop();
      const fileName = `${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`;
      const filePath = `${profileData.company_id}/${reportId}/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('expense-receipts')
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('expense-receipts')
        .getPublicUrl(filePath);

      return filePath;
    } catch (error: any) {
      return null;
    }
  };

  const addExpenseItem = async () => {
    if (!selectedReport || !newExpenseItem.description || newExpenseItem.amount <= 0) {
      alert('Veuillez remplir tous les champs obligatoires');
      return;
    }

    try {
      setUploading(true);

      let receiptUrl = null;
      if (newExpenseItem.receipt_file) {
        receiptUrl = await uploadReceiptFile(
          newExpenseItem.receipt_file,
          selectedReport.id,
          'temp'
        );
      }

      const { error } = await supabase
        .from('expense_items')
        .insert([{
          expense_report_id: selectedReport.id,
          date: newExpenseItem.date,
          category: newExpenseItem.category,
          description: newExpenseItem.description,
          amount: newExpenseItem.amount,
          receipt_url: receiptUrl
        }]);

      if (error) throw error;

      const newTotal = expenseItems.reduce((sum, item) => sum + item.amount, 0) + newExpenseItem.amount;
      await supabase
        .from('expense_reports')
        .update({ total_amount: newTotal })
        .eq('id', selectedReport.id);

      await fetchExpenseItems(selectedReport.id);
      setNewExpenseItem({
        date: new Date().toISOString().split('T')[0],
        category: 'transport',
        description: '',
        amount: 0,
        merchant: '',
        selected_currency: '',
        foreign_currency: '',
        foreign_amount: 0
      });
      fetchData();
    } catch (error: any) {
      alert('Erreur: ' + error.message);
    } finally {
      setUploading(false);
    }
  };

  const deleteExpenseItem = async (itemId: string, receiptUrl: string | null) => {
    if (!confirm('Voulez-vous vraiment supprimer cette dépense ?')) return;

    try {
      if (receiptUrl) {
        await supabase.storage
          .from('expense-receipts')
          .remove([receiptUrl]);
      }

      const { error } = await supabase
        .from('expense_items')
        .delete()
        .eq('id', itemId);

      if (error) throw error;

      await fetchExpenseItems(selectedReport.id);
      const newTotal = expenseItems
        .filter(item => item.id !== itemId)
        .reduce((sum, item) => sum + item.amount, 0);

      await supabase
        .from('expense_reports')
        .update({ total_amount: newTotal })
        .eq('id', selectedReport.id);

      fetchData();
    } catch (error: any) {
      alert('Erreur: ' + error.message);
    }
  };

  const downloadReceipt = async (receiptUrl: string) => {
    try {
      const { data } = await supabase.storage
        .from('expense-receipts')
        .download(receiptUrl);

      if (data) {
        const url = URL.createObjectURL(data);
        const a = document.createElement('a');
        a.href = url;
        a.download = receiptUrl.split('/').pop() || 'receipt';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }
    } catch (error: any) {
      alert('Erreur lors du téléchargement: ' + error.message);
    }
  };

  const addTempExpenseItem = () => {
    if (!newExpenseItem.description || newExpenseItem.amount <= 0) {
      alert('Veuillez remplir tous les champs obligatoires');
      return;
    }

    setTempExpenseItems([...tempExpenseItems, { ...newExpenseItem, id: `temp-${Date.now()}` }]);
    setNewExpenseItem({
      date: new Date().toISOString().split('T')[0],
      category: 'transport',
      description: '',
      amount: 0,
      merchant: '',
      selected_currency: '',
      foreign_currency: '',
      foreign_amount: 0
    });
  };

  const removeTempExpenseItem = (id: string) => {
    setTempExpenseItems(tempExpenseItems.filter(item => item.id !== id));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (tempExpenseItems.length === 0) {
      alert('Veuillez ajouter au moins une dépense');
      return;
    }

    try {
      setUploading(true);

      const { data: profileData } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user?.id)
        .maybeSingle();

      if (!profileData?.company_id) return;

      const totalAmount = tempExpenseItems.reduce((sum, item) => sum + item.amount, 0);

      const { data: reportData, error: reportError } = await supabase
        .from('expense_reports')
        .insert([{
          ...formData,
          company_id: profileData.company_id,
          report_number: generateReportNumber(),
          status: 'draft',
          total_amount: totalAmount,
          currency: companyCurrency
        }])
        .select()
        .single();

      if (reportError) throw reportError;

      for (const item of tempExpenseItems) {
        let receiptUrl = null;
        if (item.receipt_file) {
          receiptUrl = await uploadReceiptFile(item.receipt_file, reportData.id, 'temp');
        }

        await supabase
          .from('expense_items')
          .insert([{
            expense_report_id: reportData.id,
            date: item.date,
            category: item.category,
            description: item.description,
            amount: item.amount,
            receipt_url: receiptUrl
          }]);
      }

      fetchData();
      setShowForm(false);
      setFormData({
        employee_id: canSelectEmployee ? '' : currentEmployeeId,
        title: '',
        description: ''
      });
      setTempExpenseItems([]);
      setNewExpenseItem({
        date: new Date().toISOString().split('T')[0],
        category: 'transport',
        description: '',
        amount: 0,
        merchant: '',
        selected_currency: '',
        foreign_currency: '',
        foreign_amount: 0
      });

      alert('Note de frais créée avec succès !');
    } catch (error: any) {
      alert('Erreur: ' + error.message);
    } finally {
      setUploading(false);
    }
  };

  const openReportDetails = (report: any) => {
    setSelectedReport(report);
    fetchExpenseItems(report.id);
    setShowDetailModal(true);
  };

  const updateReportStatus = async (reportId: string, newStatus: string) => {
    try {
      const updates: any = { status: newStatus };

      if (newStatus === 'submitted') {
        updates.submission_date = new Date().toISOString().split('T')[0];
      } else if (newStatus === 'approved') {
        updates.approval_date = new Date().toISOString().split('T')[0];
      } else if (newStatus === 'paid') {
        updates.payment_date = new Date().toISOString().split('T')[0];
      }

      const { error } = await supabase
        .from('expense_reports')
        .update(updates)
        .eq('id', reportId);

      if (error) throw error;

      fetchData();
      if (selectedReport?.id === reportId) {
        setSelectedReport({ ...selectedReport, ...updates });
      }
    } catch (error: any) {
      alert('Erreur: ' + error.message);
    }
  };

  const deleteReport = async (reportId: string) => {
    if (!confirm('Voulez-vous vraiment supprimer cette note de frais ? Cette action est irréversible.')) {
      return;
    }

    try {
      const { data: items } = await supabase
        .from('expense_items')
        .select('receipt_url')
        .eq('expense_report_id', reportId);

      if (items) {
        for (const item of items) {
          if (item.receipt_url) {
            await supabase.storage
              .from('expense-receipts')
              .remove([item.receipt_url]);
          }
        }
      }

      await supabase
        .from('expense_items')
        .delete()
        .eq('expense_report_id', reportId);

      const { error } = await supabase
        .from('expense_reports')
        .delete()
        .eq('id', reportId);

      if (error) throw error;

      fetchData();
      setShowDetailModal(false);
      alert('Note de frais supprimée avec succès');
    } catch (error: any) {
      alert('Erreur: ' + error.message);
    }
  };

  if (loading) {
    return <div className="flex items-center justify-center h-64"><div className="text-gray-500">Chargement...</div></div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h3 className="text-xl font-bold text-gray-900">Notes de Frais</h3>
          <p className="text-gray-600 mt-1">Gérez les notes de frais avec reçus scannés</p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          <Plus size={20} />
          Nouvelle note de frais
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">N°</th>
                <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Titre</th>
                <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Employé</th>
                <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Montant</th>
                <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Statut</th>
                <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                <th className="text-center px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {reports.map((report) => (
                <tr key={report.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4 text-sm font-medium text-gray-900">
                    #{report.report_number}
                  </td>
                  <td className="px-6 py-4">
                    <div className="text-sm font-medium text-gray-900">{report.title}</div>
                    {report.description && (
                      <div className="text-xs text-gray-500 mt-1">{report.description}</div>
                    )}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-900">
                    {report.employees?.first_name} {report.employees?.last_name}
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-sm font-semibold text-blue-600">
                      {report.total_amount.toLocaleString()} {report.currency}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      report.status === 'paid' ? 'bg-green-100 text-green-800' :
                      report.status === 'approved' ? 'bg-blue-100 text-blue-800' :
                      report.status === 'submitted' ? 'bg-yellow-100 text-yellow-800' :
                      report.status === 'rejected' ? 'bg-red-100 text-red-800' :
                      'bg-gray-100 text-gray-800'
                    }`}>
                      {report.status === 'paid' ? 'Payé' :
                       report.status === 'approved' ? 'Approuvé' :
                       report.status === 'submitted' ? 'Soumis' :
                       report.status === 'rejected' ? 'Rejeté' :
                       'Brouillon'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-500">
                    {new Date(report.created_at).toLocaleDateString('fr-FR')}
                  </td>
                  <td className="px-6 py-4 text-center">
                    <div className="flex items-center justify-center gap-2">
                      <button
                        onClick={() => openReportDetails(report)}
                        className="inline-flex items-center gap-1 px-3 py-1 text-sm text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                      >
                        <Eye size={16} />
                        Voir
                      </button>
                      {canDelete && (
                        <button
                          onClick={() => deleteReport(report.id)}
                          className="inline-flex items-center gap-1 px-3 py-1 text-sm text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          title="Supprimer"
                        >
                          <Trash2 size={16} />
                          Supprimer
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {reports.length === 0 && (
          <div className="text-center py-12">
            <Receipt size={48} className="mx-auto text-gray-400 mb-3" />
            <p className="text-gray-600">Aucune note de frais</p>
          </div>
        )}
      </div>

      {/* Formulaire de création */}
      {showForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200 bg-gradient-to-r from-blue-600 to-blue-700 flex justify-between items-center">
              <h2 className="text-2xl font-bold text-white">Nouvelle note de frais</h2>
              <button
                onClick={() => {
                  setShowForm(false);
                  setTempExpenseItems([]);
                  setFormData({
                    employee_id: canSelectEmployee ? '' : currentEmployeeId,
                    title: '',
                    description: ''
                  });
                  setNewExpenseItem({ date: new Date().toISOString().split('T')[0], category: 'transport', description: '', amount: 0, merchant: '', selected_currency: '', foreign_currency: '', foreign_amount: 0 });
                }}
                className="p-2 hover:bg-blue-800 rounded-lg text-white"
              >
                <X size={24} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6">
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Employé *</label>
                    {canSelectEmployee ? (
                      <select
                        required
                        value={formData.employee_id}
                        onChange={(e) => setFormData({ ...formData, employee_id: e.target.value })}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="">Sélectionner un employé</option>
                        {employees.map(emp => (
                          <option key={emp.id} value={emp.id}>
                            {emp.first_name} {emp.last_name}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type="text"
                        value={currentEmployeeName}
                        disabled
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-100 text-gray-700 cursor-not-allowed"
                      />
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Titre *</label>
                    <input
                      type="text"
                      required
                      value={formData.title}
                      onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      placeholder="Ex: Déplacement client Dakar"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    rows={2}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    placeholder="Détails de la note de frais..."
                  />
                </div>

                <div className="border-t-2 border-gray-200 pt-6">
                  <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                    <Receipt size={20} />
                    Dépenses
                  </h3>

                  <div className="bg-blue-50 rounded-xl p-4 mb-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Date *</label>
                        <input
                          type="date"
                          value={newExpenseItem.date}
                          onChange={(e) => setNewExpenseItem({ ...newExpenseItem, date: e.target.value })}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Devise *</label>
                        <select
                          value={newExpenseItem.selected_currency || companyCurrency}
                          onChange={(e) => handleCurrencyChange(e.target.value)}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        >
                          {currencies.map(curr => (
                            <option key={curr.code} value={curr.code}>
                              {curr.code} - {curr.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Montant ({newExpenseItem.selected_currency || companyCurrency}) *
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          value={newExpenseItem.foreign_amount || newExpenseItem.amount || ''}
                          onChange={(e) => handleAmountChange(parseFloat(e.target.value) || 0)}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                          placeholder="0.00"
                        />
                      </div>
                      <div className={newExpenseItem.selected_currency === companyCurrency ? 'opacity-40' : ''}>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Montant converti ({companyCurrency})
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          value={newExpenseItem.amount || ''}
                          disabled
                          className={`w-full px-4 py-2 border rounded-lg font-medium ${
                            newExpenseItem.selected_currency === companyCurrency
                              ? 'border-gray-200 bg-gray-100 text-gray-400 cursor-not-allowed'
                              : 'border-gray-300 bg-gray-50 text-gray-700'
                          }`}
                          placeholder="0.00"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Commerçant</label>
                        <input
                          type="text"
                          value={newExpenseItem.merchant || ''}
                          disabled
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-100 text-gray-600 cursor-not-allowed"
                          placeholder="Extrait automatiquement"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Catégorie *</label>
                        <select
                          value={newExpenseItem.category}
                          onChange={(e) => setNewExpenseItem({ ...newExpenseItem, category: e.target.value })}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        >
                          {expenseCategories.map(cat => (
                            <option key={cat.value} value={cat.value}>
                              {cat.icon} {cat.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="md:col-span-2">
                        <label className="block text-sm font-medium text-gray-700 mb-2">Description *</label>
                        <input
                          type="text"
                          value={newExpenseItem.description}
                          onChange={(e) => setNewExpenseItem({ ...newExpenseItem, description: e.target.value })}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                          placeholder="Ex: Taxi aéroport - hôtel"
                        />
                      </div>
                    </div>

                    <div className="mb-4">
                      <label className="block text-sm font-medium text-gray-700 mb-2">Reçu (optionnel)</label>
                      <div className="grid grid-cols-3 gap-2">
                        <label
                          className={`flex items-center justify-center gap-2 px-3 py-2 border-2 rounded-lg cursor-pointer transition-colors ${
                            analyzingReceipt
                              ? 'border-purple-400 bg-purple-100 text-purple-700 opacity-75 cursor-not-allowed'
                              : 'border-purple-400 bg-gradient-to-r from-purple-100 to-pink-100 text-purple-700 hover:from-purple-200 hover:to-pink-200'
                          }`}
                          title="Yiri IA analyse automatiquement votre reçu"
                        >
                          <Sparkles size={20} className={analyzingReceipt ? 'animate-pulse' : ''} />
                          <span className="text-sm font-medium">
                            {analyzingReceipt ? 'Analyse...' : 'Yiri IA Scan'}
                          </span>
                          <input
                            type="file"
                            accept="image/*"
                            capture="environment"
                            onChange={handleSmartScan}
                            disabled={analyzingReceipt}
                            className="hidden"
                          />
                        </label>
                        <label className="flex items-center justify-center gap-2 px-3 py-2 border-2 border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 cursor-pointer transition-colors">
                          <Upload size={20} />
                          <span className="text-sm font-medium">Upload</span>
                          <input
                            type="file"
                            accept="image/*,.pdf"
                            onChange={(e) => handleFileSelect(e, false)}
                            className="hidden"
                          />
                        </label>
                      </div>
                      {newExpenseItem.receipt_file && (
                        <p className="mt-2 text-sm text-green-600 flex items-center gap-1">
                          <CheckCircle size={16} />
                          {newExpenseItem.receipt_file.name}
                        </p>
                      )}
                      {analyzingReceipt && (
                        <p className="mt-2 text-sm text-purple-600 flex items-center gap-1">
                          <Sparkles size={16} className="animate-spin" />
                          Yiri IA analyse votre reçu...
                        </p>
                      )}
                      {convertingCurrency && (
                        <p className="mt-2 text-sm text-blue-600 flex items-center gap-1">
                          <DollarSign size={16} className="animate-pulse" />
                          Conversion de devise en cours...
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={addTempExpenseItem}
                      className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center justify-center gap-2"
                    >
                      <Plus size={20} />
                      Ajouter cette dépense
                    </button>
                  </div>

                  {tempExpenseItems.length > 0 && (
                    <div className="space-y-2">
                      <h4 className="text-sm font-medium text-gray-700 mb-2">
                        Dépenses ajoutées ({tempExpenseItems.length})
                      </h4>
                      {tempExpenseItems.map((item) => (
                        <div key={item.id} className="bg-white border border-gray-200 rounded-lg p-4 flex items-center justify-between">
                          <div className="flex items-center gap-3 flex-1">
                            <span className="text-2xl">
                              {expenseCategories.find(c => c.value === item.category)?.icon}
                            </span>
                            <div className="flex-1">
                              <div className="font-medium text-gray-900">{item.description}</div>
                              <div className="text-sm text-gray-600 flex items-center gap-3">
                                <span>{new Date(item.date).toLocaleDateString('fr-FR')}</span>
                                <span className="font-semibold text-blue-600">{item.amount.toLocaleString()} {companyCurrency}</span>
                                {item.receipt_file && (
                                  <span className="flex items-center gap-1 text-green-600">
                                    <CheckCircle size={14} />
                                    Reçu
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeTempExpenseItem(item.id!)}
                            className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                          >
                            <Trash2 size={18} />
                          </button>
                        </div>
                      ))}
                      <div className="bg-gray-100 rounded-lg p-4 flex justify-between items-center">
                        <span className="font-semibold text-gray-900">Total:</span>
                        <span className="text-xl font-bold text-blue-600">
                          {tempExpenseItems.reduce((sum, item) => sum + item.amount, 0).toLocaleString()} {companyCurrency}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex gap-4 mt-6">
                <button
                  type="button"
                  onClick={() => {
                    setShowForm(false);
                    setTempExpenseItems([]);
                    setFormData({
                      employee_id: canSelectEmployee ? '' : currentEmployeeId,
                      title: '',
                      description: ''
                    });
                    setNewExpenseItem({ date: new Date().toISOString().split('T')[0], category: 'transport', description: '', amount: 0, merchant: '', selected_currency: '', foreign_currency: '', foreign_amount: 0 });
                  }}
                  className="flex-1 px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={uploading}
                  className="flex-1 px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:bg-gray-400 font-semibold"
                >
                  {uploading ? 'Création en cours...' : 'Créer la note de frais'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal détails avec gestion des dépenses */}
      {showDetailModal && selectedReport && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200 bg-gradient-to-r from-blue-600 to-blue-700 flex justify-between items-center">
              <div>
                <h2 className="text-2xl font-bold text-white">{selectedReport.title}</h2>
                <p className="text-blue-100">#{selectedReport.report_number}</p>
              </div>
              <button
                onClick={() => setShowDetailModal(false)}
                className="p-2 hover:bg-blue-800 rounded-lg text-white"
              >
                <X size={24} />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Statut et actions */}
              <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                <div className="flex items-center gap-4">
                  <span className="text-sm font-medium text-gray-700">Statut:</span>
                  <span className={`px-3 py-1 rounded-full font-medium ${
                    selectedReport.status === 'paid' ? 'bg-green-100 text-green-800' :
                    selectedReport.status === 'approved' ? 'bg-blue-100 text-blue-800' :
                    selectedReport.status === 'submitted' ? 'bg-yellow-100 text-yellow-800' :
                    selectedReport.status === 'rejected' ? 'bg-red-100 text-red-800' :
                    'bg-gray-100 text-gray-800'
                  }`}>
                    {selectedReport.status === 'paid' ? 'Payé' :
                     selectedReport.status === 'approved' ? 'Approuvé' :
                     selectedReport.status === 'submitted' ? 'Soumis' :
                     selectedReport.status === 'rejected' ? 'Rejeté' :
                     'Brouillon'}
                  </span>
                </div>
                <div className="flex gap-2">
                  {selectedReport.status === 'draft' && (
                    <button
                      onClick={() => updateReportStatus(selectedReport.id, 'submitted')}
                      className="px-4 py-2 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700 text-sm"
                    >
                      Soumettre
                    </button>
                  )}
                  {selectedReport.status === 'submitted' && (
                    <>
                      <button
                        onClick={() => updateReportStatus(selectedReport.id, 'approved')}
                        className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 text-sm"
                      >
                        Approuver
                      </button>
                      <button
                        onClick={() => updateReportStatus(selectedReport.id, 'rejected')}
                        className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 text-sm"
                      >
                        Rejeter
                      </button>
                    </>
                  )}
                  {selectedReport.status === 'approved' && (
                    <>
                      <button
                        onClick={() => updateReportStatus(selectedReport.id, 'paid')}
                        className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm"
                      >
                        Marquer comme payé
                      </button>
                      {canDelete && (
                        <button
                          onClick={() => deleteReport(selectedReport.id)}
                          className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 text-sm flex items-center gap-2"
                        >
                          <Trash2 size={16} />
                          Supprimer
                        </button>
                      )}
                    </>
                  )}
                  {selectedReport.status === 'paid' && canDelete && (
                    <button
                      onClick={() => deleteReport(selectedReport.id)}
                      className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 text-sm flex items-center gap-2"
                    >
                      <Trash2 size={16} />
                      Supprimer
                    </button>
                  )}
                </div>
              </div>

              {/* Ajout de dépense */}
              {selectedReport.status === 'draft' && (
                <div className="border-2 border-dashed border-gray-300 rounded-xl p-6 bg-gray-50">
                  <h3 className="font-semibold text-gray-900 mb-4">Ajouter une dépense</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Date *</label>
                      <input
                        type="date"
                        value={newExpenseItem.date}
                        onChange={(e) => setNewExpenseItem({ ...newExpenseItem, date: e.target.value })}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Devise *</label>
                      <select
                        value={newExpenseItem.selected_currency || companyCurrency}
                        onChange={(e) => handleCurrencyChange(e.target.value)}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      >
                        {currencies.map(curr => (
                          <option key={curr.code} value={curr.code}>
                            {curr.code} - {curr.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Montant ({newExpenseItem.selected_currency || companyCurrency}) *
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        value={newExpenseItem.foreign_amount || newExpenseItem.amount || ''}
                        onChange={(e) => handleAmountChange(parseFloat(e.target.value) || 0)}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        placeholder="0.00"
                      />
                    </div>
                    <div className={newExpenseItem.selected_currency === companyCurrency ? 'opacity-40' : ''}>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Montant converti ({companyCurrency})
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        value={newExpenseItem.amount || ''}
                        disabled
                        className={`w-full px-4 py-2 border rounded-lg font-medium ${
                          newExpenseItem.selected_currency === companyCurrency
                            ? 'border-gray-200 bg-gray-100 text-gray-400 cursor-not-allowed'
                            : 'border-gray-300 bg-gray-50 text-gray-700'
                        }`}
                        placeholder="0.00"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Commerçant</label>
                      <input
                        type="text"
                        value={newExpenseItem.merchant || ''}
                        disabled
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-100 text-gray-600 cursor-not-allowed"
                        placeholder="Extrait automatiquement"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Catégorie *</label>
                      <select
                        value={newExpenseItem.category}
                        onChange={(e) => setNewExpenseItem({ ...newExpenseItem, category: e.target.value })}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      >
                        {expenseCategories.map(cat => (
                          <option key={cat.value} value={cat.value}>
                            {cat.icon} {cat.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-sm font-medium text-gray-700 mb-2">Description *</label>
                      <input
                        type="text"
                        value={newExpenseItem.description}
                        onChange={(e) => setNewExpenseItem({ ...newExpenseItem, description: e.target.value })}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        placeholder="Ex: Taxi aéroport - hôtel"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Reçu (optionnel)</label>
                      <div className="grid grid-cols-3 gap-2">
                        <label
                          className={`flex items-center justify-center gap-2 px-3 py-2 border-2 rounded-lg cursor-pointer transition-colors ${
                            analyzingReceipt
                              ? 'border-purple-400 bg-purple-100 text-purple-700 opacity-75 cursor-not-allowed'
                              : 'border-purple-400 bg-gradient-to-r from-purple-100 to-pink-100 text-purple-700 hover:from-purple-200 hover:to-pink-200'
                          }`}
                          title="Yiri IA analyse automatiquement votre reçu"
                        >
                          <Sparkles size={20} className={analyzingReceipt ? 'animate-pulse' : ''} />
                          <span className="text-sm font-medium">
                            {analyzingReceipt ? 'Analyse...' : 'Yiri IA Scan'}
                          </span>
                          <input
                            type="file"
                            accept="image/*"
                            capture="environment"
                            onChange={handleSmartScan}
                            disabled={analyzingReceipt}
                            className="hidden"
                          />
                        </label>
                        <label className="flex items-center justify-center gap-2 px-3 py-2 border-2 border-blue-300 text-blue-700 rounded-lg hover:bg-blue-50 cursor-pointer transition-colors">
                          <Camera size={20} />
                          <span className="text-sm font-medium">Scanner</span>
                          <input
                            type="file"
                            accept="image/*"
                            capture="environment"
                            onChange={(e) => handleFileSelect(e, true)}
                            className="hidden"
                          />
                        </label>
                        <label className="flex items-center justify-center gap-2 px-3 py-2 border-2 border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 cursor-pointer transition-colors">
                          <Upload size={20} />
                          <span className="text-sm font-medium">Upload</span>
                          <input
                            type="file"
                            accept="image/*,.pdf"
                            onChange={(e) => handleFileSelect(e, false)}
                            className="hidden"
                          />
                        </label>
                      </div>
                      {newExpenseItem.receipt_file && (
                        <p className="mt-2 text-sm text-green-600 flex items-center gap-1">
                          <CheckCircle size={16} />
                          {newExpenseItem.receipt_file.name}
                        </p>
                      )}
                      {analyzingReceipt && (
                        <p className="mt-2 text-sm text-purple-600 flex items-center gap-1">
                          <Sparkles size={16} className="animate-spin" />
                          Yiri IA analyse votre reçu...
                        </p>
                      )}
                      {convertingCurrency && (
                        <p className="mt-2 text-sm text-blue-600 flex items-center gap-1">
                          <DollarSign size={16} className="animate-pulse" />
                          Conversion de devise en cours...
                        </p>
                      )}
                    </div>
                  </div>
                  <button
                    onClick={addExpenseItem}
                    disabled={uploading}
                    className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400"
                  >
                    {uploading ? 'Upload en cours...' : 'Ajouter la dépense'}
                  </button>
                </div>
              )}

              {/* Liste des dépenses */}
              <div>
                <h3 className="font-semibold text-gray-900 mb-4">Dépenses ({expenseItems.length})</h3>
                <div className="space-y-3">
                  {expenseItems.map((item) => (
                    <div key={item.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-2xl">
                              {expenseCategories.find(c => c.value === item.category)?.icon}
                            </span>
                            <h4 className="font-medium text-gray-900">{item.description}</h4>
                          </div>
                          <div className="flex items-center gap-4 text-sm text-gray-600">
                            <span>{new Date(item.date).toLocaleDateString('fr-FR')}</span>
                            <span className="font-medium text-blue-600">
                              {item.amount.toLocaleString()} {selectedReport.currency}
                            </span>
                            {item.receipt_url && (
                              <span className="flex items-center gap-1 text-green-600">
                                <CheckCircle size={16} />
                                Reçu joint
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {item.receipt_url && (
                            <button
                              onClick={() => downloadReceipt(item.receipt_url!)}
                              className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg"
                              title="Télécharger le reçu"
                            >
                              <Download size={18} />
                            </button>
                          )}
                          {selectedReport.status === 'draft' && (
                            <button
                              onClick={() => deleteExpenseItem(item.id!, item.receipt_url || null)}
                              className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                              title="Supprimer"
                            >
                              <Trash2 size={18} />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}

                  {expenseItems.length === 0 && (
                    <div className="text-center py-8 text-gray-500">
                      <FileText size={48} className="mx-auto mb-2 text-gray-400" />
                      <p>Aucune dépense ajoutée</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Total */}
              <div className="border-t-2 border-gray-200 pt-4">
                <div className="flex justify-between items-center text-xl font-bold">
                  <span className="text-gray-900">Total:</span>
                  <span className="text-blue-600">
                    {expenseItems.reduce((sum, item) => sum + item.amount, 0).toLocaleString()} {selectedReport.currency}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
