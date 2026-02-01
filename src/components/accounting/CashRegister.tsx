import { useState, useEffect } from 'react';
import { Download, Eye, Plus, TrendingDown, TrendingUp, Wallet } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useCompanyCurrency } from '../../hooks/useCompanyCurrency';

interface CashTransaction {
  id: string;
  transaction_date: string;
  reference: string;
  description: string;
  transaction_type: 'in' | 'out';
  amount: number;
  category: string;
  created_at: string;
}

export default function CashRegister() {
  const { currency } = useCompanyCurrency();
  const [transactions, setTransactions] = useState<CashTransaction[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<{ company_id: string } | null>(null);

  const [formData, setFormData] = useState({
    date: new Date().toISOString().split('T')[0],
    reference: '',
    description: '',
    type: 'in' as 'in' | 'out',
    amount: '',
    category: ''
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setLoading(false);
        return;
      }

      const { data: profileData } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (!profileData?.company_id) {
        setLoading(false);
        return;
      }

      setProfile(profileData);

      const { data: transactionsData, error } = await supabase
        .from('cash_transactions')
        .select('*')
        .eq('company_id', profileData.company_id)
        .order('transaction_date', { ascending: false })
        .order('created_at', { ascending: false });

      if (error) {
              } else {
        setTransactions(transactionsData || []);
      }
    } catch (error) {
          } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!profile?.company_id) {
      alert('Erreur: Entreprise non trouvée');
      return;
    }

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { error } = await supabase
        .from('cash_transactions')
        .insert([
          {
            company_id: profile.company_id,
            transaction_date: formData.date,
            reference: formData.reference,
            description: formData.description,
            transaction_type: formData.type,
            amount: parseFloat(formData.amount),
            category: formData.category,
            created_by: user.id
          }
        ]);

      if (error) throw error;

      alert('Transaction enregistrée avec succès');
      setFormData({
        date: new Date().toISOString().split('T')[0],
        reference: '',
        description: '',
        type: 'in',
        amount: '',
        category: ''
      });
      setShowForm(false);
      await loadData();
    } catch (error) {
            alert('Erreur lors de l\'enregistrement');
    }
  };

  const calculateTotals = () => {
    const totalIn = transactions
      .filter(t => t.transaction_type === 'in')
      .reduce((sum, t) => sum + Number(t.amount), 0);
    const totalOut = transactions
      .filter(t => t.transaction_type === 'out')
      .reduce((sum, t) => sum + Number(t.amount), 0);
    return { totalIn, totalOut, balance: totalIn - totalOut };
  };

  const { totalIn, totalOut, balance } = calculateTotals();

  const formatAmount = (amount: number) => {
    return new Intl.NumberFormat('fr-FR', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount);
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
          <h2 className="text-2xl font-bold text-gray-900">Caisse Interne</h2>
          <p className="text-gray-600 mt-1">Gestion de la caisse</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
        >
          <Plus size={20} />
          Nouvelle opération
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-2">
            <Wallet className="text-blue-600" size={24} />
          </div>
          <p className="text-sm text-gray-600 mb-1">Solde actuel</p>
          <p className={`text-2xl font-bold ${
            balance >= 0 ? 'text-green-600' : 'text-red-600'
          }`}>
            {formatAmount(balance)} {currency}
          </p>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-2">
            <TrendingUp className="text-green-600" size={24} />
          </div>
          <p className="text-sm text-gray-600 mb-1">Total entrées</p>
          <p className="text-2xl font-bold text-green-600">
            {formatAmount(totalIn)} {currency}
          </p>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-2">
            <TrendingDown className="text-red-600" size={24} />
          </div>
          <p className="text-sm text-gray-600 mb-1">Total sorties</p>
          <p className="text-2xl font-bold text-red-600">
            {formatAmount(totalOut)} {currency}
          </p>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-2">
            <Wallet className="text-orange-600" size={24} />
          </div>
          <p className="text-sm text-gray-600 mb-1">Différence</p>
          <p className={`text-2xl font-bold ${
            balance >= 0 ? 'text-green-600' : 'text-red-600'
          }`}>
            {formatAmount(balance)} {currency}
          </p>
        </div>
      </div>

      {showForm && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Nouvelle opération de caisse</h3>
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
                  placeholder="N° de reçu"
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

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Type d'opération
                </label>
                <select
                  value={formData.type}
                  onChange={(e) => setFormData({ ...formData, type: e.target.value as 'in' | 'out' })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="in">Entrée</option>
                  <option value="out">Sortie</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Catégorie
                </label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                >
                  <option value="">Sélectionner</option>
                  <option value="vente">Vente</option>
                  <option value="achat">Achat</option>
                  <option value="charge">Charge</option>
                  <option value="salaire">Salaire</option>
                  <option value="autre">Autre</option>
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
        </div>
      )}

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="p-6 border-b bg-gray-50 flex justify-between items-center">
          <div>
            <h3 className="font-semibold text-gray-900">Journal de caisse</h3>
            <p className="text-sm text-gray-600 mt-1">Historique des mouvements</p>
          </div>
          <button className="border border-gray-300 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-50 transition-colors flex items-center gap-2">
            <Download size={20} />
            Exporter
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Date</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Référence</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Description</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Catégorie</th>
                <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Entrée</th>
                <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Sortie</th>
                <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Solde</th>
              </tr>
            </thead>
            <tbody>
              {transactions.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-12">
                    <Wallet className="mx-auto text-gray-400 mb-3" size={48} />
                    <p className="text-gray-500">Aucune opération</p>
                    <p className="text-sm text-gray-400 mt-1">
                      Les mouvements de caisse apparaîtront ici
                    </p>
                  </td>
                </tr>
              ) : (
                (() => {
                  let runningBalance = 0;
                  return [...transactions].reverse().map((transaction) => {
                    if (transaction.transaction_type === 'in') {
                      runningBalance += Number(transaction.amount);
                    } else {
                      runningBalance -= Number(transaction.amount);
                    }
                    return (
                      <tr key={transaction.id} className="border-t hover:bg-gray-50">
                        <td className="py-3 px-4 text-sm">
                          {new Date(transaction.transaction_date).toLocaleDateString('fr-FR')}
                        </td>
                        <td className="py-3 px-4 text-sm">
                          <div className="flex items-center gap-2">
                            <Eye size={16} className="text-gray-400" />
                            <span>{transaction.reference}</span>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-sm">{transaction.description}</td>
                        <td className="py-3 px-4 text-sm">
                          <span className="px-2 py-1 bg-gray-100 text-gray-700 rounded text-xs">
                            {transaction.category}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-sm text-right text-green-600 font-medium">
                          {transaction.transaction_type === 'in' ? `${formatAmount(Number(transaction.amount))} ${currency}` : '-'}
                        </td>
                        <td className="py-3 px-4 text-sm text-right text-red-600 font-medium">
                          {transaction.transaction_type === 'out' ? `${formatAmount(Number(transaction.amount))} ${currency}` : '-'}
                        </td>
                        <td className={`py-3 px-4 text-sm text-right font-bold ${
                          runningBalance >= 0 ? 'text-green-600' : 'text-red-600'
                        }`}>
                          {formatAmount(runningBalance)} {currency}
                        </td>
                      </tr>
                    );
                  }).reverse();
                })()
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
