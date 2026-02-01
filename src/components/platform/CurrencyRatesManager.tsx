import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { DollarSign, RefreshCw, Save, AlertCircle, TrendingUp, TrendingDown, Minus } from 'lucide-react';

interface CurrencyRate {
  id: string;
  from_currency: string;
  to_currency: string;
  rate: number;
  buy_rate: number | null;
  sell_rate: number | null;
  spread_percentage: number;
  updated_at: string;
}

const CURRENCIES = [
  { code: 'GNF', name: 'Franc Guinéen' },
  { code: 'MAD', name: 'Dirham Marocain' },
  { code: 'XOF', name: 'Franc CFA' },
  { code: 'EUR', name: 'Euro' },
  { code: 'USD', name: 'Dollar Américain' },
  { code: 'GHS', name: 'Cedi Ghanéen' },
  { code: 'NGN', name: 'Naira Nigérian' },
];

export default function CurrencyRatesManager() {
  const [rates, setRates] = useState<CurrencyRate[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [editingRate, setEditingRate] = useState<Partial<CurrencyRate> | null>(null);

  useEffect(() => {
    fetchRates();
  }, []);

  const fetchRates = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('currency_exchange_rates')
        .select('*')
        .order('from_currency', { ascending: true })
        .order('to_currency', { ascending: true });

      if (error) throw error;
      setRates(data || []);
    } catch (err: any) {
      setError('Erreur lors du chargement des taux');
    } finally {
      setLoading(false);
    }
  };

  const calculateBuySellRates = (midRate: number, spread: number) => {
    const buyRate = midRate * (1 + spread / 100);
    const sellRate = midRate * (1 - spread / 100);
    return {
      buy_rate: Math.round(buyRate * 1000000) / 1000000,
      sell_rate: Math.round(sellRate * 1000000) / 1000000,
    };
  };

  const handleSaveRate = async () => {
    if (!editingRate?.from_currency || !editingRate?.to_currency || !editingRate?.rate) {
      setError('Veuillez remplir tous les champs obligatoires');
      return;
    }

    try {
      setSaving(true);
      setError('');

      const spread = editingRate.spread_percentage || 2.0;
      const { buy_rate, sell_rate } = calculateBuySellRates(editingRate.rate, spread);

      const rateData = {
        from_currency: editingRate.from_currency,
        to_currency: editingRate.to_currency,
        rate: editingRate.rate,
        buy_rate,
        sell_rate,
        spread_percentage: spread,
        updated_at: new Date().toISOString(),
      };

      const { error } = await supabase
        .from('currency_exchange_rates')
        .upsert(rateData, {
          onConflict: 'from_currency,to_currency',
        });

      if (error) throw error;

      setSuccess('Taux enregistré avec succès');
      setEditingRate(null);
      await fetchRates();

      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      setError(err.message || 'Erreur lors de l\'enregistrement');
    } finally {
      setSaving(false);
    }
  };

  const handleEditRate = (rate: CurrencyRate) => {
    setEditingRate({
      id: rate.id,
      from_currency: rate.from_currency,
      to_currency: rate.to_currency,
      rate: rate.rate,
      spread_percentage: rate.spread_percentage,
    });
  };

  const handleAddNew = () => {
    setEditingRate({
      from_currency: 'GNF',
      to_currency: '',
      rate: 1,
      spread_percentage: 2.0,
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <RefreshCw className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <DollarSign className="w-8 h-8 text-blue-600" />
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Taux de Change</h2>
            <p className="text-sm text-gray-600">
              Gérez les taux d'achat et de vente pour les conversions de devises
            </p>
          </div>
        </div>
        <div className="flex items-center space-x-3">
          <button
            onClick={fetchRates}
            className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors flex items-center space-x-2"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Actualiser</span>
          </button>
          <button
            onClick={handleAddNew}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Ajouter un taux
          </button>
        </div>
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <div className="flex items-start space-x-3">
          <AlertCircle className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
          <div>
            <h4 className="font-semibold text-blue-900 mb-1">À propos des taux de change</h4>
            <p className="text-sm text-blue-800">
              Les taux d'achat et de vente sont automatiquement calculés à partir du taux moyen
              du marché en appliquant le spread bancaire (écart) défini.
            </p>
            <ul className="text-sm text-blue-800 mt-2 space-y-1 list-disc list-inside">
              <li><strong>Taux d'achat</strong> : Utilisé quand l'entreprise achète une devise (dépenses, paiement fournisseurs)</li>
              <li><strong>Taux de vente</strong> : Utilisé quand l'entreprise vend une devise (recettes, encaissement clients)</li>
              <li><strong>Spread</strong> : Généralement 1-3% selon les banques et bureaux de change</li>
            </ul>
          </div>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg flex items-center">
          <AlertCircle className="w-5 h-5 mr-2" />
          {error}
        </div>
      )}

      {success && (
        <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg">
          {success}
        </div>
      )}

      {editingRate && (
        <div className="bg-white border border-gray-200 rounded-lg p-6 space-y-4">
          <h3 className="text-lg font-semibold text-gray-900">
            {editingRate.id ? 'Modifier le taux' : 'Nouveau taux'}
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Devise source
              </label>
              <select
                value={editingRate.from_currency || ''}
                onChange={(e) => setEditingRate({ ...editingRate, from_currency: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">Sélectionner...</option>
                {CURRENCIES.map((curr) => (
                  <option key={curr.code} value={curr.code}>
                    {curr.code} - {curr.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Devise cible
              </label>
              <select
                value={editingRate.to_currency || ''}
                onChange={(e) => setEditingRate({ ...editingRate, to_currency: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">Sélectionner...</option>
                {CURRENCIES.map((curr) => (
                  <option key={curr.code} value={curr.code}>
                    {curr.code} - {curr.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Taux moyen (mid-market)
              </label>
              <input
                type="number"
                step="0.000001"
                value={editingRate.rate || ''}
                onChange={(e) => setEditingRate({ ...editingRate, rate: parseFloat(e.target.value) })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="1.234567"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Spread bancaire (%)
              </label>
              <input
                type="number"
                step="0.01"
                value={editingRate.spread_percentage || 2.0}
                onChange={(e) => setEditingRate({ ...editingRate, spread_percentage: parseFloat(e.target.value) })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="2.00"
              />
            </div>
          </div>

          {editingRate.rate && editingRate.spread_percentage !== undefined && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <p className="text-sm font-medium text-gray-700 mb-2">Aperçu des taux calculés :</p>
              <div className="grid grid-cols-3 gap-4">
                <div className="flex items-center space-x-2">
                  <TrendingUp className="w-4 h-4 text-red-600" />
                  <div>
                    <p className="text-xs text-gray-600">Taux d'achat</p>
                    <p className="font-mono font-semibold text-red-600">
                      {calculateBuySellRates(editingRate.rate, editingRate.spread_percentage).buy_rate.toFixed(6)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <Minus className="w-4 h-4 text-gray-600" />
                  <div>
                    <p className="text-xs text-gray-600">Taux moyen</p>
                    <p className="font-mono font-semibold text-gray-900">
                      {editingRate.rate.toFixed(6)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <TrendingDown className="w-4 h-4 text-green-600" />
                  <div>
                    <p className="text-xs text-gray-600">Taux de vente</p>
                    <p className="font-mono font-semibold text-green-600">
                      {calculateBuySellRates(editingRate.rate, editingRate.spread_percentage).sell_rate.toFixed(6)}
                    </p>
                  </div>
                </div>
              </div>
              <p className="text-xs text-gray-600 mt-2">
                <strong>Note :</strong> Taux d'achat = prix pour acheter la devise étrangère (dépenses).
                Taux de vente = prix pour vendre la devise étrangère (recettes).
              </p>
            </div>
          )}

          <div className="flex justify-end space-x-3">
            <button
              onClick={() => setEditingRate(null)}
              className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Annuler
            </button>
            <button
              onClick={handleSaveRate}
              disabled={saving}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 flex items-center space-x-2"
            >
              {saving ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Enregistrement...</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>Enregistrer</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}

      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Paire
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                  Taux achat
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                  Taux moyen
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                  Taux vente
                </th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase">
                  Spread
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Mis à jour
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {rates.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-8 text-center text-gray-500">
                    Aucun taux configuré
                  </td>
                </tr>
              ) : (
                rates.map((rate) => {
                  const fromCurrency = CURRENCIES.find(c => c.code === rate.from_currency);
                  const toCurrency = CURRENCIES.find(c => c.code === rate.to_currency);

                  return (
                    <tr key={rate.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4">
                        <div className="font-semibold text-gray-900">
                          {rate.from_currency} → {rate.to_currency}
                        </div>
                        <div className="text-xs text-gray-500">
                          {fromCurrency?.name} vers {toCurrency?.name}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <span className="font-mono text-red-600">
                          {rate.buy_rate?.toFixed(6) || '-'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <span className="font-mono font-semibold text-gray-900">
                          {rate.rate.toFixed(6)}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <span className="font-mono text-green-600">
                          {rate.sell_rate?.toFixed(6) || '-'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                          {rate.spread_percentage}%
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">
                        {new Date(rate.updated_at).toLocaleString('fr-FR')}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button
                          onClick={() => handleEditRate(rate)}
                          className="text-blue-600 hover:text-blue-800 font-medium text-sm"
                        >
                          Modifier
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
