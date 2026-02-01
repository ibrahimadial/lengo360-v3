import { useState, useEffect } from 'react';
import { Globe, Check, X, RefreshCw, MessageSquare, Plus, Trash2, Star } from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface ActiveCountry {
  id: string;
  name: string;
  code: string;
  currency: string;
  phone_prefix: string;
  is_active: boolean;
  sms_verification_enabled: boolean;
  is_default?: boolean;
  regions?: string[];
  created_at: string;
  updated_at: string;
}

const getCountryFlag = (countryCode: string): string => {
  const codePoints = countryCode
    .toUpperCase()
    .split('')
    .map(char => 127397 + char.charCodeAt(0));
  return String.fromCodePoint(...codePoints);
};

const getCurrencySymbol = (currency: string): string => {
  const symbols: Record<string, string> = {
    'GNF': 'FG',
    'XOF': 'CFA',
    'MAD': 'DH',
    'USD': '$',
    'EUR': '€',
  };
  return symbols[currency] || currency;
};

export default function CountriesManager() {
  const [countries, setCountries] = useState<ActiveCountry[]>([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newCountry, setNewCountry] = useState({
    name: '',
    code: '',
    currency: '',
    phone_prefix: '',
    regions: ''
  });

  useEffect(() => {
    loadCountries();
  }, []);

  useEffect(() => {
    if (message) {
      const timer = setTimeout(() => setMessage(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [message]);

  const loadCountries = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('active_countries')
        .select('*')
        .order('name');

      if (error) {
        setMessage({ type: 'error', text: `Erreur lors du chargement des pays: ${error.message}` });
        setCountries([]);
      } else if (data) {
        setCountries(data);
      } else {
        setCountries([]);
      }
    } catch (err) {
      setMessage({ type: 'error', text: 'Erreur lors du chargement des pays' });
      setCountries([]);
    }
    setLoading(false);
  };

  const toggleCountryStatus = async (country: ActiveCountry) => {
    setUpdating(country.id);

    const { error } = await supabase
      .from('active_countries')
      .update({
        is_active: !country.is_active,
        updated_at: new Date().toISOString()
      })
      .eq('id', country.id);

    if (error) {
      setMessage({ type: 'error', text: `Erreur: ${error.message}` });
    } else {
      setMessage({ type: 'success', text: `Statut du pays modifié avec succès` });
      await loadCountries();
    }

    setUpdating(null);
  };

  const toggleSMSVerification = async (country: ActiveCountry) => {
    setUpdating(country.id);

    const { error } = await supabase
      .from('active_countries')
      .update({
        sms_verification_enabled: !country.sms_verification_enabled,
        updated_at: new Date().toISOString()
      })
      .eq('id', country.id);

    if (error) {
      setMessage({ type: 'error', text: `Erreur: ${error.message}` });
    } else {
      setMessage({
        type: 'success',
        text: `Vérification SMS ${!country.sms_verification_enabled ? 'activée' : 'désactivée'} pour ${country.name}`
      });
      await loadCountries();
    }

    setUpdating(null);
  };

  const setDefaultCountry = async (country: ActiveCountry) => {
    setUpdating(country.id);

    // D'abord, retirer le statut par défaut de tous les pays
    await supabase
      .from('active_countries')
      .update({ is_default: false })
      .neq('id', '00000000-0000-0000-0000-000000000000');

    // Ensuite, définir le pays sélectionné comme par défaut
    const { error } = await supabase
      .from('active_countries')
      .update({
        is_default: true,
        is_active: true,
        updated_at: new Date().toISOString()
      })
      .eq('id', country.id);

    if (error) {
      setMessage({ type: 'error', text: `Erreur: ${error.message}` });
    } else {
      setMessage({ type: 'success', text: `${country.name} défini comme pays par défaut` });
      await loadCountries();
    }

    setUpdating(null);
  };

  const deleteCountry = async (country: ActiveCountry) => {
    if (country.is_default) {
      setMessage({ type: 'error', text: 'Impossible de supprimer le pays par défaut' });
      return;
    }

    if (!confirm(`Êtes-vous sûr de vouloir supprimer ${country.name} ?`)) {
      return;
    }

    setUpdating(country.id);

    const { error } = await supabase
      .from('active_countries')
      .delete()
      .eq('id', country.id);

    if (error) {
      setMessage({ type: 'error', text: `Erreur: ${error.message}` });
    } else {
      setMessage({ type: 'success', text: `${country.name} supprimé avec succès` });
      await loadCountries();
    }

    setUpdating(null);
  };

  const addCountry = async () => {
    if (!newCountry.name || !newCountry.code || !newCountry.currency || !newCountry.phone_prefix) {
      setMessage({ type: 'error', text: 'Tous les champs sont requis' });
      return;
    }

    setLoading(true);

    // Parser les régions (une par ligne)
    const regionsArray = newCountry.regions
      .split('\n')
      .map(r => r.trim())
      .filter(r => r.length > 0);

    const { error } = await supabase
      .from('active_countries')
      .insert({
        name: newCountry.name,
        code: newCountry.code.toUpperCase(),
        currency: newCountry.currency.toUpperCase(),
        phone_prefix: newCountry.phone_prefix,
        regions: regionsArray.length > 0 ? regionsArray : null,
        is_active: false,
        is_default: false,
        sms_verification_enabled: false
      });

    if (error) {
      setMessage({ type: 'error', text: `Erreur: ${error.message}` });
    } else {
      setMessage({ type: 'success', text: `${newCountry.name} ajouté avec succès` });
      setShowAddModal(false);
      setNewCountry({ name: '', code: '', currency: '', phone_prefix: '', regions: '' });
      await loadCountries();
    }

    setLoading(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <RefreshCw className="animate-spin text-primary" size={32} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-3">
            <Globe className="text-primary" size={28} />
            Gestion des Pays
          </h2>
          <p className="text-gray-600 mt-1">
            Gérez les pays disponibles pour l'inscription
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowAddModal(true)}
            className="px-4 py-2 bg-primary text-white rounded-xl hover:bg-primary/90 transition flex items-center gap-2"
          >
            <Plus size={18} />
            Ajouter un pays
          </button>
          <button
            onClick={loadCountries}
            className="px-4 py-2 bg-gray-100 text-gray-700 rounded-xl hover:bg-gray-200 transition flex items-center gap-2"
          >
            <RefreshCw size={18} />
            Actualiser
          </button>
        </div>
      </div>

      {message && (
        <div className={`p-4 rounded-xl ${
          message.type === 'success'
            ? 'bg-green-50 border-2 border-green-200 text-green-800'
            : 'bg-red-50 border-2 border-red-200 text-red-800'
        }`}>
          <p className="font-semibold">{message.text}</p>
        </div>
      )}

      <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-gradient-to-r from-primary to-secondary text-white">
                <th className="px-6 py-4 text-left text-sm font-bold">Drapeau</th>
                <th className="px-6 py-4 text-left text-sm font-bold">Pays</th>
                <th className="px-6 py-4 text-left text-sm font-bold">Code</th>
                <th className="px-6 py-4 text-left text-sm font-bold">Devise</th>
                <th className="px-6 py-4 text-center text-sm font-bold">Statut</th>
                <th className="px-6 py-4 text-center text-sm font-bold">Par défaut</th>
                <th className="px-6 py-4 text-center text-sm font-bold">Vérif. SMS</th>
                <th className="px-6 py-4 text-center text-sm font-bold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {countries.map((country) => (
                <tr key={country.id} className="hover:bg-gray-50 transition">
                  <td className="px-6 py-4">
                    <span className="text-3xl">{getCountryFlag(country.code)}</span>
                  </td>
                  <td className="px-6 py-4">
                    <span className="font-semibold text-gray-900">{country.name}</span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="space-y-1">
                      <div className="font-mono font-bold text-gray-700">{country.code}</div>
                      <div className="text-xs text-gray-500">{country.phone_prefix}</div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="inline-flex items-center gap-2 px-3 py-1 bg-amber-50 text-amber-800 rounded-lg font-semibold text-sm">
                      {getCurrencySymbol(country.currency)}
                      <span className="text-xs text-amber-600">({country.currency})</span>
                    </span>
                  </td>
                  <td className="px-6 py-4 text-center">
                    {country.is_active ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-green-100 text-green-700 rounded-lg font-semibold text-sm">
                        <Check size={16} />
                        Actif
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-gray-100 text-gray-600 rounded-lg font-semibold text-sm">
                        <X size={16} />
                        Inactif
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-center">
                    {country.is_default ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-yellow-100 text-yellow-700 rounded-lg font-semibold text-sm">
                        <Star size={16} className="fill-yellow-600" />
                        Par défaut
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-gray-100 text-gray-600 rounded-lg font-semibold text-sm">
                        -
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-center">
                    {country.sms_verification_enabled ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-100 text-blue-700 rounded-lg font-semibold text-sm">
                        <MessageSquare size={16} />
                        Activée
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-gray-100 text-gray-600 rounded-lg font-semibold text-sm">
                        <MessageSquare size={16} />
                        Désactivée
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center justify-center gap-2 flex-wrap">
                      <button
                        onClick={() => toggleCountryStatus(country)}
                        disabled={updating === country.id}
                        className={`px-3 py-2 rounded-lg font-semibold text-xs transition disabled:opacity-50 ${
                          country.is_active
                            ? 'bg-red-100 text-red-700 hover:bg-red-200'
                            : 'bg-green-100 text-green-700 hover:bg-green-200'
                        }`}
                      >
                        {updating === country.id ? (
                          <RefreshCw size={14} className="animate-spin mx-auto" />
                        ) : country.is_active ? (
                          'Désactiver'
                        ) : (
                          'Activer'
                        )}
                      </button>
                      <button
                        onClick={() => toggleSMSVerification(country)}
                        disabled={updating === country.id}
                        className={`p-2 rounded-lg font-semibold text-xs transition disabled:opacity-50 ${
                          country.sms_verification_enabled
                            ? 'bg-orange-100 text-orange-700 hover:bg-orange-200'
                            : 'bg-blue-100 text-blue-700 hover:bg-blue-200'
                        }`}
                        title={country.sms_verification_enabled ? 'Désactiver la vérification SMS' : 'Activer la vérification SMS'}
                      >
                        {updating === country.id ? (
                          <RefreshCw size={14} className="animate-spin mx-auto" />
                        ) : (
                          <MessageSquare size={14} />
                        )}
                      </button>
                      {!country.is_default && (
                        <button
                          onClick={() => setDefaultCountry(country)}
                          disabled={updating === country.id}
                          className="p-2 bg-yellow-100 text-yellow-700 rounded-lg hover:bg-yellow-200 transition disabled:opacity-50"
                          title="Définir comme pays par défaut"
                        >
                          <Star size={14} />
                        </button>
                      )}
                      {!country.is_default && (
                        <button
                          onClick={() => deleteCountry(country)}
                          disabled={updating === country.id}
                          className="p-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition disabled:opacity-50"
                          title="Supprimer le pays"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-blue-50 border-2 border-blue-200 rounded-xl p-4">
        <h3 className="font-bold text-blue-900 mb-2 flex items-center gap-2">
          <MessageSquare size={18} />
          Vérification SMS
        </h3>
        <p className="text-sm text-blue-800">
          La vérification SMS permet de valider le numéro de téléphone des utilisateurs lors de l'inscription.
          Activez cette option uniquement pour les pays où vous disposez d'un service SMS fonctionnel.
        </p>
      </div>

      <div className="bg-amber-50 border-2 border-amber-200 rounded-xl p-4">
        <h3 className="font-bold text-amber-900 mb-2 flex items-center gap-2">
          <Globe size={18} />
          Information importante
        </h3>
        <p className="text-sm text-blue-800">
          Seuls les pays actifs seront disponibles lors de l'inscription des nouvelles entreprises.
          Le pays par défaut est présélectionné lors de l'inscription et ne peut pas être supprimé.
        </p>
      </div>

      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-gradient-to-r from-primary to-secondary text-white p-6 rounded-t-2xl">
              <h3 className="text-2xl font-bold flex items-center gap-3">
                <Plus size={24} />
                Ajouter un nouveau pays
              </h3>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">
                  Nom du pays *
                </label>
                <input
                  type="text"
                  value={newCountry.name}
                  onChange={(e) => setNewCountry({ ...newCountry, name: e.target.value })}
                  placeholder="Ex: Guinée"
                  className="w-full px-4 py-3 rounded-xl border-2 border-gray-300 focus:border-primary focus:ring-4 focus:ring-primary/10 outline-none transition"
                />
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">
                    Code pays (ISO) *
                  </label>
                  <input
                    type="text"
                    value={newCountry.code}
                    onChange={(e) => setNewCountry({ ...newCountry, code: e.target.value.toUpperCase() })}
                    placeholder="Ex: GN"
                    maxLength={2}
                    className="w-full px-4 py-3 rounded-xl border-2 border-gray-300 focus:border-primary focus:ring-4 focus:ring-primary/10 outline-none transition uppercase"
                  />
                  <p className="text-xs text-gray-500 mt-1">2 lettres (ISO 3166-1 alpha-2)</p>
                </div>

                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">
                    Devise *
                  </label>
                  <input
                    type="text"
                    value={newCountry.currency}
                    onChange={(e) => setNewCountry({ ...newCountry, currency: e.target.value.toUpperCase() })}
                    placeholder="Ex: GNF"
                    maxLength={3}
                    className="w-full px-4 py-3 rounded-xl border-2 border-gray-300 focus:border-primary focus:ring-4 focus:ring-primary/10 outline-none transition uppercase"
                  />
                  <p className="text-xs text-gray-500 mt-1">Code ISO 4217 (3 lettres)</p>
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">
                  Préfixe téléphonique *
                </label>
                <input
                  type="text"
                  value={newCountry.phone_prefix}
                  onChange={(e) => setNewCountry({ ...newCountry, phone_prefix: e.target.value })}
                  placeholder="Ex: +224"
                  className="w-full px-4 py-3 rounded-xl border-2 border-gray-300 focus:border-primary focus:ring-4 focus:ring-primary/10 outline-none transition"
                />
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">
                  Régions (optionnel)
                </label>
                <textarea
                  value={newCountry.regions}
                  onChange={(e) => setNewCountry({ ...newCountry, regions: e.target.value })}
                  placeholder="Une région par ligne&#10;Ex:&#10;Conakry&#10;Kindia&#10;Labé"
                  rows={6}
                  className="w-full px-4 py-3 rounded-xl border-2 border-gray-300 focus:border-primary focus:ring-4 focus:ring-primary/10 outline-none transition resize-none"
                />
                <p className="text-xs text-gray-500 mt-1">Entrez une région par ligne</p>
              </div>

              <div className="bg-blue-50 border-2 border-blue-200 rounded-xl p-4">
                <p className="text-sm text-blue-800">
                  Le pays sera créé avec le statut <strong>Inactif</strong> par défaut.
                  Vous pourrez l'activer après l'avoir créé.
                </p>
              </div>
            </div>

            <div className="sticky bottom-0 bg-gray-50 px-6 py-4 rounded-b-2xl flex justify-end gap-3 border-t">
              <button
                onClick={() => {
                  setShowAddModal(false);
                  setNewCountry({ name: '', code: '', currency: '', phone_prefix: '', regions: '' });
                }}
                className="px-6 py-3 bg-gray-100 text-gray-700 rounded-xl hover:bg-gray-200 transition font-semibold"
              >
                Annuler
              </button>
              <button
                onClick={addCountry}
                disabled={loading}
                className="px-6 py-3 bg-primary text-white rounded-xl hover:bg-primary/90 transition font-semibold disabled:opacity-50 flex items-center gap-2"
              >
                {loading ? (
                  <>
                    <RefreshCw size={18} className="animate-spin" />
                    Ajout en cours...
                  </>
                ) : (
                  <>
                    <Plus size={18} />
                    Ajouter le pays
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
