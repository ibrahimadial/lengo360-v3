import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { Download, Eye, FileText, Search } from 'lucide-react';
import { useCompanyCurrency } from '../../hooks/useCompanyCurrency';

interface LedgerEntry {
  date: string;
  reference: string;
  description: string;
  debit: number;
  credit: number;
  balance: number;
}

interface Account {
  code: string;
  name: string;
}

export default function GeneralLedger() {
  const { currency } = useCompanyCurrency();
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [selectedAccount, setSelectedAccount] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [entries, setEntries] = useState<LedgerEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAccounts();
  }, []);

  const fetchAccounts = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profileData } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (!profileData?.company_id) return;

      const { data, error } = await supabase
        .from('accounting_plan')
        .select('account_number, account_name')
        .eq('company_id', profileData.company_id)
        .order('account_number');

      if (error) throw error;
      if (data) {
        setAccounts(data.map(account => ({
          code: account.account_number,
          name: account.account_name
        })));
      }
    } catch (error) {
          } finally {
      setLoading(false);
    }
  };

  const handleSearch = async () => {
    if (!selectedAccount) {
      alert('Veuillez sélectionner un compte');
      return;
    }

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

      const { data: lines, error } = await supabase
        .from('accounting_entry_lines')
        .select(`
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
        .eq('account_number', selectedAccount)
        .eq('company_id', profileData.company_id);

      if (error) throw error;

      let runningBalance = 0;
      const ledgerEntries: LedgerEntry[] = [];

      if (lines) {
        const filteredLines = lines
          .filter((line: any) => {
            const entryDate = line.accounting_entries.entry_date;
            if (startDate && entryDate < startDate) return false;
            if (endDate && entryDate > endDate) return false;
            return true;
          })
          .sort((a: any, b: any) => {
            return new Date(a.accounting_entries.entry_date).getTime() -
                   new Date(b.accounting_entries.entry_date).getTime();
          });

        filteredLines.forEach((line: any) => {
          const debit = parseFloat(line.debit || 0);
          const credit = parseFloat(line.credit || 0);
          runningBalance += debit - credit;

          ledgerEntries.push({
            date: new Date(line.accounting_entries.entry_date).toLocaleDateString('fr-FR'),
            reference: line.accounting_entries.entry_number,
            description: line.label,
            debit,
            credit,
            balance: runningBalance
          });
        });
      }

      setEntries(ledgerEntries);
    } catch (error) {
            alert('Erreur lors du chargement du grand livre');
    } finally {
      setLoading(false);
    }
  };

  const calculateTotals = () => {
    const totalDebit = entries.reduce((sum, entry) => sum + entry.debit, 0);
    const totalCredit = entries.reduce((sum, entry) => sum + entry.credit, 0);
    return { totalDebit, totalCredit };
  };

  const { totalDebit, totalCredit } = calculateTotals();

  if (loading) {
    return <div className="flex items-center justify-center h-64">Chargement...</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Grand livre</h2>
        <p className="text-gray-600 mt-1">Consultation du grand livre par compte</p>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Compte
            </label>
            <select
              value={selectedAccount}
              onChange={(e) => setSelectedAccount(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">Sélectionner un compte</option>
              {accounts.map((account) => (
                <option key={account.code} value={account.code}>
                  {account.code} - {account.name}
                </option>
              ))}
            </select>
          </div>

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
        </div>

        <div className="flex gap-3">
          <button
            onClick={handleSearch}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
          >
            <Search size={20} />
            Consulter
          </button>
          <button
            className="border border-gray-300 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-50 transition-colors flex items-center gap-2"
          >
            <Download size={20} />
            Exporter
          </button>
        </div>
      </div>

      {selectedAccount && (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="p-6 border-b bg-gray-50">
            <h3 className="font-semibold text-gray-900">
              Grand livre du compte: {selectedAccount}
            </h3>
            <p className="text-sm text-gray-600 mt-1">
              {accounts.find(a => a.code === selectedAccount)?.name}
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Date</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Référence</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Libellé</th>
                  <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Débit</th>
                  <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Crédit</th>
                  <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Solde</th>
                </tr>
              </thead>
              <tbody>
                {entries.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-12">
                      <FileText className="mx-auto text-gray-400 mb-3" size={48} />
                      <p className="text-gray-500">Aucune écriture pour ce compte</p>
                      <p className="text-sm text-gray-400 mt-1">
                        Les écritures apparaîtront ici après leur saisie
                      </p>
                    </td>
                  </tr>
                ) : (
                  entries.map((entry, index) => (
                    <tr key={index} className="border-t hover:bg-gray-50">
                      <td className="py-3 px-4 text-sm">{entry.date}</td>
                      <td className="py-3 px-4 text-sm">
                        <div className="flex items-center gap-2">
                          <Eye size={16} className="text-gray-400" />
                          <span>{entry.reference}</span>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-sm">{entry.description}</td>
                      <td className="py-3 px-4 text-sm text-right">
                        {entry.debit > 0 ? `${entry.debit.toLocaleString()} ${currency}` : '-'}
                      </td>
                      <td className="py-3 px-4 text-sm text-right">
                        {entry.credit > 0 ? `${entry.credit.toLocaleString()} ${currency}` : '-'}
                      </td>
                      <td className={`py-3 px-4 text-sm text-right font-medium ${
                        entry.balance >= 0 ? 'text-green-600' : 'text-red-600'
                      }`}>
                        {entry.balance.toLocaleString()} {currency}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
              {entries.length > 0 && (
                <tfoot className="bg-gray-50 font-semibold">
                  <tr className="border-t-2">
                    <td colSpan={3} className="py-3 px-4 text-sm">Totaux</td>
                    <td className="py-3 px-4 text-sm text-right">{totalDebit.toLocaleString()} {currency}</td>
                    <td className="py-3 px-4 text-sm text-right">{totalCredit.toLocaleString()} {currency}</td>
                    <td className={`py-3 px-4 text-sm text-right ${
                      (totalDebit - totalCredit) >= 0 ? 'text-green-600' : 'text-red-600'
                    }`}>
                      {(totalDebit - totalCredit).toLocaleString()} {currency}
                    </td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
