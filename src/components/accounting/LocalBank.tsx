import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { Building2, Download, Edit2, Eye, Plus, Search, TrendingDown, TrendingUp } from 'lucide-react';
import { useCompanyCurrency } from '../../hooks/useCompanyCurrency';

interface BankTransaction {
  id: string;
  date: string;
  reference: string;
  description: string;
  debit: number;
  credit: number;
  balance: number;
  bank_id: string;
}

interface Bank {
  id: string;
  bank_name: string;
  account_number: string;
  iban?: string;
  swift_bic?: string;
  branch?: string;
  account_holder?: string;
  currency?: string;
  is_active?: boolean;
  balance?: number;
  notes?: string;
}

export default function LocalBank() {
  const { currency } = useCompanyCurrency();
  const [banks, setBanks] = useState<Bank[]>([]);
  const [selectedBank, setSelectedBank] = useState('');
  const [transactions, setTransactions] = useState<BankTransaction[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [showBankForm, setShowBankForm] = useState(false);
  const [editingBankId, setEditingBankId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const [formData, setFormData] = useState({
    date: new Date().toISOString().split('T')[0],
    reference: '',
    description: '',
    type: 'debit',
    amount: ''
  });

  const [bankFormData, setBankFormData] = useState({
    bank_name: '',
    account_number: '',
    currency: ''
  });

  useEffect(() => {
    if (currency && !editingBankId) {
      setBankFormData(prev => ({ ...prev, currency }));
    }
  }, [currency, editingBankId]);

  useEffect(() => {
    fetchBanks();
  }, []);

  useEffect(() => {
    if (selectedBank) {
      fetchBankTransactions();
    } else {
      setTransactions([]);
    }
  }, [selectedBank]);

  const fetchBanks = async () => {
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
        .from('banks')
        .select('*')
        .eq('company_id', profile.company_id);

      if (error) throw error;
      if (data) setBanks(data);
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  const fetchBankTransactions = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (!profile?.company_id) return;

      const { data: lines, error } = await supabase
        .from('accounting_entry_lines')
        .select(`
          id,
          account_number,
          label,
          debit,
          credit,
          created_at,
          accounting_entries!inner(
            entry_number,
            entry_date,
            status
          )
        `)
        .eq('account_number', '521')
        .eq('company_id', profile.company_id);

      if (error) throw error;

      let runningBalance = 0;
      const bankTransactions: BankTransaction[] = [];

      if (lines) {
        const sortedLines = lines.sort((a: any, b: any) => {
          return new Date(a.accounting_entries.entry_date).getTime() -
                 new Date(b.accounting_entries.entry_date).getTime();
        });

        sortedLines.forEach((line: any) => {
          const debit = parseFloat(line.debit || 0);
          const credit = parseFloat(line.credit || 0);
          runningBalance += debit - credit;

          bankTransactions.push({
            id: line.id,
            date: line.accounting_entries.entry_date,
            reference: line.accounting_entries.entry_number,
            description: line.label,
            debit,
            credit,
            balance: runningBalance,
            bank_id: selectedBank
          });
        });
      }

      setTransactions(bankTransactions);
    } catch (error) {
          }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBank) {
      alert('Veuillez sélectionner une banque');
      return;
    }

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id, full_name')
        .eq('id', user.id)
        .maybeSingle();

      if (!profile?.company_id) {
        alert('Vous devez avoir une entreprise associée à votre compte');
        return;
      }

      const amount = parseFloat(formData.amount);
      if (isNaN(amount) || amount <= 0) {
        alert('Montant invalide');
        return;
      }

      const { data: journal } = await supabase
        .from('accounting_journals')
        .select('id')
        .eq('company_id', profile.company_id)
        .eq('code', 'BQ')
        .maybeSingle();

      if (!journal) {
        alert('Journal de banque non trouvé');
        return;
      }

      const entryNumber = `BQ-${Date.now()}`;

      const { data: entry, error: entryError } = await supabase
        .from('accounting_entries')
        .insert({
          company_id: profile.company_id,
          entry_number: entryNumber,
          entry_date: formData.date,
          journal_id: journal.id,
          description: formData.description,
          status: 'validated',
          created_by: user.id
        })
        .select()
        .single();

      if (entryError) throw entryError;

      const lines = [];

      if (formData.type === 'credit') {
        lines.push({
          entry_id: entry.id,
          company_id: profile.company_id,
          account_number: '521',
          label: formData.description,
          debit: amount,
          credit: 0
        });
        lines.push({
          entry_id: entry.id,
          company_id: profile.company_id,
          account_number: '571',
          label: formData.description,
          debit: 0,
          credit: amount
        });
      } else {
        lines.push({
          entry_id: entry.id,
          company_id: profile.company_id,
          account_number: '521',
          label: formData.description,
          debit: 0,
          credit: amount
        });
        lines.push({
          entry_id: entry.id,
          company_id: profile.company_id,
          account_number: '571',
          label: formData.description,
          debit: amount,
          credit: 0
        });
      }

      const { error: linesError } = await supabase
        .from('accounting_entry_lines')
        .insert(lines);

      if (linesError) throw linesError;

      alert('Opération bancaire enregistrée avec succès');
      setFormData({
        date: new Date().toISOString().split('T')[0],
        reference: '',
        description: '',
        type: 'debit',
        amount: ''
      });
      setShowForm(false);
      fetchBankTransactions();
    } catch (error) {
            alert('Erreur lors de l\'enregistrement de l\'opération bancaire');
    }
  };

  const handleEditBank = (bank: Bank) => {
    setBankFormData({
      bank_name: bank.bank_name,
      account_number: bank.account_number,
      currency: bank.currency || currency
    });
    setEditingBankId(bank.id);
    setShowBankForm(true);
  };

  const handleBankSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (profileError) throw profileError;
      if (!profile?.company_id) {
        alert('Vous devez avoir une entreprise associée à votre compte');
        return;
      }

      if (editingBankId) {
        const { error } = await supabase
          .from('banks')
          .update({
            bank_name: bankFormData.bank_name,
            account_number: bankFormData.account_number,
            currency: bankFormData.currency
          })
          .eq('id', editingBankId)
          .eq('company_id', profile.company_id);

        if (error) throw error;
        alert('Banque modifiée avec succès');
      } else {
        const { error } = await supabase
          .from('banks')
          .insert([
            {
              company_id: profile.company_id,
              bank_name: bankFormData.bank_name,
              account_number: bankFormData.account_number,
              currency: bankFormData.currency,
              is_active: true
            }
          ]);

        if (error) throw error;
        alert('Banque créée avec succès');
      }

      setBankFormData({ bank_name: '', account_number: '', currency });
      setEditingBankId(null);
      setShowBankForm(false);
      fetchBanks();
    } catch (error) {
      alert(`Erreur lors de ${editingBankId ? 'la modification' : 'la création'} de la banque`);
    }
  };

  const selectedBankData = banks.find(b => b.id === selectedBank);

  if (loading) {
    return <div className="flex items-center justify-center h-64">Chargement...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Banque Locale</h2>
          <p className="text-gray-600 mt-1">Gestion des comptes bancaires</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => {
              setEditingBankId(null);
              setBankFormData({ bank_name: '', account_number: '', currency });
              setShowBankForm(!showBankForm);
            }}
            className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors flex items-center gap-2"
          >
            <Plus size={20} />
            Ajouter une Banque
          </button>
          <button
            onClick={() => setShowForm(!showForm)}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
          >
            <Plus size={20} />
            Nouvelle opération
          </button>
        </div>
      </div>

      {banks.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Mes Banques</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {banks.map((bank) => (
              <div
                key={bank.id}
                onClick={() => setSelectedBank(bank.id)}
                className={`bg-white rounded-lg border-2 p-4 cursor-pointer transition-all relative ${
                  selectedBank === bank.id
                    ? 'border-blue-500 shadow-md'
                    : 'border-gray-200 hover:border-blue-300'
                }`}
              >
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleEditBank(bank);
                  }}
                  className="absolute top-2 right-2 p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                  title="Modifier la banque"
                >
                  <Edit2 size={16} />
                </button>
                <div className="flex items-center gap-2 mb-3">
                  <Building2 className="text-blue-600" size={24} />
                </div>
                <h4 className="font-semibold text-gray-900 mb-1">{bank.bank_name}</h4>
                <p className="text-sm text-gray-500 mb-2">{bank.account_number}</p>
                <p className="text-xs text-gray-400">{bank.currency || currency}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {showBankForm && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            {editingBankId ? 'Modifier la banque' : 'Ajouter une banque'}
          </h3>
          <form onSubmit={handleBankSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Nom de la banque
                </label>
                <input
                  type="text"
                  value={bankFormData.bank_name}
                  onChange={(e) => setBankFormData({ ...bankFormData, bank_name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Ex: BCRG, UBA, ECOBANK..."
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Numéro de compte
                </label>
                <input
                  type="text"
                  value={bankFormData.account_number}
                  onChange={(e) => setBankFormData({ ...bankFormData, account_number: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Ex: 1234567890"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Devise du compte
                </label>
                <input
                  type="text"
                  value={bankFormData.currency}
                  onChange={(e) => setBankFormData({ ...bankFormData, currency: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Ex: GNF, EUR, USD..."
                  required
                />
              </div>
            </div>
            <div className="flex gap-3 justify-end">
              <button
                type="button"
                onClick={() => {
                  setShowBankForm(false);
                  setEditingBankId(null);
                  setBankFormData({ bank_name: '', account_number: '', currency });
                }}
                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Annuler
              </button>
              <button
                type="submit"
                className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors"
              >
                {editingBankId ? 'Modifier' : 'Ajouter'}
              </button>
            </div>
          </form>
        </div>
      )}

      {showForm && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Nouvelle opération bancaire</h3>

          {!selectedBank && (
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-4">
              <p className="text-sm text-yellow-800">Veuillez d'abord sélectionner une banque ci-dessus</p>
            </div>
          )}

          {selectedBank && (
            <>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Date
                </label>
                <input
                  type="date"
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Référence
                </label>
                <input
                  type="text"
                  value={formData.reference}
                  onChange={(e) => setFormData({ ...formData, reference: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="N° de chèque, virement..."
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Description
              </label>
              <input
                type="text"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Motif de l'opération"
                required
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Type d'opération
                </label>
                <select
                  value={formData.type}
                  onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="debit">Débit (Sortie)</option>
                  <option value="credit">Crédit (Entrée)</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Montant ({currency})
                </label>
                <input
                  type="number"
                  value={formData.amount}
                  onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="0.00"
                  step="0.01"
                  min="0"
                  required
                />
              </div>
            </div>

            <div className="flex gap-3 justify-end">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Annuler
              </button>
              <button
                type="submit"
                className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
              >
                Enregistrer
              </button>
            </div>
          </form>
          </>
          )}

          {!selectedBank && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Fermer
              </button>
            </div>
          )}
        </div>
      )}

      {selectedBank && selectedBankData && (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="p-6 border-b bg-gray-50 flex justify-between items-center">
            <div>
              <h3 className="font-semibold text-gray-900">{selectedBankData.bank_name}</h3>
              <p className="text-sm text-gray-600 mt-1">Relevé bancaire</p>
            </div>
            <button className="border border-gray-300 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-50 transition-colors flex items-center gap-2">
              <Download size={20} />
              Exporter
            </button>
          </div>

          <div className="p-4 bg-gray-50 border-b">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {banks.map((bank) => (
                <div
                  key={bank.id}
                  onClick={() => setSelectedBank(bank.id)}
                  className={`bg-white rounded-lg border-2 p-3 cursor-pointer transition-all ${
                    selectedBank === bank.id
                      ? 'border-blue-500 shadow-md'
                      : 'border-gray-200 hover:border-blue-300'
                  }`}
                >
                  <div className="flex items-center gap-2 mb-2">
                    <Building2 className="text-blue-600" size={20} />
                  </div>
                  <h4 className="font-semibold text-gray-900 text-sm mb-1">{bank.bank_name}</h4>
                  <p className="text-xs text-gray-500 mb-2">{bank.account_number}</p>
                  <p className="text-xs text-gray-400">{bank.currency || currency}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Date</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Référence</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Description</th>
                  <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Débit</th>
                  <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Crédit</th>
                  <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Solde</th>
                </tr>
              </thead>
              <tbody>
                {transactions.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-12">
                      <Building2 className="mx-auto text-gray-400 mb-3" size={48} />
                      <p className="text-gray-500">Aucune transaction</p>
                      <p className="text-sm text-gray-400 mt-1">
                        Les opérations bancaires apparaîtront ici
                      </p>
                    </td>
                  </tr>
                ) : (
                  transactions.map((transaction) => (
                    <tr key={transaction.id} className="border-t hover:bg-gray-50">
                      <td className="py-3 px-4 text-sm">
                        {new Date(transaction.date).toLocaleDateString('fr-FR')}
                      </td>
                      <td className="py-3 px-4 text-sm">
                        <div className="flex items-center gap-2">
                          <Eye size={16} className="text-gray-400" />
                          <span>{transaction.reference}</span>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-sm">{transaction.description}</td>
                      <td className="py-3 px-4 text-sm text-right text-red-600">
                        {transaction.debit > 0 ? `${transaction.debit.toLocaleString()} ${currency}` : '-'}
                      </td>
                      <td className="py-3 px-4 text-sm text-right text-green-600">
                        {transaction.credit > 0 ? `${transaction.credit.toLocaleString()} ${currency}` : '-'}
                      </td>
                      <td className={`py-3 px-4 text-sm text-right font-medium ${
                        transaction.balance >= 0 ? 'text-green-600' : 'text-red-600'
                      }`}>
                        {transaction.balance.toLocaleString()} {currency}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
