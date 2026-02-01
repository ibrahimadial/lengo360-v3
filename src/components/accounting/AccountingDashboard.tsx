import { useState, useEffect } from 'react';
import { Book, FileText, BarChart3, Calendar } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { getAccountingSystem } from '../../utils/accountingSystem';

export default function AccountingDashboard() {
  const { user } = useAuth();
  const [country, setCountry] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadCompanyCountry();
  }, [user]);

  const loadCompanyCountry = async () => {
    if (!user) return;

    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .single();

      if (profile?.company_id) {
        const { data: company } = await supabase
          .from('companies')
          .select('country')
          .eq('id', profile.company_id)
          .single();

        if (company) {
          setCountry(company.country || '');
        }
      }
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  const accountingSystem = getAccountingSystem(country);

  if (loading) {
    return <div>Chargement...</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-black text-dark mb-2">Comptabilité {accountingSystem.shortName}</h1>
        <p className="text-gray-600">
          {accountingSystem.description}
        </p>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-gradient-to-br from-blue-500 to-blue-600 text-white rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <Book size={32} />
          </div>
          <h3 className="text-2xl font-bold mb-1">Plan Comptable</h3>
          <p className="text-blue-100 text-sm">
            Gestion des comptes {accountingSystem.shortName}
          </p>
        </div>

        <div className="bg-gradient-to-br from-green-500 to-green-600 text-white rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <FileText size={32} />
          </div>
          <h3 className="text-2xl font-bold mb-1">Écritures</h3>
          <p className="text-green-100 text-sm">
            Saisie des écritures comptables
          </p>
        </div>

        <div className="bg-gradient-to-br from-purple-500 to-purple-600 text-white rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <BarChart3 size={32} />
          </div>
          <h3 className="text-2xl font-bold mb-1">États Financiers</h3>
          <p className="text-purple-100 text-sm">
            Bilan, compte de résultat
          </p>
        </div>

        <div className="bg-gradient-to-br from-orange-500 to-orange-600 text-white rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <Calendar size={32} />
          </div>
          <h3 className="text-2xl font-bold mb-1">Exercices</h3>
          <p className="text-orange-100 text-sm">
            Gestion des exercices comptables
          </p>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-8">
        <h2 className="text-xl font-bold text-gray-900 mb-4">
          Référentiel {accountingSystem.shortName}
        </h2>
        {country === 'Maroc' ? (
          <div className="grid md:grid-cols-3 gap-6">
            <div>
              <h3 className="font-semibold text-gray-900 mb-2">Classes 1-3</h3>
              <ul className="space-y-1 text-sm text-gray-600">
                <li>• Classe 1: Financement permanent</li>
                <li>• Classe 2: Actif immobilisé</li>
                <li>• Classe 3: Actif circulant</li>
              </ul>
            </div>
            <div>
              <h3 className="font-semibold text-gray-900 mb-2">Classes 4-6</h3>
              <ul className="space-y-1 text-sm text-gray-600">
                <li>• Classe 4: Passif circulant</li>
                <li>• Classe 5: Trésorerie</li>
                <li>• Classe 6: Charges</li>
              </ul>
            </div>
            <div>
              <h3 className="font-semibold text-gray-900 mb-2">Classes 7-8</h3>
              <ul className="space-y-1 text-sm text-gray-600">
                <li>• Classe 7: Produits</li>
                <li>• Classe 8: Résultats</li>
              </ul>
            </div>
          </div>
        ) : (
          <div className="grid md:grid-cols-3 gap-6">
            <div>
              <h3 className="font-semibold text-gray-900 mb-2">Classes 1-3</h3>
              <ul className="space-y-1 text-sm text-gray-600">
                <li>• Classe 1: Ressources durables</li>
                <li>• Classe 2: Actif immobilisé</li>
                <li>• Classe 3: Stocks</li>
              </ul>
            </div>
            <div>
              <h3 className="font-semibold text-gray-900 mb-2">Classes 4-6</h3>
              <ul className="space-y-1 text-sm text-gray-600">
                <li>• Classe 4: Comptes de tiers</li>
                <li>• Classe 5: Trésorerie</li>
                <li>• Classe 6: Charges</li>
              </ul>
            </div>
            <div>
              <h3 className="font-semibold text-gray-900 mb-2">Classes 7-9</h3>
              <ul className="space-y-1 text-sm text-gray-600">
                <li>• Classe 7: Produits</li>
                <li>• Classe 8: Comptes spéciaux</li>
                <li>• Classe 9: Analytique</li>
              </ul>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
