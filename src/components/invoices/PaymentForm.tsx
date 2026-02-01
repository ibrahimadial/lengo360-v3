import { useState, useEffect } from 'react';
import { X, Save } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { useCompanyCurrency } from '../../hooks/useCompanyCurrency';

interface PaymentFormProps {
  invoice: any;
  onClose: () => void;
  onSuccess: () => void;
}

export default function PaymentForm({ invoice, onClose, onSuccess }: PaymentFormProps) {
  const { user } = useAuth();
  const { currency } = useCompanyCurrency();
  const [loading, setLoading] = useState(false);
  const [companyId, setCompanyId] = useState<string | null>(null);
  const [banks, setBanks] = useState<any[]>([]);
  const [formData, setFormData] = useState({
    payment_date: new Date().toISOString().split('T')[0],
    payment_method: 'Virement bancaire',
    account_credited: '',
    payment_number: '',
    issuer: '',
    bank: '',
    amount: invoice.total_amount || '0',
    currency: invoice.currency || currency || 'GNF',
    notes: ''
  });

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    if (currency && !invoice.currency) {
      setFormData(prev => ({ ...prev, currency }));
    }
  }, [currency, invoice.currency]);

  const fetchData = async () => {
    const { data: profileData } = await supabase
      .from('profiles')
      .select('company_id')
      .eq('id', user?.id)
      .maybeSingle();

    if (profileData?.company_id) {
      setCompanyId(profileData.company_id);

      const { data: banksData } = await supabase
        .from('banks')
        .select('*')
        .eq('company_id', profileData.company_id)
        .order('bank_name');

      setBanks(banksData || []);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyId) return;

    setLoading(true);
    try {
      const paymentData = {
        company_id: companyId,
        invoice_id: invoice.id,
        customer_id: invoice.customer_id,
        amount: parseFloat(formData.amount),
        currency: formData.currency || invoice.currency || currency || 'GNF',
        payment_date: formData.payment_date,
        payment_method: formData.payment_method,
        payment_number: formData.payment_number || null,
        reference_number: formData.payment_number || null,
        status: 'completed',
        notes: [
          formData.notes,
          formData.account_credited ? `Compte: ${formData.account_credited}` : '',
          formData.issuer ? `Émetteur: ${formData.issuer}` : '',
          formData.bank ? `Banque: ${formData.bank}` : '',
          formData.currency !== invoice.currency ? `Devise: ${formData.currency}` : ''
        ].filter(Boolean).join('\n')
      };

      const { error } = await supabase
        .from('payments')
        .insert(paymentData);

      if (error) throw error;

      const paidAmount = parseFloat(formData.amount);
      const totalAmount = parseFloat(invoice.total_amount);

      let newStatus = invoice.status;
      if (paidAmount >= totalAmount) {
        newStatus = 'paid';
      } else if (paidAmount > 0) {
        newStatus = 'partially_paid';
      }

      await supabase
        .from('invoices')
        .update({ status: newStatus })
        .eq('id', invoice.id);

      await onSuccess();
      onClose();
    } catch (error: any) {
            alert(`Erreur lors de l'enregistrement du règlement: ${error.message || 'Erreur inconnue'}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div>
            <h2 className="text-2xl font-black text-dark">Saisir un règlement</h2>
            <p className="text-sm text-gray-600 mt-1">
              Facture: {invoice.invoice_number} - Montant: {invoice.total_amount} {invoice.currency}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X size={24} className="text-gray-600" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6">
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-dark mb-2">
                  Date du règlement <span className="text-red-500">*</span>
                </label>
                <input
                  type="date"
                  value={formData.payment_date}
                  onChange={(e) => setFormData({ ...formData, payment_date: e.target.value })}
                  className="w-full px-4 py-3 bg-gray-50 border-2 border-gray-200 rounded-lg focus:border-primary focus:bg-white transition-colors"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-dark mb-2">
                  Mode de règlement <span className="text-red-500">*</span>
                </label>
                <select
                  value={formData.payment_method}
                  onChange={(e) => setFormData({ ...formData, payment_method: e.target.value })}
                  className="w-full px-4 py-3 bg-gray-50 border-2 border-gray-200 rounded-lg focus:border-primary focus:bg-white transition-colors"
                  required
                >
                  <option value="Virement bancaire">Virement bancaire</option>
                  <option value="Chèque">Chèque</option>
                  <option value="Espèces">Espèces</option>
                  <option value="Carte bancaire">Carte bancaire</option>
                  <option value="Prélèvement">Prélèvement</option>
                  <option value="Autre">Autre</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-dark mb-2">
                Compte à créditer
              </label>
              <select
                value={formData.account_credited}
                onChange={(e) => setFormData({ ...formData, account_credited: e.target.value })}
                className="w-full px-4 py-3 bg-gray-50 border-2 border-gray-200 rounded-lg focus:border-primary focus:bg-white transition-colors"
              >
                <option value="">Sélectionner un compte bancaire</option>
                {banks.map((bank) => (
                  <option key={bank.id} value={bank.bank_name}>
                    {bank.bank_name} {bank.iban ? `- ${bank.iban}` : ''}
                  </option>
                ))}
              </select>
            </div>

            {formData.payment_method !== 'Espèces' &&
             formData.payment_method !== 'Prélèvement' &&
             formData.payment_method !== 'Autre' && (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-dark mb-2">
                      Numéro (Chèque/Virement N°)
                    </label>
                    <input
                      type="text"
                      value={formData.payment_number}
                      onChange={(e) => setFormData({ ...formData, payment_number: e.target.value })}
                      placeholder="Ex: CHQ123456 ou VIR789012"
                      className="w-full px-4 py-3 bg-gray-50 border-2 border-gray-200 rounded-lg focus:border-primary focus:bg-white transition-colors"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-dark mb-2">
                      Émetteur (du chèque/virement)
                    </label>
                    <input
                      type="text"
                      value={formData.issuer}
                      onChange={(e) => setFormData({ ...formData, issuer: e.target.value })}
                      placeholder="Nom de l'émetteur"
                      className="w-full px-4 py-3 bg-gray-50 border-2 border-gray-200 rounded-lg focus:border-primary focus:bg-white transition-colors"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-dark mb-2">
                    Banque (du chèque)
                  </label>
                  <input
                    type="text"
                    value={formData.bank}
                    onChange={(e) => setFormData({ ...formData, bank: e.target.value })}
                    placeholder="Nom de la banque"
                    className="w-full px-4 py-3 bg-gray-50 border-2 border-gray-200 rounded-lg focus:border-primary focus:bg-white transition-colors"
                  />
                </div>
              </>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-dark mb-2">
                  Montant <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={formData.amount}
                  onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                  className="w-full px-4 py-3 bg-gray-50 border-2 border-gray-200 rounded-lg focus:border-primary focus:bg-white transition-colors"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-dark mb-2">
                  Devise <span className="text-red-500">*</span>
                </label>
                <select
                  value={formData.currency}
                  onChange={(e) => setFormData({ ...formData, currency: e.target.value })}
                  className="w-full px-4 py-3 bg-gray-50 border-2 border-gray-200 rounded-lg focus:border-primary focus:bg-white transition-colors"
                  required
                >
                  <option value="GNF">GNF - Franc Guinéen</option>
                  <option value="MAD">MAD - Dirham Marocain</option>
                  <option value="XOF">XOF - Franc CFA</option>
                  <option value="EUR">EUR - Euro</option>
                  <option value="USD">USD - Dollar Américain</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-dark mb-2">
                Notes / Remarques
              </label>
              <textarea
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                rows={3}
                placeholder="Informations complémentaires sur le règlement..."
                className="w-full px-4 py-3 bg-gray-50 border-2 border-gray-200 rounded-lg focus:border-primary focus:bg-white transition-colors resize-none"
              />
            </div>
          </div>
        </form>

        <div className="p-6 border-t border-gray-200 bg-gray-50">
          <div className="flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-6 py-3 bg-white border-2 border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-semibold"
            >
              Annuler
            </button>
            <button
              onClick={handleSubmit}
              disabled={loading}
              className="flex-1 flex items-center justify-center gap-2 px-6 py-3 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors font-semibold disabled:opacity-50"
            >
              <Save size={20} />
              {loading ? 'Enregistrement...' : 'Enregistrer le règlement'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
