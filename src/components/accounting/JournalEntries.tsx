import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { Plus, Save, Trash2, Calendar, FileText, ChevronLeft, ChevronRight, Building2 } from 'lucide-react';
import { useCompanyCurrency } from '../../hooks/useCompanyCurrency';

interface JournalEntry {
  id: string;
  date: string;
  journal_id: string;
  reference: string;
  description: string;
  lines: JournalLine[];
  created_at: string;
  company_name?: string;
}

interface JournalLine {
  id: string;
  account_code: string;
  account_name: string;
  debit: number;
  credit: number;
  description: string;
}

interface Journal {
  id: string;
  code: string;
  name: string;
}

interface Account {
  account_number: string;
  account_name: string;
}

export default function JournalEntries() {
  const { currency } = useCompanyCurrency();
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [journals, setJournals] = useState<Journal[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [companyName, setCompanyName] = useState<string>('');
  const entriesPerPage = 10;

  const formatAmount = (amount: number): string => {
    if (amount === 0) return '0';
    const isInteger = amount % 1 === 0;
    return isInteger ? amount.toLocaleString('fr-FR') : amount.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };

  const [formData, setFormData] = useState({
    date: new Date().toISOString().split('T')[0],
    journal_id: '',
    reference: '',
    description: '',
    lines: [
      { account_code: '', account_name: '', debit: 0, credit: 0, description: '' },
      { account_code: '', account_name: '', debit: 0, credit: 0, description: '' }
    ]
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profileData } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (!profileData?.company_id) return;

      const { data: companyData } = await supabase
        .from('companies')
        .select('name')
        .eq('id', profileData.company_id)
        .maybeSingle();

      if (companyData) {
        setCompanyName(companyData.name);
      }

      const [journalsRes, accountsRes, entriesRes] = await Promise.all([
        supabase.from('accounting_journals').select('*').eq('company_id', profileData.company_id),
        supabase.from('accounting_plan').select('account_number, account_name').eq('company_id', profileData.company_id).order('account_number'),
        supabase
          .from('accounting_entries')
          .select(`
            id,
            entry_number,
            entry_date,
            document_reference,
            description,
            status,
            total_debit,
            total_credit,
            created_at
          `)
          .eq('company_id', profileData.company_id)
          .order('entry_date', { ascending: false })
          .order('created_at', { ascending: false })
      ]);

      if (journalsRes.data) setJournals(journalsRes.data);
      if (accountsRes.data) setAccounts(accountsRes.data);
      if (entriesRes.data) {
        const formattedEntries = await Promise.all(
          entriesRes.data.map(async (entry: any) => {
            const { data: linesData } = await supabase
              .from('accounting_entry_lines')
              .select('id, line_number, account_number, label, debit, credit')
              .eq('entry_id', entry.id)
              .order('line_number');

            return {
              id: entry.id,
              date: entry.entry_date,
              journal_id: '',
              reference: entry.document_reference || entry.entry_number,
              description: entry.description,
              lines: (linesData || []).map((line: any) => ({
                id: line.id,
                account_code: line.account_number,
                account_name: line.label || '',
                debit: parseFloat(line.debit || 0),
                credit: parseFloat(line.credit || 0),
                description: line.label || ''
              })),
              created_at: entry.created_at
            };
          })
        );
        setEntries(formattedEntries);
      }
    } catch (error) {
          } finally {
      setLoading(false);
    }
  };

  const addLine = () => {
    setFormData({
      ...formData,
      lines: [...formData.lines, { account_code: '', account_name: '', debit: 0, credit: 0, description: '' }]
    });
  };

  const removeLine = (index: number) => {
    if (formData.lines.length <= 2) return;
    const newLines = formData.lines.filter((_, i) => i !== index);
    setFormData({ ...formData, lines: newLines });
  };

  const updateLine = (index: number, field: string, value: string | number) => {
    const newLines = [...formData.lines];
    if (field === 'account_code') {
      const account = accounts.find(a => a.account_number === value);
      newLines[index] = {
        ...newLines[index],
        account_code: value as string,
        account_name: account?.account_name || ''
      };
    } else {
      newLines[index] = { ...newLines[index], [field]: value };
    }
    setFormData({ ...formData, lines: newLines });
  };

  const calculateTotals = () => {
    const totalDebit = formData.lines.reduce((sum, line) => sum + (Number(line.debit) || 0), 0);
    const totalCredit = formData.lines.reduce((sum, line) => sum + (Number(line.credit) || 0), 0);
    return { totalDebit, totalCredit, balanced: totalDebit === totalCredit };
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const { totalDebit, totalCredit, balanced } = calculateTotals();

    if (!balanced) {
      alert('L\'écriture doit être équilibrée (Débit = Crédit)');
      return;
    }

    if (totalDebit === 0) {
      alert('Le montant ne peut pas être zéro');
      return;
    }

    alert('Fonctionnalité de sauvegarde en développement');
  };

  const { totalDebit, totalCredit, balanced } = calculateTotals();

  if (loading) {
    return <div className="flex items-center justify-center h-64">Chargement...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Écritures comptables</h2>
          <p className="text-gray-600 mt-1">Saisie des écritures au journal</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
        >
          <Plus size={20} />
          Nouvelle écriture
        </button>
      </div>

      {showForm && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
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
                  Journal
                </label>
                <select
                  value={formData.journal_id}
                  onChange={(e) => setFormData({ ...formData, journal_id: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                >
                  <option value="">Sélectionner un journal</option>
                  {journals.map((journal) => (
                    <option key={journal.id} value={journal.id}>
                      {journal.code} - {journal.name}
                    </option>
                  ))}
                </select>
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
                  placeholder="N° de pièce"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Libellé
              </label>
              <input
                type="text"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Description de l'opération"
                required
              />
            </div>

            <div className="border-t pt-4">
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-semibold text-gray-900">Lignes d'écriture</h3>
                <button
                  type="button"
                  onClick={addLine}
                  className="text-blue-600 hover:text-blue-700 text-sm flex items-center gap-1"
                >
                  <Plus size={16} />
                  Ajouter une ligne
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left py-2 px-2 text-sm font-medium text-gray-700">Compte</th>
                      <th className="text-left py-2 px-2 text-sm font-medium text-gray-700">Libellé</th>
                      <th className="text-right py-2 px-2 text-sm font-medium text-gray-700">Débit</th>
                      <th className="text-right py-2 px-2 text-sm font-medium text-gray-700">Crédit</th>
                      <th className="w-10"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {formData.lines.map((line, index) => (
                      <tr key={index} className="border-b">
                        <td className="py-2 px-2">
                          <select
                            value={line.account_code}
                            onChange={(e) => updateLine(index, 'account_code', e.target.value)}
                            className="w-full px-2 py-1 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            required
                          >
                            <option value="">Compte</option>
                            {accounts.map((account) => (
                              <option key={account.account_number} value={account.account_number}>
                                {account.account_number} - {account.account_name}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-2 px-2">
                          <input
                            type="text"
                            value={line.description}
                            onChange={(e) => updateLine(index, 'description', e.target.value)}
                            className="w-full px-2 py-1 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            placeholder="Libellé"
                          />
                        </td>
                        <td className="py-2 px-2">
                          <input
                            type="number"
                            value={line.debit || ''}
                            onChange={(e) => updateLine(index, 'debit', parseFloat(e.target.value) || 0)}
                            className="w-full px-2 py-1 border border-gray-300 rounded text-sm text-right focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            step="0.01"
                            min="0"
                          />
                        </td>
                        <td className="py-2 px-2">
                          <input
                            type="number"
                            value={line.credit || ''}
                            onChange={(e) => updateLine(index, 'credit', parseFloat(e.target.value) || 0)}
                            className="w-full px-2 py-1 border border-gray-300 rounded text-sm text-right focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            step="0.01"
                            min="0"
                          />
                        </td>
                        <td className="py-2 px-2">
                          {formData.lines.length > 2 && (
                            <button
                              type="button"
                              onClick={() => removeLine(index)}
                              className="text-red-600 hover:text-red-700"
                            >
                              <Trash2 size={16} />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="font-semibold bg-gray-50">
                      <td colSpan={2} className="py-2 px-2 text-right">Totaux:</td>
                      <td className="py-2 px-2 text-right text-sm">{formatAmount(totalDebit)} {currency}</td>
                      <td className="py-2 px-2 text-right text-sm">{formatAmount(totalCredit)} {currency}</td>
                      <td></td>
                    </tr>
                    <tr>
                      <td colSpan={5} className="py-2 px-2">
                        {balanced ? (
                          <div className="text-green-600 text-sm text-center">✓ Écriture équilibrée</div>
                        ) : (
                          <div className="text-red-600 text-sm text-center">
                            ⚠ Différence: {formatAmount(Math.abs(totalDebit - totalCredit))} {currency}
                          </div>
                        )}
                      </td>
                    </tr>
                  </tfoot>
                </table>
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
                disabled={!balanced}
                className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Save size={20} />
                Enregistrer
              </button>
            </div>
          </form>
        </div>
      )}

      {entries.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 p-8 text-center">
          <FileText className="mx-auto text-gray-400 mb-4" size={64} />
          <h3 className="text-xl font-bold text-gray-900 mb-2">Aucune écriture</h3>
          <p className="text-gray-600">Les écritures comptables s'afficheront ici</p>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-xl font-bold text-gray-900">Liste des écritures</h3>
              {companyName && (
                <div className="flex items-center gap-2 mt-2 text-gray-600">
                  <Building2 size={18} />
                  <span className="font-medium">{companyName}</span>
                </div>
              )}
            </div>
            <div className="text-sm text-gray-500">
              {entries.length} écriture{entries.length > 1 ? 's' : ''} au total
            </div>
          </div>

          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-gradient-to-r from-blue-50 to-blue-100 border-b border-blue-200">
                    <th className="text-left py-4 px-6 text-sm font-semibold text-gray-700">Référence</th>
                    <th className="text-left py-4 px-6 text-sm font-semibold text-gray-700">Date</th>
                    <th className="text-left py-4 px-6 text-sm font-semibold text-gray-700">Description</th>
                    <th className="text-right py-4 px-6 text-sm font-semibold text-gray-700">Débit</th>
                    <th className="text-right py-4 px-6 text-sm font-semibold text-gray-700">Crédit</th>
                    <th className="text-center py-4 px-6 text-sm font-semibold text-gray-700">Détails</th>
                  </tr>
                </thead>
                <tbody>
                  {entries.slice((currentPage - 1) * entriesPerPage, currentPage * entriesPerPage).map((entry, index) => (
                    <tr key={entry.id} className={`border-b border-gray-100 hover:bg-blue-50/50 transition-colors ${index % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'}`}>
                      <td className="py-4 px-6">
                        <span className="font-semibold text-gray-900">{entry.reference}</span>
                      </td>
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-2 text-gray-600">
                          <Calendar size={16} className="text-blue-500" />
                          <span className="text-sm">{new Date(entry.date).toLocaleDateString('fr-FR')}</span>
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <span className="text-sm text-gray-700">{entry.description}</span>
                      </td>
                      <td className="py-4 px-6 text-right">
                        <span className="font-medium text-green-600 text-sm">
                          {formatAmount(entry.lines.reduce((sum, line) => sum + line.debit, 0))} {currency}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-right">
                        <span className="font-medium text-orange-600 text-sm">
                          {formatAmount(entry.lines.reduce((sum, line) => sum + line.credit, 0))} {currency}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-center">
                        <button
                          onClick={() => {
                            const entryElement = document.getElementById(`entry-details-${entry.id}`);
                            if (entryElement) {
                              entryElement.classList.toggle('hidden');
                            }
                          }}
                          className="text-blue-600 hover:text-blue-700 text-sm font-medium hover:underline"
                        >
                          Voir lignes
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {entries.slice((currentPage - 1) * entriesPerPage, currentPage * entriesPerPage).map((entry) => (
              <div key={`details-${entry.id}`} id={`entry-details-${entry.id}`} className="hidden border-t border-gray-200 bg-gray-50">
                <div className="p-6">
                  <h4 className="font-semibold text-gray-900 mb-4">Lignes d'écriture - {entry.reference}</h4>
                  <div className="bg-white rounded-lg overflow-hidden border border-gray-200">
                    <table className="w-full">
                      <thead>
                        <tr className="bg-gray-100 border-b border-gray-200">
                          <th className="text-left py-3 px-4 text-xs font-semibold text-gray-700">Compte</th>
                          <th className="text-left py-3 px-4 text-xs font-semibold text-gray-700">Libellé</th>
                          <th className="text-right py-3 px-4 text-xs font-semibold text-gray-700">Débit</th>
                          <th className="text-right py-3 px-4 text-xs font-semibold text-gray-700">Crédit</th>
                        </tr>
                      </thead>
                      <tbody>
                        {entry.lines.map((line, idx) => (
                          <tr key={line.id} className={`${idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'} border-b border-gray-100`}>
                            <td className="py-3 px-4 text-sm font-medium text-gray-700">{line.account_code}</td>
                            <td className="py-3 px-4 text-sm text-gray-600">{line.description}</td>
                            <td className="py-3 px-4 text-sm text-right font-medium text-green-600">
                              {line.debit > 0 ? `${formatAmount(line.debit)} ${currency}` : '-'}
                            </td>
                            <td className="py-3 px-4 text-sm text-right font-medium text-orange-600">
                              {line.credit > 0 ? `${formatAmount(line.credit)} ${currency}` : '-'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot>
                        <tr className="bg-blue-50 border-t-2 border-blue-200">
                          <td colSpan={2} className="py-3 px-4 text-right text-sm font-bold text-gray-700">Totaux:</td>
                          <td className="py-3 px-4 text-right text-sm font-semibold text-green-600">
                            {formatAmount(entry.lines.reduce((sum, line) => sum + line.debit, 0))} {currency}
                          </td>
                          <td className="py-3 px-4 text-right text-sm font-semibold text-orange-600">
                            {formatAmount(entry.lines.reduce((sum, line) => sum + line.credit, 0))} {currency}
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </div>
              </div>
            ))}

            {Math.ceil(entries.length / entriesPerPage) > 1 && (
              <div className="bg-gray-50 px-6 py-4 border-t border-gray-200">
                <div className="flex items-center justify-between">
                  <div className="text-sm text-gray-600">
                    Affichage de {((currentPage - 1) * entriesPerPage) + 1} à {Math.min(currentPage * entriesPerPage, entries.length)} sur {entries.length} écritures
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                      disabled={currentPage === 1}
                      className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                    >
                      <ChevronLeft size={18} />
                      Précédent
                    </button>
                    <div className="flex items-center gap-1">
                      {[...Array(Math.ceil(entries.length / entriesPerPage))].map((_, idx) => (
                        <button
                          key={idx}
                          onClick={() => setCurrentPage(idx + 1)}
                          className={`px-4 py-2 rounded-lg transition-colors ${
                            currentPage === idx + 1
                              ? 'bg-blue-600 text-white font-semibold'
                              : 'border border-gray-300 hover:bg-white'
                          }`}
                        >
                          {idx + 1}
                        </button>
                      ))}
                    </div>
                    <button
                      onClick={() => setCurrentPage(prev => Math.min(Math.ceil(entries.length / entriesPerPage), prev + 1))}
                      disabled={currentPage === Math.ceil(entries.length / entriesPerPage)}
                      className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                    >
                      Suivant
                      <ChevronRight size={18} />
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
