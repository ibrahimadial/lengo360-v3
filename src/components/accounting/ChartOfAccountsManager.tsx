import { useState, useEffect } from 'react';
import { Book, Plus, RefreshCw } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import ChartOfAccountsList from './ChartOfAccountsList';
import { getAccountingSystem } from '../../utils/accountingSystem';

export default function ChartOfAccountsManager() {
  const [loading, setLoading] = useState(false);
  const [companyId, setCompanyId] = useState<string | null>(null);
  const [initialized, setInitialized] = useState(false);
  const [country, setCountry] = useState<string | null>(null);
  const { user } = useAuth();

  useEffect(() => {
    if (user) {
      fetchCompanyAndCheck();
    }
  }, [user]);

  const fetchCompanyAndCheck = async () => {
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

        const { data: accounts } = await supabase
          .from('accounting_plan')
          .select('id')
          .eq('company_id', cId)
          .limit(1);

        setInitialized((accounts?.length || 0) > 0);
      }
    } catch (error) {
      setCountry('');
    }
  };

  const initializeChartOfAccounts = async () => {
    if (!companyId) return;

    try {
      setLoading(true);

      const { error: accountsError } = await supabase.rpc('insert_accounting_plan_by_country', {
        p_company_id: companyId
      });

      if (accountsError) throw accountsError;

      const { error: journalsError } = await supabase.rpc('insert_default_journals', {
        p_company_id: companyId
      });

      if (journalsError) throw journalsError;

      const currentYear = new Date().getFullYear();
      const { error: fiscalYearError } = await supabase
        .from('fiscal_years')
        .insert({
          company_id: companyId,
          fiscal_year: currentYear.toString(),
          start_date: `${currentYear}-01-01`,
          end_date: `${currentYear}-12-31`,
          status: 'open'
        });

      if (fiscalYearError && fiscalYearError.code !== '23505') {
        throw fiscalYearError;
      }

      setInitialized(true);
      window.location.reload();
    } catch (error) {
      alert('Erreur lors de l\'initialisation du plan comptable');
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

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-black text-dark mb-2">Plan Comptable {accountingSystem.shortName}</h1>
          <p className="text-gray-600">
            {accountingSystem.description}
          </p>
        </div>
        {!initialized && (
          <button
            onClick={initializeChartOfAccounts}
            disabled={loading}
            className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
          >
            {loading ? (
              <>
                <RefreshCw size={20} className="animate-spin" />
                Initialisation...
              </>
            ) : (
              <>
                <Plus size={20} />
                Initialiser le plan comptable
              </>
            )}
          </button>
        )}
      </div>

      {initialized ? (
        <ChartOfAccountsList />
      ) : (
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-8">
          <div className="text-center max-w-2xl mx-auto">
            <Book className="mx-auto text-blue-600 mb-4" size={64} />
            <h3 className="text-xl font-bold text-blue-900 mb-2">
              Plan comptable non initialisé
            </h3>
            <p className="text-blue-700 mb-6">
              Le plan comptable {accountingSystem.shortName} standard contient plus de 200 comptes organisés en {accountingSystem.classes}.
              Cliquez sur le bouton ci-dessus pour initialiser automatiquement votre plan comptable.
            </p>
            <div className="bg-white rounded-lg p-6 text-left">
              <h4 className="font-semibold text-gray-900 mb-3">Ce qui sera créé :</h4>
              <ul className="space-y-2 text-sm text-gray-700">
                <li className="flex items-start gap-2">
                  <span className="text-blue-600 mt-1">•</span>
                  <span>Plan comptable {accountingSystem.name} complet ({accountingSystem.classes})</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-blue-600 mt-1">•</span>
                  <span>Journaux comptables (Achats, Ventes, Banque, Caisse, OD)</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-blue-600 mt-1">•</span>
                  <span>Exercice comptable en cours ({new Date().getFullYear()})</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
