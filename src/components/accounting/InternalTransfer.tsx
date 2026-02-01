import { useState, useEffect } from 'react';
import { ArrowRightLeft, Building2, Eye, Plus, Wallet } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useCompanyCurrency } from '../../hooks/useCompanyCurrency';

interface Bank {
  id: string;
  bank_name: string;
  account_number: string;
  currency: string;
}

interface InternalTransfer {
  id: string;
  transfer_date: string;
  reference: string;
  from_account_type: 'cash' | 'bank';
  from_account_id: string | null;
  to_account_type: 'cash' | 'bank';
  to_account_id: string | null;
  amount: number;
  description: string;
}

export default function InternalTransfer() {
  const { currency } = useCompanyCurrency();
  const [showForm, setShowForm] = useState(false);
  const [banks, setBanks] = useState<Bank[]>([]);
  const [transfers, setTransfers] = useState<InternalTransfer[]>([]);
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState({
    transfer_date: new Date().toISOString().split('T')[0],
    reference: '',
    from_account_type: 'cash' as 'cash' | 'bank',
    from_account_id: '',
    to_account_type: 'bank' as 'cash' | 'bank',
    to_account_id: '',
    amount: '',
    description: ''
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (!profile?.company_id) return;

      const [banksResult, transfersResult] = await Promise.all([
        supabase
          .from('banks')
          .select('*')
          .eq('company_id', profile.company_id)
          .eq('is_active', true),
        supabase
          .from('internal_transfers')
          .select('*')
          .eq('company_id', profile.company_id)
          .order('transfer_date', { ascending: false })
      ]);

      if (banksResult.data) setBanks(banksResult.data);
      if (transfersResult.data) setTransfers(transfersResult.data);
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (formData.from_account_type === formData.to_account_type &&
        formData.from_account_id === formData.to_account_id) {
      alert('Le compte source et destination ne peuvent pas être identiques');
      return;
    }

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

      const { error } = await supabase
        .from('internal_transfers')
        .insert([
          {
            company_id: profile.company_id,
            transfer_date: formData.transfer_date,
            reference: formData.reference,
            from_account_type: formData.from_account_type,
            from_account_id: formData.from_account_type === 'bank' ? formData.from_account_id : null,
            to_account_type: formData.to_account_type,
            to_account_id: formData.to_account_type === 'bank' ? formData.to_account_id : null,
            amount: parseFloat(formData.amount),
            description: formData.description
          }
        ]);

      if (error) throw error;

      alert('Virement interne enregistré avec succès');
      setFormData({
        transfer_date: new Date().toISOString().split('T')[0],
        reference: '',
        from_account_type: 'cash',
        from_account_id: '',
        to_account_type: 'bank',
        to_account_id: '',
        amount: '',
        description: ''
      });
      setShowForm(false);
      await fetchData();
    } catch (error) {
      alert('Erreur lors de la création du virement');
    }
  };

  const getBankName = (bankId: string | null) => {
    if (!bankId) return 'N/A';
    const bank = banks.find(b => b.id === bankId);
    return bank ? bank.bank_name : 'N/A';
  };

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
          <h2 className="text-2xl font-bold text-gray-900">Virements Internes</h2>
          <p className="text-gray-600 mt-1">Transferts entre Caisse et Banques</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
        >
          <Plus size={20} />
          Nouveau virement
        </button>
      </div>

      {showForm && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Nouveau virement interne</h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Date du virement
                </label>
                <input
                  type="date"
                  value={formData.transfer_date}
                  onChange={(e) => setFormData({ ...formData, transfer_date: e.target.value })}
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
                  placeholder="Ex: VIR-001"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="border border-gray-200 rounded-lg p-4">
                <h4 className="font-medium text-gray-900 mb-3 flex items-center gap-2">
                  <ArrowRightLeft className="text-red-500" size={20} />
                  Compte source (Débit)
                </h4>
                <div className="space-y-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Type de compte
                    </label>
                    <select
                      value={formData.from_account_type}
                      onChange={(e) => setFormData({
                        ...formData,
                        from_account_type: e.target.value as 'cash' | 'bank',
                        from_account_id: ''
                      })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      required
                    >
                      <option value="cash">Caisse Interne</option>
                      <option value="bank">Banque Locale</option>
                    </select>
                  </div>

                  {formData.from_account_type === 'bank' && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Sélectionner la banque
                      </label>
                      <select
                        value={formData.from_account_id}
                        onChange={(e) => setFormData({ ...formData, from_account_id: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        required
                      >
                        <option value="">-- Choisir une banque --</option>
                        {banks.map((bank) => (
                          <option key={bank.id} value={bank.id}>
                            {bank.bank_name} - {bank.account_number}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
              </div>

              <div className="border border-gray-200 rounded-lg p-4">
                <h4 className="font-medium text-gray-900 mb-3 flex items-center gap-2">
                  <ArrowRightLeft className="text-green-500" size={20} />
                  Compte destination (Crédit)
                </h4>
                <div className="space-y-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Type de compte
                    </label>
                    <select
                      value={formData.to_account_type}
                      onChange={(e) => setFormData({
                        ...formData,
                        to_account_type: e.target.value as 'cash' | 'bank',
                        to_account_id: ''
                      })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      required
                    >
                      <option value="cash">Caisse Interne</option>
                      <option value="bank">Banque Locale</option>
                    </select>
                  </div>

                  {formData.to_account_type === 'bank' && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Sélectionner la banque
                      </label>
                      <select
                        value={formData.to_account_id}
                        onChange={(e) => setFormData({ ...formData, to_account_id: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        required
                      >
                        <option value="">-- Choisir une banque --</option>
                        {banks.map((bank) => (
                          <option key={bank.id} value={bank.id}>
                            {bank.bank_name} - {bank.account_number}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
              </div>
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
                placeholder="Ex: 5000000"
                min="0"
                step="1"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Description
              </label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                rows={3}
                placeholder="Motif du virement..."
              />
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
                className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors"
              >
                Enregistrer le virement
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="p-6 border-b bg-gray-50">
          <h3 className="font-semibold text-gray-900">Historique des virements</h3>
        </div>

        {transfers.length === 0 ? (
          <div className="p-8 text-center text-gray-500">
            Aucun virement interne enregistré
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Date</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Référence</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Source</th>
                  <th className="text-center py-3 px-4 text-sm font-semibold text-gray-700">→</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Destination</th>
                  <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Montant</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Description</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {transfers.map((transfer) => (
                  <tr key={transfer.id} className="hover:bg-gray-50">
                    <td className="py-3 px-4 text-sm text-gray-900">
                      {new Date(transfer.transfer_date).toLocaleDateString('fr-FR')}
                    </td>
                    <td className="py-3 px-4 text-sm text-gray-900">
                      <div className="flex items-center gap-2">
                        <Eye size={16} className="text-gray-400" />
                        <span>{transfer.reference}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-sm">
                      <div className="flex items-center gap-2">
                        {transfer.from_account_type === 'cash' ? (
                          <>
                            <Wallet className="text-green-600" size={16} />
                            <span>Caisse Interne</span>
                          </>
                        ) : (
                          <>
                            <Building2 className="text-blue-600" size={16} />
                            <span>{getBankName(transfer.from_account_id)}</span>
                          </>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <ArrowRightLeft className="text-gray-400 mx-auto" size={16} />
                    </td>
                    <td className="py-3 px-4 text-sm">
                      <div className="flex items-center gap-2">
                        {transfer.to_account_type === 'cash' ? (
                          <>
                            <Wallet className="text-green-600" size={16} />
                            <span>Caisse Interne</span>
                          </>
                        ) : (
                          <>
                            <Building2 className="text-blue-600" size={16} />
                            <span>{getBankName(transfer.to_account_id)}</span>
                          </>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-sm text-right font-medium text-gray-900">
                      {formatAmount(transfer.amount)} {currency}
                    </td>
                    <td className="py-3 px-4 text-sm text-gray-600">{transfer.description}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
