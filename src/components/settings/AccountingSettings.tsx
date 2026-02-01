import { useState, useEffect } from 'react';
import { Save, BookOpen, DollarSign, FileText, CheckCircle, XCircle } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';

interface AccountingSettings {
  auto_accounting_enabled: boolean;
  auto_validate_entries: boolean;
  accounting_trigger_point: 'on_order_confirmed' | 'on_delivery' | 'on_payment';
  separate_product_service_accounts: boolean;
  default_customer_account: string;
  default_supplier_account: string;
  default_sales_account: string;
  default_product_sales_account: string;
  default_service_sales_account: string;
  default_vat_account: string;
  stock_variation_account: string;
}

interface PaymentMethodAccount {
  id: string;
  payment_method: string;
  account_code: string;
  account_name: string;
  is_active: boolean;
}

interface ChartAccount {
  account_number: string;
  account_name: string;
}

export default function AccountingSettings() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [companyId, setCompanyId] = useState<string>('');
  const [settings, setSettings] = useState<AccountingSettings>({
    auto_accounting_enabled: true,
    auto_validate_entries: false,
    accounting_trigger_point: 'on_payment',
    separate_product_service_accounts: false,
    default_customer_account: '411000',
    default_supplier_account: '401000',
    default_sales_account: '701000',
    default_product_sales_account: '707000',
    default_service_sales_account: '706000',
    default_vat_account: '443100',
    stock_variation_account: '603000'
  });
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethodAccount[]>([]);
  const [accounts, setAccounts] = useState<ChartAccount[]>([]);

  useEffect(() => {
    loadData();
  }, [user]);

  const loadData = async () => {
    try {
      if (!user?.id) return;

      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (!profile?.company_id) return;
      setCompanyId(profile.company_id);

      const [settingsRes, methodsRes, accountsRes] = await Promise.all([
        supabase
          .from('company_settings')
          .select('auto_accounting_enabled, auto_validate_entries, accounting_trigger_point, separate_product_service_accounts, default_customer_account, default_supplier_account, default_sales_account, default_product_sales_account, default_service_sales_account, default_vat_account, stock_variation_account')
          .eq('company_id', profile.company_id)
          .maybeSingle(),
        supabase
          .from('payment_method_accounts')
          .select('*')
          .eq('company_id', profile.company_id)
          .order('payment_method'),
        supabase
          .from('accounting_plan')
          .select('account_number, account_name')
          .eq('company_id', profile.company_id)
          .eq('is_active', true)
          .order('account_number')
      ]);

      if (settingsRes.data) {
        setSettings({
          auto_accounting_enabled: settingsRes.data.auto_accounting_enabled ?? true,
          auto_validate_entries: settingsRes.data.auto_validate_entries ?? false,
          accounting_trigger_point: settingsRes.data.accounting_trigger_point || 'on_payment',
          separate_product_service_accounts: settingsRes.data.separate_product_service_accounts ?? false,
          default_customer_account: settingsRes.data.default_customer_account || '411000',
          default_supplier_account: settingsRes.data.default_supplier_account || '401000',
          default_sales_account: settingsRes.data.default_sales_account || '701000',
          default_product_sales_account: settingsRes.data.default_product_sales_account || '707000',
          default_service_sales_account: settingsRes.data.default_service_sales_account || '706000',
          default_vat_account: settingsRes.data.default_vat_account || '443100',
          stock_variation_account: settingsRes.data.stock_variation_account || '603000'
        });
      }

      if (methodsRes.data) setPaymentMethods(methodsRes.data);
      if (accountsRes.data) setAccounts(accountsRes.data);
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  const handleSaveSettings = async () => {
    if (!companyId) return;

    setSaving(true);
    try {
      const { error } = await supabase
        .from('company_settings')
        .update(settings)
        .eq('company_id', companyId);

      if (error) throw error;

      alert('Paramètres comptables enregistrés avec succès');
    } catch (error) {
      alert('Erreur lors de l\'enregistrement des paramètres');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdatePaymentMethod = async (methodId: string, field: string, value: string | boolean) => {
    try {
      const { error } = await supabase
        .from('payment_method_accounts')
        .update({ [field]: value })
        .eq('id', methodId);

      if (error) throw error;

      setPaymentMethods(prev =>
        prev.map(m => m.id === methodId ? { ...m, [field]: value } : m)
      );
    } catch (error) {
      alert('Erreur lors de la mise à jour');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <div className="flex items-center space-x-3 mb-6">
          <div className="p-2 bg-blue-100 rounded-lg">
            <BookOpen className="h-6 w-6 text-blue-600" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-gray-900">Comptabilisation Automatique</h2>
            <p className="text-sm text-gray-500">Configuration de la génération automatique des écritures comptables</p>
          </div>
        </div>

        <div className="space-y-6">
          <div className="flex items-center justify-between p-4 bg-blue-50 rounded-lg border border-blue-200">
            <div className="flex items-center space-x-3">
              <CheckCircle className="h-5 w-5 text-blue-600" />
              <div>
                <p className="font-medium text-gray-900">Activer la comptabilisation automatique</p>
                <p className="text-sm text-gray-600">Les paiements génèrent automatiquement des écritures comptables</p>
              </div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={settings.auto_accounting_enabled}
                onChange={(e) => setSettings({ ...settings, auto_accounting_enabled: e.target.checked })}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
            </label>
          </div>

          <div className="flex items-center justify-between p-4 bg-yellow-50 rounded-lg border border-yellow-200">
            <div className="flex items-center space-x-3">
              <FileText className="h-5 w-5 text-yellow-600" />
              <div>
                <p className="font-medium text-gray-900">Validation automatique des écritures</p>
                <p className="text-sm text-gray-600">Les écritures sont automatiquement validées (recommandé : désactivé)</p>
              </div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={settings.auto_validate_entries}
                onChange={(e) => setSettings({ ...settings, auto_validate_entries: e.target.checked })}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-yellow-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-yellow-600"></div>
            </label>
          </div>

          {settings.auto_accounting_enabled && (
            <>
              <div className="p-4 bg-purple-50 rounded-lg border border-purple-200">
                <label className="block text-sm font-medium text-gray-900 mb-3">
                  Moment de génération des écritures comptables
                </label>
                <div className="space-y-3">
                  <label className="flex items-start space-x-3 cursor-pointer">
                    <input
                      type="radio"
                      name="trigger_point"
                      value="on_order_confirmed"
                      checked={settings.accounting_trigger_point === 'on_order_confirmed'}
                      onChange={(e) => setSettings({ ...settings, accounting_trigger_point: e.target.value as any })}
                      className="mt-1 h-4 w-4 text-purple-600 focus:ring-purple-500"
                    />
                    <div>
                      <p className="font-medium text-gray-900">À la confirmation de commande</p>
                      <p className="text-sm text-gray-600">
                        L'écriture est générée dès qu'une commande est confirmée (produits et services)
                      </p>
                    </div>
                  </label>

                  <label className="flex items-start space-x-3 cursor-pointer">
                    <input
                      type="radio"
                      name="trigger_point"
                      value="on_delivery"
                      checked={settings.accounting_trigger_point === 'on_delivery'}
                      onChange={(e) => setSettings({ ...settings, accounting_trigger_point: e.target.value as any })}
                      className="mt-1 h-4 w-4 text-purple-600 focus:ring-purple-500"
                    />
                    <div>
                      <p className="font-medium text-gray-900">À la livraison/expédition</p>
                      <p className="text-sm text-gray-600">
                        L'écriture est générée lors de l'expédition (conforme SYSCOHADA et PCGM)
                      </p>
                    </div>
                  </label>

                  <label className="flex items-start space-x-3 cursor-pointer">
                    <input
                      type="radio"
                      name="trigger_point"
                      value="on_payment"
                      checked={settings.accounting_trigger_point === 'on_payment'}
                      onChange={(e) => setSettings({ ...settings, accounting_trigger_point: e.target.value as any })}
                      className="mt-1 h-4 w-4 text-purple-600 focus:ring-purple-500"
                    />
                    <div>
                      <p className="font-medium text-gray-900">Au paiement uniquement</p>
                      <p className="text-sm text-gray-600">
                        L'écriture est générée lors de l'enregistrement du paiement (défaut)
                      </p>
                    </div>
                  </label>
                </div>
              </div>

              <div className="flex items-center justify-between p-4 bg-green-50 rounded-lg border border-green-200">
                <div className="flex items-center space-x-3">
                  <CheckCircle className="h-5 w-5 text-green-600" />
                  <div>
                    <p className="font-medium text-gray-900">Comptes séparés Produits/Services</p>
                    <p className="text-sm text-gray-600">
                      Utiliser des comptes différents pour les ventes de produits (707) et services (706)
                    </p>
                  </div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.separate_product_service_accounts}
                    onChange={(e) => setSettings({ ...settings, separate_product_service_accounts: e.target.checked })}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-green-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-green-600"></div>
                </label>
              </div>
            </>
          )}
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <div className="flex items-center space-x-3 mb-6">
          <div className="p-2 bg-green-100 rounded-lg">
            <DollarSign className="h-6 w-6 text-green-600" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-gray-900">Comptes Comptables par Défaut</h3>
            <p className="text-sm text-gray-500">Définir les comptes utilisés pour les écritures automatiques</p>
          </div>
        </div>

        {accounts.length === 0 && (
          <div className="mb-4 p-4 bg-yellow-50 rounded-lg border border-yellow-200">
            <p className="text-sm text-yellow-800">
              <strong>Note :</strong> Aucun compte comptable trouvé. Assurez-vous d'avoir créé votre plan comptable dans Comptabilité &gt; Plan Comptable.
            </p>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Compte Client (Débiteurs)
            </label>
            <select
              value={settings.default_customer_account}
              onChange={(e) => setSettings({ ...settings, default_customer_account: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              {accounts.filter(a => a.account_number.startsWith('41')).length === 0 ? (
                <option value="">Aucun compte client trouvé</option>
              ) : (
                accounts.filter(a => a.account_number.startsWith('41')).map((account) => (
                  <option key={account.account_number} value={account.account_number}>
                    {account.account_number} - {account.account_name}
                  </option>
                ))
              )}
            </select>
            <p className="text-xs text-gray-500 mt-1">Compte crédité lors des paiements clients</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Compte Fournisseur (Créditeurs)
            </label>
            <select
              value={settings.default_supplier_account}
              onChange={(e) => setSettings({ ...settings, default_supplier_account: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              {accounts.filter(a => a.account_number.startsWith('40')).length === 0 ? (
                <option value="">Aucun compte fournisseur trouvé</option>
              ) : (
                accounts.filter(a => a.account_number.startsWith('40')).map((account) => (
                  <option key={account.account_number} value={account.account_number}>
                    {account.account_number} - {account.account_name}
                  </option>
                ))
              )}
            </select>
            <p className="text-xs text-gray-500 mt-1">Compte débité lors des paiements fournisseurs</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Compte Ventes
            </label>
            <select
              value={settings.default_sales_account}
              onChange={(e) => setSettings({ ...settings, default_sales_account: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              {accounts.filter(a => a.account_number.startsWith('70')).length === 0 ? (
                <option value="">Aucun compte de ventes trouvé</option>
              ) : (
                accounts.filter(a => a.account_number.startsWith('70')).map((account) => (
                  <option key={account.account_number} value={account.account_number}>
                    {account.account_number} - {account.account_name}
                  </option>
                ))
              )}
            </select>
            <p className="text-xs text-gray-500 mt-1">Compte de produits pour les ventes</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Compte TVA Collectée
            </label>
            <select
              value={settings.default_vat_account}
              onChange={(e) => setSettings({ ...settings, default_vat_account: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              {accounts.filter(a => a.account_number.startsWith('443') || a.account_number.startsWith('4457')).length === 0 ? (
                <option value="">Aucun compte TVA trouvé</option>
              ) : (
                accounts.filter(a => a.account_number.startsWith('443') || a.account_number.startsWith('4457')).map((account) => (
                  <option key={account.account_number} value={account.account_number}>
                    {account.account_number} - {account.account_name}
                  </option>
                ))
              )}
            </select>
            <p className="text-xs text-gray-500 mt-1">Compte de TVA collectée</p>
          </div>

          {settings.separate_product_service_accounts && (
            <>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Compte Ventes Produits
                </label>
                <select
                  value={settings.default_product_sales_account}
                  onChange={(e) => setSettings({ ...settings, default_product_sales_account: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  {accounts.filter(a => a.account_number.startsWith('70')).length === 0 ? (
                    <option value="">Aucun compte de ventes trouvé</option>
                  ) : (
                    accounts.filter(a => a.account_number.startsWith('70')).map((account) => (
                      <option key={account.account_number} value={account.account_number}>
                        {account.account_number} - {account.account_name}
                      </option>
                    ))
                  )}
                </select>
                <p className="text-xs text-gray-500 mt-1">Compte spécifique pour les ventes de produits (SYSCOHADA: 707, PCGM: 7121)</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Compte Ventes Services
                </label>
                <select
                  value={settings.default_service_sales_account}
                  onChange={(e) => setSettings({ ...settings, default_service_sales_account: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  {accounts.filter(a => a.account_number.startsWith('70')).length === 0 ? (
                    <option value="">Aucun compte de ventes trouvé</option>
                  ) : (
                    accounts.filter(a => a.account_number.startsWith('70')).map((account) => (
                      <option key={account.account_number} value={account.account_number}>
                        {account.account_number} - {account.account_name}
                      </option>
                    ))
                  )}
                </select>
                <p className="text-xs text-gray-500 mt-1">Compte spécifique pour les ventes de services (SYSCOHADA: 706, PCGM: 7124)</p>
              </div>
            </>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Compte Variation de Stocks
            </label>
            <select
              value={settings.stock_variation_account}
              onChange={(e) => setSettings({ ...settings, stock_variation_account: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              {accounts.filter(a => a.account_number.startsWith('60') || a.account_number.startsWith('611')).length === 0 ? (
                <option value="">Aucun compte de stock trouvé</option>
              ) : (
                accounts.filter(a => a.account_number.startsWith('60') || a.account_number.startsWith('611')).map((account) => (
                  <option key={account.account_number} value={account.account_number}>
                    {account.account_number} - {account.account_name}
                  </option>
                ))
              )}
            </select>
            <p className="text-xs text-gray-500 mt-1">Compte de variation de stocks (SYSCOHADA: 603, PCGM: 6114)</p>
          </div>
        </div>

        <div className="flex justify-end mt-6">
          <button
            onClick={handleSaveSettings}
            disabled={saving}
            className="flex items-center space-x-2 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
          >
            <Save className="h-5 w-5" />
            <span>{saving ? 'Enregistrement...' : 'Enregistrer les paramètres'}</span>
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <div className="flex items-center space-x-3 mb-6">
          <div className="p-2 bg-purple-100 rounded-lg">
            <FileText className="h-6 w-6 text-purple-600" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-gray-900">Mapping Méthodes de Paiement</h3>
            <p className="text-sm text-gray-500">Associer chaque méthode de paiement à un compte de trésorerie</p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Méthode de Paiement
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Compte Comptable
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Libellé
                </th>
                <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actif
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {paymentMethods.map((method) => (
                <tr key={method.id} className={!method.is_active ? 'opacity-50' : ''}>
                  <td className="px-4 py-3 whitespace-nowrap text-sm font-medium text-gray-900">
                    {method.payment_method}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <select
                      value={method.account_code}
                      onChange={(e) => handleUpdatePaymentMethod(method.id, 'account_code', e.target.value)}
                      className="px-3 py-1 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      {accounts.filter(a => a.account_number.startsWith('52') || a.account_number.startsWith('57')).length === 0 ? (
                        <option value="">Aucun compte de trésorerie</option>
                      ) : (
                        accounts.filter(a => a.account_number.startsWith('52') || a.account_number.startsWith('57')).map((account) => (
                          <option key={account.account_number} value={account.account_number}>
                            {account.account_number}
                          </option>
                        ))
                      )}
                    </select>
                  </td>
                  <td className="px-4 py-3">
                    <input
                      type="text"
                      value={method.account_name}
                      onChange={(e) => handleUpdatePaymentMethod(method.id, 'account_name', e.target.value)}
                      className="px-3 py-1 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 w-full"
                    />
                  </td>
                  <td className="px-4 py-3 text-center">
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={method.is_active}
                        onChange={(e) => handleUpdatePaymentMethod(method.id, 'is_active', e.target.checked)}
                        className="sr-only peer"
                      />
                      <div className="w-9 h-5 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-blue-600"></div>
                    </label>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-4 p-4 bg-blue-50 rounded-lg border border-blue-200">
          <div className="flex items-start space-x-2">
            <CheckCircle className="h-5 w-5 text-blue-600 mt-0.5 flex-shrink-0" />
            <div className="text-sm text-blue-800">
              <p className="font-medium mb-2">Fonctionnement de la comptabilisation automatique :</p>

              <p className="font-medium mt-3 mb-1">Pour les commandes (produits et services) :</p>
              <ul className="list-disc list-inside space-y-1 ml-2">
                <li><strong>À la confirmation :</strong> Débit compte client (411) / Crédit compte ventes (707/706) + TVA</li>
                <li><strong>À la livraison :</strong> Idem à la confirmation (conforme SYSCOHADA et PCGM)</li>
                <li><strong>Au paiement :</strong> Aucune écriture sur commande, uniquement sur règlement</li>
              </ul>

              <p className="font-medium mt-3 mb-1">Pour les paiements :</p>
              <ul className="list-disc list-inside space-y-1 ml-2">
                <li>Lors de l'enregistrement d'un paiement, une écriture comptable est créée</li>
                <li>Le compte de trésorerie est débité selon la méthode de paiement</li>
                <li>Le compte client est crédité du montant du règlement</li>
                <li>L'écriture peut être validée automatiquement ou rester en brouillon</li>
              </ul>

              <p className="font-medium mt-3 mb-1">Comptes séparés Produits/Services :</p>
              <ul className="list-disc list-inside space-y-1 ml-2">
                <li>Permet de distinguer les ventes de produits (707) des ventes de services (706)</li>
                <li>Conforme aux normes SYSCOHADA et Plan Comptable Marocain</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
