import { useState, useEffect } from 'react';
import { FileText, TrendingUp, TrendingDown, DollarSign, Calendar, Download, Filter, BarChart3, PieChart } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { useCompanyCurrency } from '../../hooks/useCompanyCurrency';
import { formatCurrency } from '../../utils/formatCurrency';

interface Account {
  id: string;
  account_number: string;
  account_name: string;
  account_type: string;
  balance: number;
}

interface JournalEntry {
  id: string;
  entry_date: string;
  account_id: string;
  debit_amount: number;
  credit_amount: number;
  description: string;
  accounts: {
    account_number: string;
    account_name: string;
    account_type: string;
  };
}

type StatementType = 'balance_sheet' | 'income_statement' | 'cash_flow';

export default function FinancialStatements() {
  const { user } = useAuth();
  const { currency } = useCompanyCurrency();
  const [loading, setLoading] = useState(true);
  const [statementType, setStatementType] = useState<StatementType>('balance_sheet');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [journalEntries, setJournalEntries] = useState<JournalEntry[]>([]);

  useEffect(() => {
    const firstDayOfYear = new Date(new Date().getFullYear(), 0, 1).toISOString().split('T')[0];
    setStartDate(firstDayOfYear);
  }, []);

  useEffect(() => {
    if (user && startDate && endDate) {
      fetchData();
    }
  }, [user, startDate, endDate]);

  const fetchData = async () => {
    try {
      if (!user) return;

      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (!profile?.company_id) return;

      const [accountsResult, entriesResult] = await Promise.all([
        supabase
          .from('chart_of_accounts')
          .select('*')
          .eq('company_id', profile.company_id)
          .order('account_number'),
        supabase
          .from('journal_entries')
          .select(`
            *,
            accounts:chart_of_accounts(account_number, account_name, account_type)
          `)
          .eq('company_id', profile.company_id)
          .gte('entry_date', startDate)
          .lte('entry_date', endDate)
          .order('entry_date')
      ]);

      if (accountsResult.data) setAccounts(accountsResult.data);
      if (entriesResult.data) setJournalEntries(entriesResult.data as any);
    } catch (error) {
          } finally {
      setLoading(false);
    }
  };

  const calculateAccountBalance = (accountNumber: string) => {
    return journalEntries
      .filter(entry => entry.accounts?.account_number === accountNumber)
      .reduce((sum, entry) => sum + entry.debit_amount - entry.credit_amount, 0);
  };

  const groupAccountsByType = () => {
    const grouped: Record<string, Account[]> = {};

    accounts.forEach(account => {
      const type = account.account_type || 'Autre';
      if (!grouped[type]) {
        grouped[type] = [];
      }
      const balance = calculateAccountBalance(account.account_number);
      grouped[type].push({ ...account, balance });
    });

    return grouped;
  };

  const getBalanceSheetData = () => {
    const grouped = groupAccountsByType();

    const assets = {
      fixedAssets: grouped['Actif immobilisé'] || [],
      currentAssets: grouped['Actif circulant'] || [],
      total: 0
    };

    const liabilities = {
      equity: grouped['Capitaux propres'] || [],
      longTermDebt: grouped['Dettes à long terme'] || [],
      currentLiabilities: grouped['Passif circulant'] || [],
      total: 0
    };

    assets.total = [...assets.fixedAssets, ...assets.currentAssets].reduce((sum, acc) => sum + acc.balance, 0);
    liabilities.total = [...liabilities.equity, ...liabilities.longTermDebt, ...liabilities.currentLiabilities].reduce((sum, acc) => sum + acc.balance, 0);

    return { assets, liabilities };
  };

  const getIncomeStatementData = () => {
    const grouped = groupAccountsByType();

    const revenue = grouped['Produits'] || [];
    const expenses = grouped['Charges'] || [];

    const totalRevenue = revenue.reduce((sum, acc) => sum + Math.abs(acc.balance), 0);
    const totalExpenses = expenses.reduce((sum, acc) => sum + Math.abs(acc.balance), 0);
    const netIncome = totalRevenue - totalExpenses;

    return { revenue, expenses, totalRevenue, totalExpenses, netIncome };
  };

  const getCashFlowData = () => {
    const grouped = groupAccountsByType();

    const operatingActivities = journalEntries
      .filter(entry => ['Produits', 'Charges'].includes(entry.accounts?.account_type || ''))
      .reduce((sum, entry) => sum + entry.debit_amount - entry.credit_amount, 0);

    const investingActivities = journalEntries
      .filter(entry => entry.accounts?.account_type === 'Actif immobilisé')
      .reduce((sum, entry) => sum + entry.debit_amount - entry.credit_amount, 0);

    const financingActivities = journalEntries
      .filter(entry => ['Capitaux propres', 'Dettes à long terme'].includes(entry.accounts?.account_type || ''))
      .reduce((sum, entry) => sum + entry.debit_amount - entry.credit_amount, 0);

    const netCashFlow = operatingActivities + investingActivities + financingActivities;

    return { operatingActivities, investingActivities, financingActivities, netCashFlow };
  };

  const renderBalanceSheet = () => {
    const { assets, liabilities } = getBalanceSheetData();

    return (
      <div className="grid md:grid-cols-2 gap-6">
        {/* Actif */}
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="bg-blue-50 px-6 py-4 border-b border-gray-200">
            <h3 className="text-lg font-bold text-gray-900">ACTIF</h3>
          </div>
          <div className="p-6 space-y-6">
            {/* Actif immobilisé */}
            {assets.fixedAssets.length > 0 && (
              <div>
                <h4 className="text-sm font-semibold text-gray-700 mb-3 uppercase">Actif immobilisé</h4>
                <div className="space-y-2">
                  {assets.fixedAssets.map(account => (
                    <div key={account.id} className="flex justify-between text-sm">
                      <span className="text-gray-600">{account.account_number} - {account.account_name}</span>
                      <span className="font-medium text-gray-900">{formatCurrency(Math.abs(account.balance), currency)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Actif circulant */}
            {assets.currentAssets.length > 0 && (
              <div>
                <h4 className="text-sm font-semibold text-gray-700 mb-3 uppercase">Actif circulant</h4>
                <div className="space-y-2">
                  {assets.currentAssets.map(account => (
                    <div key={account.id} className="flex justify-between text-sm">
                      <span className="text-gray-600">{account.account_number} - {account.account_name}</span>
                      <span className="font-medium text-gray-900">{formatCurrency(Math.abs(account.balance), currency)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="pt-4 border-t border-gray-200">
              <div className="flex justify-between">
                <span className="font-bold text-gray-900">TOTAL ACTIF</span>
                <span className="font-bold text-blue-600 text-lg">{formatCurrency(Math.abs(assets.total), currency)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Passif */}
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="bg-green-50 px-6 py-4 border-b border-gray-200">
            <h3 className="text-lg font-bold text-gray-900">PASSIF</h3>
          </div>
          <div className="p-6 space-y-6">
            {/* Capitaux propres */}
            {liabilities.equity.length > 0 && (
              <div>
                <h4 className="text-sm font-semibold text-gray-700 mb-3 uppercase">Capitaux propres</h4>
                <div className="space-y-2">
                  {liabilities.equity.map(account => (
                    <div key={account.id} className="flex justify-between text-sm">
                      <span className="text-gray-600">{account.account_number} - {account.account_name}</span>
                      <span className="font-medium text-gray-900">{formatCurrency(Math.abs(account.balance), currency)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Dettes à long terme */}
            {liabilities.longTermDebt.length > 0 && (
              <div>
                <h4 className="text-sm font-semibold text-gray-700 mb-3 uppercase">Dettes à long terme</h4>
                <div className="space-y-2">
                  {liabilities.longTermDebt.map(account => (
                    <div key={account.id} className="flex justify-between text-sm">
                      <span className="text-gray-600">{account.account_number} - {account.account_name}</span>
                      <span className="font-medium text-gray-900">{formatCurrency(Math.abs(account.balance), currency)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Passif circulant */}
            {liabilities.currentLiabilities.length > 0 && (
              <div>
                <h4 className="text-sm font-semibold text-gray-700 mb-3 uppercase">Passif circulant</h4>
                <div className="space-y-2">
                  {liabilities.currentLiabilities.map(account => (
                    <div key={account.id} className="flex justify-between text-sm">
                      <span className="text-gray-600">{account.account_number} - {account.account_name}</span>
                      <span className="font-medium text-gray-900">{formatCurrency(Math.abs(account.balance), currency)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="pt-4 border-t border-gray-200">
              <div className="flex justify-between">
                <span className="font-bold text-gray-900">TOTAL PASSIF</span>
                <span className="font-bold text-green-600 text-lg">{formatCurrency(Math.abs(liabilities.total), currency)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderIncomeStatement = () => {
    const { revenue, expenses, totalRevenue, totalExpenses, netIncome } = getIncomeStatementData();

    return (
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="bg-purple-50 px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-bold text-gray-900">Compte de résultat</h3>
          <p className="text-sm text-gray-600 mt-1">
            Du {new Date(startDate).toLocaleDateString('fr-FR')} au {new Date(endDate).toLocaleDateString('fr-FR')}
          </p>
        </div>

        <div className="p-6 space-y-6">
          {/* Produits */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <TrendingUp className="text-green-500" size={20} />
              <h4 className="text-sm font-semibold text-gray-700 uppercase">Produits</h4>
            </div>
            <div className="space-y-2">
              {revenue.map(account => (
                <div key={account.id} className="flex justify-between text-sm pl-6">
                  <span className="text-gray-600">{account.account_number} - {account.account_name}</span>
                  <span className="font-medium text-green-600">{formatCurrency(Math.abs(account.balance), currency)}</span>
                </div>
              ))}
              <div className="flex justify-between text-sm font-semibold pt-2 border-t border-gray-200 pl-6">
                <span className="text-gray-900">Total des produits</span>
                <span className="text-green-600">{formatCurrency(totalRevenue, currency)}</span>
              </div>
            </div>
          </div>

          {/* Charges */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <TrendingDown className="text-red-500" size={20} />
              <h4 className="text-sm font-semibold text-gray-700 uppercase">Charges</h4>
            </div>
            <div className="space-y-2">
              {expenses.map(account => (
                <div key={account.id} className="flex justify-between text-sm pl-6">
                  <span className="text-gray-600">{account.account_number} - {account.account_name}</span>
                  <span className="font-medium text-red-600">{formatCurrency(Math.abs(account.balance), currency)}</span>
                </div>
              ))}
              <div className="flex justify-between text-sm font-semibold pt-2 border-t border-gray-200 pl-6">
                <span className="text-gray-900">Total des charges</span>
                <span className="text-red-600">{formatCurrency(totalExpenses, currency)}</span>
              </div>
            </div>
          </div>

          {/* Résultat net */}
          <div className="bg-gray-50 rounded-lg p-4 border-t-4 border-purple-500">
            <div className="flex justify-between items-center">
              <div>
                <div className="text-sm text-gray-600 mb-1">Résultat net</div>
                <div className={`text-2xl font-bold ${netIncome >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {formatCurrency(netIncome, currency)}
                </div>
              </div>
              <div className={`p-3 rounded-full ${netIncome >= 0 ? 'bg-green-100' : 'bg-red-100'}`}>
                {netIncome >= 0 ? (
                  <TrendingUp className="text-green-600" size={32} />
                ) : (
                  <TrendingDown className="text-red-600" size={32} />
                )}
              </div>
            </div>
            <div className="mt-3 text-xs text-gray-600">
              Marge: {totalRevenue > 0 ? ((netIncome / totalRevenue) * 100).toFixed(2) : 0}%
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderCashFlow = () => {
    const { operatingActivities, investingActivities, financingActivities, netCashFlow } = getCashFlowData();

    return (
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="bg-orange-50 px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-bold text-gray-900">Tableau de flux de trésorerie</h3>
          <p className="text-sm text-gray-600 mt-1">
            Du {new Date(startDate).toLocaleDateString('fr-FR')} au {new Date(endDate).toLocaleDateString('fr-FR')}
          </p>
        </div>

        <div className="p-6 space-y-6">
          {/* Activités opérationnelles */}
          <div className="border-b border-gray-200 pb-4">
            <h4 className="text-sm font-semibold text-gray-700 mb-3 uppercase">Flux de trésorerie liés aux activités opérationnelles</h4>
            <div className="flex justify-between text-sm pl-6">
              <span className="text-gray-600">Résultat net des opérations</span>
              <span className={`font-medium ${operatingActivities >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                {formatCurrency(operatingActivities, currency)}
              </span>
            </div>
          </div>

          {/* Activités d'investissement */}
          <div className="border-b border-gray-200 pb-4">
            <h4 className="text-sm font-semibold text-gray-700 mb-3 uppercase">Flux de trésorerie liés aux activités d'investissement</h4>
            <div className="flex justify-between text-sm pl-6">
              <span className="text-gray-600">Acquisitions et cessions d'immobilisations</span>
              <span className={`font-medium ${investingActivities >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                {formatCurrency(investingActivities, currency)}
              </span>
            </div>
          </div>

          {/* Activités de financement */}
          <div className="border-b border-gray-200 pb-4">
            <h4 className="text-sm font-semibold text-gray-700 mb-3 uppercase">Flux de trésorerie liés aux activités de financement</h4>
            <div className="flex justify-between text-sm pl-6">
              <span className="text-gray-600">Variation des capitaux propres et dettes</span>
              <span className={`font-medium ${financingActivities >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                {formatCurrency(financingActivities, currency)}
              </span>
            </div>
          </div>

          {/* Variation nette */}
          <div className="bg-gray-50 rounded-lg p-4 border-t-4 border-orange-500">
            <div className="flex justify-between items-center">
              <div>
                <div className="text-sm text-gray-600 mb-1">Variation nette de trésorerie</div>
                <div className={`text-2xl font-bold ${netCashFlow >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {formatCurrency(netCashFlow, currency)}
                </div>
              </div>
              <div className={`p-3 rounded-full ${netCashFlow >= 0 ? 'bg-green-100' : 'bg-red-100'}`}>
                <DollarSign className={netCashFlow >= 0 ? 'text-green-600' : 'text-red-600'} size={32} />
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <div className="flex justify-between items-start">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">États financiers</h2>
          <p className="text-gray-600 mt-1">Bilan, compte de résultat et tableau de flux de trésorerie</p>
        </div>
        <button
          className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
          onClick={() => window.print()}
        >
          <Download size={20} />
          Exporter PDF
        </button>
      </div>

      {/* Filtres */}
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <div className="flex items-center gap-2 mb-4">
          <Filter size={20} className="text-gray-500" />
          <span className="text-sm font-medium text-gray-700">Paramètres</span>
        </div>
        <div className="grid md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Type d'état</label>
            <select
              value={statementType}
              onChange={(e) => setStatementType(e.target.value as StatementType)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            >
              <option value="balance_sheet">Bilan comptable</option>
              <option value="income_statement">Compte de résultat</option>
              <option value="cash_flow">Tableau de flux de trésorerie</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Date de début</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Date de fin</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>
      </div>

      {/* Onglets */}
      <div className="flex gap-2 border-b border-gray-200">
        <button
          onClick={() => setStatementType('balance_sheet')}
          className={`px-6 py-3 font-medium text-sm transition-colors ${
            statementType === 'balance_sheet'
              ? 'border-b-2 border-blue-600 text-blue-600'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          <div className="flex items-center gap-2">
            <BarChart3 size={18} />
            Bilan comptable
          </div>
        </button>
        <button
          onClick={() => setStatementType('income_statement')}
          className={`px-6 py-3 font-medium text-sm transition-colors ${
            statementType === 'income_statement'
              ? 'border-b-2 border-blue-600 text-blue-600'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          <div className="flex items-center gap-2">
            <PieChart size={18} />
            Compte de résultat
          </div>
        </button>
        <button
          onClick={() => setStatementType('cash_flow')}
          className={`px-6 py-3 font-medium text-sm transition-colors ${
            statementType === 'cash_flow'
              ? 'border-b-2 border-blue-600 text-blue-600'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          <div className="flex items-center gap-2">
            <DollarSign size={18} />
            Flux de trésorerie
          </div>
        </button>
      </div>

      {/* Contenu */}
      {accounts.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 p-8 text-center">
          <FileText className="mx-auto text-gray-400 mb-4" size={64} />
          <h3 className="text-xl font-bold text-gray-900 mb-2">Aucune donnée comptable</h3>
          <p className="text-gray-600">
            Vous devez d'abord créer des comptes et des écritures comptables pour générer des états financiers.
          </p>
        </div>
      ) : (
        <>
          {statementType === 'balance_sheet' && renderBalanceSheet()}
          {statementType === 'income_statement' && renderIncomeStatement()}
          {statementType === 'cash_flow' && renderCashFlow()}
        </>
      )}
    </div>
  );
}
