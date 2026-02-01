import { useState, useEffect } from 'react';
import { Book, Search, Plus, Edit2, AlertCircle } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { getAccountingSystem } from '../../utils/accountingSystem';

interface Account {
  id: string;
  account_number: string;
  account_name: string;
  account_class: number;
  account_type: string;
  is_system: boolean;
  is_active: boolean;
  description: string | null;
}

const CLASS_NAMES_SYSCOHADA: Record<number, string> = {
  1: 'Comptes de ressources durables',
  2: 'Comptes d\'actif immobilisé',
  3: 'Comptes de stocks',
  4: 'Comptes de tiers',
  5: 'Comptes de trésorerie',
  6: 'Comptes de charges',
  7: 'Comptes de produits',
  8: 'Comptes spéciaux',
  9: 'Comptes analytiques'
};

const CLASS_NAMES_MOROCCO: Record<number, string> = {
  1: 'Comptes de financement permanent',
  2: 'Comptes d\'actif immobilisé',
  3: 'Comptes d\'actif circulant',
  4: 'Comptes de passif circulant',
  5: 'Comptes de trésorerie',
  6: 'Comptes de charges',
  7: 'Comptes de produits',
  8: 'Comptes de résultats'
};

const CLASS_COLORS: Record<number, string> = {
  1: 'bg-blue-100 text-blue-800',
  2: 'bg-green-100 text-green-800',
  3: 'bg-yellow-100 text-yellow-800',
  4: 'bg-purple-100 text-purple-800',
  5: 'bg-pink-100 text-pink-800',
  6: 'bg-red-100 text-red-800',
  7: 'bg-emerald-100 text-emerald-800',
  8: 'bg-gray-100 text-gray-800',
  9: 'bg-cyan-100 text-cyan-800'
};

export default function ChartOfAccountsList() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedClass, setSelectedClass] = useState<number | 'all'>('all');
  const [companyId, setCompanyId] = useState<string | null>(null);
  const [country, setCountry] = useState<string | null>(null);
  const { user } = useAuth();

  useEffect(() => {
    if (user) {
      fetchCompanyId();
    }
  }, [user]);

  useEffect(() => {
    if (companyId && country !== null) {
      fetchAccounts();
    }
  }, [companyId, country]);

  const fetchCompanyId = async () => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user?.id)
        .maybeSingle();

      if (error) throw error;
      const cId = data?.company_id || null;
      setCompanyId(cId);

      if (cId) {
        const { data: company } = await supabase
          .from('companies')
          .select('country')
          .eq('id', cId)
          .single();

        if (company) {
          setCountry(company.country || '');
        }
      }
    } catch (error) {
      setCountry('');
    }
  };

  const fetchAccounts = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('accounting_plan')
        .select('*')
        .eq('company_id', companyId)
        .order('account_number');

      if (error) throw error;
      setAccounts(data || []);
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  if (country === null) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Chargement...</p>
        </div>
      </div>
    );
  }

  const accountingSystem = getAccountingSystem(country);
  const CLASS_NAMES = country === 'Maroc' ? CLASS_NAMES_MOROCCO : CLASS_NAMES_SYSCOHADA;

  const filteredAccounts = accounts.filter(account => {
    const matchesSearch =
      account.account_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
      account.account_name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesClass = selectedClass === 'all' || account.account_class === selectedClass;
    return matchesSearch && matchesClass;
  });

  const groupedAccounts = filteredAccounts.reduce((acc, account) => {
    if (!acc[account.account_class]) {
      acc[account.account_class] = [];
    }
    acc[account.account_class].push(account);
    return acc;
  }, {} as Record<number, Account[]>);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Chargement du plan comptable...</p>
        </div>
      </div>
    );
  }

  if (accounts.length === 0) {
    return (
      <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-6">
        <div className="flex items-center gap-3">
          <AlertCircle className="text-yellow-600" size={24} />
          <div>
            <h3 className="font-semibold text-yellow-900">Plan comptable non initialisé</h3>
            <p className="text-yellow-700 text-sm mt-1">
              Le plan comptable {accountingSystem.shortName} n'a pas encore été initialisé pour votre entreprise.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
          <input
            type="text"
            placeholder="Rechercher par numéro ou nom de compte..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
        <select
          value={selectedClass}
          onChange={(e) => setSelectedClass(e.target.value === 'all' ? 'all' : Number(e.target.value))}
          className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        >
          <option value="all">Toutes les classes</option>
          {Object.entries(CLASS_NAMES).map(([classNum, className]) => (
            <option key={classNum} value={classNum}>
              Classe {classNum} - {className}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-6">
        {Object.entries(groupedAccounts).map(([classNum, classAccounts]) => (
          <div key={classNum} className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <div className={`px-6 py-4 ${CLASS_COLORS[Number(classNum)]} font-semibold flex items-center gap-2`}>
              <Book size={20} />
              <span>Classe {classNum} - {CLASS_NAMES[Number(classNum)]}</span>
              <span className="ml-auto text-sm">({classAccounts.length} comptes)</span>
            </div>
            <div className="divide-y divide-gray-200">
              {classAccounts.map((account) => (
                <div
                  key={account.id}
                  className="px-6 py-4 hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3">
                        <span className="font-mono font-semibold text-gray-900">
                          {account.account_number}
                        </span>
                        <span className="text-gray-700">{account.account_name}</span>
                        {!account.is_active && (
                          <span className="px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded">
                            Inactif
                          </span>
                        )}
                        {account.is_system && (
                          <span className="px-2 py-1 bg-blue-100 text-blue-600 text-xs rounded">
                            Système
                          </span>
                        )}
                      </div>
                      {account.description && (
                        <p className="text-sm text-gray-500 mt-1">{account.description}</p>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {filteredAccounts.length === 0 && (
        <div className="text-center py-12">
          <Book className="mx-auto text-gray-400 mb-4" size={48} />
          <p className="text-gray-500">Aucun compte trouvé</p>
        </div>
      )}
    </div>
  );
}
