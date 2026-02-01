import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { Download, FileText, Calendar } from 'lucide-react';
import { useCompanyCurrency } from '../../hooks/useCompanyCurrency';

interface BalanceAccount {
  code: string;
  name: string;
  debit: number;
  credit: number;
  debitBalance: number;
  creditBalance: number;
}

export default function TrialBalance() {
  const { currency } = useCompanyCurrency();
  const [accounts, setAccounts] = useState<BalanceAccount[]>([]);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);
  const [loading, setLoading] = useState(true);
  const [showDetail, setShowDetail] = useState(false);

  useEffect(() => {
    handleGenerate();
  }, []);

  useEffect(() => {
    if (startDate || endDate) {
      handleGenerate();
    }
  }, [startDate, endDate]);

  const handleGenerate = async () => {
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profileData } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (!profileData?.company_id) return;

      const { data: accountsData, error: accountsError } = await supabase
        .from('accounting_plan')
        .select('account_number, account_name')
        .eq('company_id', profileData.company_id)
        .order('account_number');

      if (accountsError) throw accountsError;

      let query = supabase
        .from('accounting_entry_lines')
        .select(`
          account_number,
          debit,
          credit,
          entry:accounting_entries!inner(
            entry_date,
            company_id,
            status
          )
        `)
        .eq('entry.company_id', profileData.company_id);

      if (startDate) {
        query = query.gte('entry.entry_date', startDate);
      }
      if (endDate) {
        query = query.lte('entry.entry_date', endDate);
      }

      const { data: lines, error: linesError } = await query;

      if (linesError) throw linesError;

      const accountsMap = new Map<string, BalanceAccount>();

      if (accountsData) {
        accountsData.forEach(account => {
          accountsMap.set(account.account_number, {
            code: account.account_number,
            name: account.account_name,
            debit: 0,
            credit: 0,
            debitBalance: 0,
            creditBalance: 0
          });
        });
      }

      if (lines) {
        lines.forEach((line: any) => {
          const account = accountsMap.get(line.account_number);
          if (account) {
            const debit = parseFloat(line.debit || 0);
            const credit = parseFloat(line.credit || 0);

            account.debit += debit;
            account.credit += credit;
          }
        });
      }

      accountsMap.forEach(account => {
        const balance = account.debit - account.credit;
        if (balance > 0) {
          account.debitBalance = balance;
          account.creditBalance = 0;
        } else if (balance < 0) {
          account.debitBalance = 0;
          account.creditBalance = Math.abs(balance);
        }
      });

      setAccounts(Array.from(accountsMap.values()));
    } catch (error) {
            alert('Erreur lors de la génération de la balance');
    } finally {
      setLoading(false);
    }
  };

  const calculateTotals = () => {
    return accounts.reduce((totals, account) => ({
      debit: totals.debit + account.debit,
      credit: totals.credit + account.credit,
      debitBalance: totals.debitBalance + account.debitBalance,
      creditBalance: totals.creditBalance + account.creditBalance
    }), { debit: 0, credit: 0, debitBalance: 0, creditBalance: 0 });
  };

  const totals = calculateTotals();

  if (loading) {
    return <div className="flex items-center justify-center h-64">Chargement...</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Balance comptable</h2>
        <p className="text-gray-600 mt-1">Balance générale des comptes</p>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Date début
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Date fin
            </label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          <div className="flex items-end">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={showDetail}
                onChange={(e) => setShowDetail(e.target.checked)}
                className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />
              <span className="text-sm text-gray-700">Afficher détails</span>
            </label>
          </div>
        </div>

        <div className="flex gap-3">
          <button
            onClick={handleGenerate}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
          >
            <Calendar size={20} />
            Générer
          </button>
          <button
            className="border border-gray-300 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-50 transition-colors flex items-center gap-2"
          >
            <Download size={20} />
            Exporter
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="p-6 border-b bg-gray-50">
          <h3 className="font-semibold text-gray-900">Balance générale</h3>
          {startDate && endDate && (
            <p className="text-sm text-gray-600 mt-1">
              Période: {new Date(startDate).toLocaleDateString('fr-FR')} - {new Date(endDate).toLocaleDateString('fr-FR')}
            </p>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700" rowSpan={2}>
                  Compte
                </th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700" rowSpan={2}>
                  Intitulé
                </th>
                <th className="text-center py-3 px-4 text-sm font-semibold text-gray-700 border-l" colSpan={2}>
                  Mouvements
                </th>
                <th className="text-center py-3 px-4 text-sm font-semibold text-gray-700 border-l" colSpan={2}>
                  Soldes
                </th>
              </tr>
              <tr>
                <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700 border-l">Débit</th>
                <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Crédit</th>
                <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700 border-l">Débiteur</th>
                <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Créditeur</th>
              </tr>
            </thead>
            <tbody>
              {accounts.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-12">
                    <FileText className="mx-auto text-gray-400 mb-3" size={48} />
                    <p className="text-gray-500">Aucune donnée disponible</p>
                    <p className="text-sm text-gray-400 mt-1">
                      La balance sera générée après la saisie des écritures
                    </p>
                  </td>
                </tr>
              ) : (
                accounts.map((account) => {
                  if (!showDetail && account.debit === 0 && account.credit === 0) {
                    return null;
                  }
                  return (
                    <tr key={account.code} className="border-t hover:bg-gray-50">
                      <td className="py-3 px-4 text-sm font-medium">{account.code}</td>
                      <td className="py-3 px-4 text-sm">{account.name}</td>
                      <td className="py-3 px-4 text-sm text-right border-l">
                        {account.debit > 0 ? account.debit.toLocaleString() : '-'}
                      </td>
                      <td className="py-3 px-4 text-sm text-right">
                        {account.credit > 0 ? account.credit.toLocaleString() : '-'}
                      </td>
                      <td className="py-3 px-4 text-sm text-right border-l text-green-600">
                        {account.debitBalance > 0 ? account.debitBalance.toLocaleString() : '-'}
                      </td>
                      <td className="py-3 px-4 text-sm text-right text-red-600">
                        {account.creditBalance > 0 ? account.creditBalance.toLocaleString() : '-'}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
            {accounts.length > 0 && (
              <tfoot className="bg-gray-50 font-semibold border-t-2">
                <tr>
                  <td colSpan={2} className="py-3 px-4 text-sm">Totaux</td>
                  <td className="py-3 px-4 text-sm text-right border-l">
                    {totals.debit.toLocaleString()} {currency}
                  </td>
                  <td className="py-3 px-4 text-sm text-right">
                    {totals.credit.toLocaleString()} {currency}
                  </td>
                  <td className="py-3 px-4 text-sm text-right border-l text-green-600">
                    {totals.debitBalance.toLocaleString()} {currency}
                  </td>
                  <td className="py-3 px-4 text-sm text-right text-red-600">
                    {totals.creditBalance.toLocaleString()} {currency}
                  </td>
                </tr>
                <tr>
                  <td colSpan={6} className="py-2 px-4 text-center text-sm">
                    {totals.debit === totals.credit ? (
                      <span className="text-green-600">✓ Balance équilibrée</span>
                    ) : (
                      <span className="text-red-600">
                        ⚠ Déséquilibre: {Math.abs(totals.debit - totals.credit).toLocaleString()} {currency}
                      </span>
                    )}
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>
    </div>
  );
}
