import { useState, useEffect } from 'react';
import { Plus, Download, FileText, Edit2, Trash2, CheckCircle, AlertCircle } from 'lucide-react';
import { useCompanyCurrency } from '../../hooks/useCompanyCurrency';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../lib/supabase';
import { getTaxLabels } from '../../utils/accountingSystem';

interface VATDeclaration {
  id: string;
  period_start: string;
  period_end: string;
  period_label: string;
  vat_collected: number;
  vat_deductible: number;
  vat_due: number;
  status: 'draft' | 'submitted' | 'paid';
  notes: string | null;
  declaration_date: string | null;
  payment_date: string | null;
  created_at: string;
}

export default function VATManager() {
  const { user } = useAuth();
  const { currency } = useCompanyCurrency();
  const [showForm, setShowForm] = useState(false);
  const [companyCountry, setCompanyCountry] = useState('');
  const [loading, setLoading] = useState(true);
  const [declarations, setDeclarations] = useState<VATDeclaration[]>([]);
  const [profile, setProfile] = useState<{ company_id: string } | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [realTimeVAT, setRealTimeVAT] = useState({
    collected: 0,
    deductible: 0
  });

  const [formData, setFormData] = useState({
    periodStart: '',
    periodEnd: '',
    periodLabel: '',
    vatCollected: '',
    vatDeductible: '',
    status: 'draft' as 'draft' | 'submitted' | 'paid',
    notes: '',
    declarationDate: '',
    paymentDate: ''
  });

  useEffect(() => {
    loadData();
  }, [user]);

  const loadData = async () => {
    try {
      if (!user) {
        setLoading(false);
        return;
      }

      const { data: profileData } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (!profileData?.company_id) {
        setLoading(false);
        return;
      }

      setProfile(profileData);

      const { data: companyData } = await supabase
        .from('companies')
        .select('country')
        .eq('id', profileData.company_id)
        .maybeSingle();

      if (companyData?.country) {
        setCompanyCountry(companyData.country);
      }

      const { data: declarationsData, error } = await supabase
        .from('vat_declarations')
        .select('*')
        .eq('company_id', profileData.company_id)
        .order('period_start', { ascending: false });

      if (error) {
              } else {
        setDeclarations(declarationsData || []);
      }

      await loadRealTimeVAT(profileData.company_id);
    } catch (error) {
          } finally {
      setLoading(false);
    }
  };

  const taxLabels = getTaxLabels(companyCountry);

  const loadRealTimeVAT = async (companyId: string) => {
    try {
      const { data: invoicesData } = await supabase
        .from('invoices')
        .select(`
          id,
          total_amount,
          tax_amount,
          status
        `)
        .eq('company_id', companyId)
        .in('status', ['paid', 'partially_paid', 'validated']);

      let collectedVAT = 0;

      if (invoicesData) {
        for (const invoice of invoicesData) {
          const totalAmount = Number(invoice.total_amount) || 0;
          const taxAmount = Number(invoice.tax_amount) || 0;

          if (invoice.status === 'paid') {
            collectedVAT += taxAmount;
          } else if (invoice.status === 'partially_paid') {
            const { data: payments } = await supabase
              .from('payments')
              .select('amount')
              .eq('invoice_id', invoice.id);

            const totalPaid = payments?.reduce((sum, p) => sum + Number(p.amount), 0) || 0;
            const paidRatio = totalAmount > 0 ? totalPaid / totalAmount : 0;
            collectedVAT += taxAmount * paidRatio;
          }
        }
      }

      const { data: supplierInvoicesData } = await supabase
        .from('supplier_invoices')
        .select(`
          id,
          total_amount,
          amount_paid,
          status
        `)
        .eq('company_id', companyId)
        .in('status', ['paid', 'partially_paid']);

      let deductibleVAT = 0;

      if (supplierInvoicesData) {
        for (const invoice of supplierInvoicesData) {
          const totalAmount = Number(invoice.total_amount) || 0;
          const amountPaid = Number(invoice.amount_paid) || 0;

          const estimatedVAT = totalAmount * 0.18;

          if (invoice.status === 'paid') {
            deductibleVAT += estimatedVAT;
          } else if (invoice.status === 'partially_paid') {
            const paidRatio = totalAmount > 0 ? amountPaid / totalAmount : 0;
            deductibleVAT += estimatedVAT * paidRatio;
          }
        }
      }

      setRealTimeVAT({
        collected: Math.round(collectedVAT),
        deductible: Math.round(deductibleVAT)
      });
    } catch (error) {
          }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!profile?.company_id) {
      alert('Erreur: Entreprise non trouvée');
      return;
    }

    try {
      const declarationData = {
        company_id: profile.company_id,
        period_start: formData.periodStart,
        period_end: formData.periodEnd,
        period_label: formData.periodLabel,
        vat_collected: parseFloat(formData.vatCollected),
        vat_deductible: parseFloat(formData.vatDeductible),
        status: formData.status,
        notes: formData.notes || null,
        declaration_date: formData.declarationDate || null,
        payment_date: formData.paymentDate || null,
        created_by: user?.id
      };

      let error;

      if (editingId) {
        const result = await supabase
          .from('vat_declarations')
          .update(declarationData)
          .eq('id', editingId);
        error = result.error;
      } else {
        const result = await supabase
          .from('vat_declarations')
          .insert([declarationData]);
        error = result.error;
      }

      if (error) throw error;

      alert(editingId ? 'Déclaration modifiée avec succès' : 'Déclaration enregistrée avec succès');
      resetForm();
      await loadData();
    } catch (error) {
            alert('Erreur lors de l\'enregistrement');
    }
  };

  const resetForm = () => {
    setFormData({
      periodStart: '',
      periodEnd: '',
      periodLabel: '',
      vatCollected: '',
      vatDeductible: '',
      status: 'draft',
      notes: '',
      declarationDate: '',
      paymentDate: ''
    });
    setEditingId(null);
    setShowForm(false);
  };

  const handleEdit = (declaration: VATDeclaration) => {
    setFormData({
      periodStart: declaration.period_start,
      periodEnd: declaration.period_end,
      periodLabel: declaration.period_label,
      vatCollected: declaration.vat_collected.toString(),
      vatDeductible: declaration.vat_deductible.toString(),
      status: declaration.status,
      notes: declaration.notes || '',
      declarationDate: declaration.declaration_date || '',
      paymentDate: declaration.payment_date || ''
    });
    setEditingId(declaration.id);
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer cette déclaration ?')) {
      return;
    }

    try {
      const { error } = await supabase
        .from('vat_declarations')
        .delete()
        .eq('id', id);

      if (error) throw error;

      alert('Déclaration supprimée avec succès');
      await loadData();
    } catch (error) {
            alert('Erreur lors de la suppression');
    }
  };

  const calculateTotals = () => {
    const totalCollected = declarations.reduce((sum, d) => sum + Number(d.vat_collected), 0);
    const totalDeductible = declarations.reduce((sum, d) => sum + Number(d.vat_deductible), 0);
    const totalDue = totalCollected - totalDeductible;
    return { totalCollected, totalDeductible, totalDue };
  };

  const { totalCollected, totalDeductible, totalDue } = calculateTotals();

  const vatBalance = (parseFloat(formData.vatCollected) || 0) - (parseFloat(formData.vatDeductible) || 0);

  const formatAmount = (amount: number) => {
    return new Intl.NumberFormat('fr-FR', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount);
  };

  const getStatusBadge = (status: string) => {
    const badges = {
      draft: { label: 'Brouillon', color: 'bg-gray-100 text-gray-700' },
      submitted: { label: 'Déclarée', color: 'bg-blue-100 text-blue-700' },
      paid: { label: 'Payée', color: 'bg-green-100 text-green-700' }
    };
    const badge = badges[status as keyof typeof badges] || badges.draft;
    return <span className={`px-2 py-1 rounded text-xs font-medium ${badge.color}`}>{badge.label}</span>;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">Chargement...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">{taxLabels.vat}</h2>
          <p className="text-gray-600 mt-1">Gestion de la {taxLabels.vatLong}</p>
        </div>
        <button
          onClick={() => {
            resetForm();
            setShowForm(!showForm);
          }}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
        >
          <Plus size={20} />
          Nouvelle déclaration
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm text-gray-600">{taxLabels.vat} collectée</p>
            <CheckCircle className="text-green-500" size={20} />
          </div>
          <p className="text-2xl font-bold text-green-600">{formatAmount(realTimeVAT.collected)} {currency}</p>
          <p className="text-xs text-gray-500 mt-1">Sur factures clients payées</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm text-gray-600">{taxLabels.vat} déductible</p>
            <AlertCircle className="text-orange-500" size={20} />
          </div>
          <p className="text-2xl font-bold text-orange-600">{formatAmount(realTimeVAT.deductible)} {currency}</p>
          <p className="text-xs text-gray-500 mt-1">Sur factures fournisseurs payées</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm text-gray-600">{taxLabels.vat} à payer</p>
            <FileText className="text-blue-500" size={20} />
          </div>
          <p className={`text-2xl font-bold ${(realTimeVAT.collected - realTimeVAT.deductible) >= 0 ? 'text-red-600' : 'text-green-600'}`}>
            {formatAmount(realTimeVAT.collected - realTimeVAT.deductible)} {currency}
          </p>
          <p className="text-xs text-gray-500 mt-1">Solde actuel</p>
        </div>
      </div>

      {declarations.length > 0 && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex items-start gap-3">
            <AlertCircle className="text-blue-600 flex-shrink-0 mt-0.5" size={20} />
            <div className="flex-1">
              <h4 className="font-medium text-blue-900 mb-1">Déclarations enregistrées</h4>
              <p className="text-sm text-blue-700">
                Vous avez {declarations.length} déclaration(s) enregistrée(s) représentant {formatAmount(totalCollected)} {currency} de {taxLabels.vat} collectée et {formatAmount(totalDeductible)} {currency} de {taxLabels.vat} déductible.
              </p>
            </div>
          </div>
        </div>
      )}

      {showForm && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            {editingId ? 'Modifier' : 'Nouvelle'} déclaration {taxLabels.vat}
          </h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Début de période</label>
                <input
                  type="date"
                  value={formData.periodStart}
                  onChange={(e) => setFormData({ ...formData, periodStart: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Fin de période</label>
                <input
                  type="date"
                  value={formData.periodEnd}
                  onChange={(e) => setFormData({ ...formData, periodEnd: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Libellé de la période</label>
                <input
                  type="text"
                  value={formData.periodLabel}
                  onChange={(e) => setFormData({ ...formData, periodLabel: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Ex: Janvier 2024"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">{taxLabels.vat} collectée ({currency})</label>
                <input
                  type="number"
                  value={formData.vatCollected}
                  onChange={(e) => setFormData({ ...formData, vatCollected: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  min="0"
                  step="1"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">{taxLabels.vat} déductible ({currency})</label>
                <input
                  type="number"
                  value={formData.vatDeductible}
                  onChange={(e) => setFormData({ ...formData, vatDeductible: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  min="0"
                  step="1"
                  required
                />
              </div>
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-gray-700">{taxLabels.vat} à payer</span>
                <span className={`text-2xl font-bold ${vatBalance >= 0 ? 'text-red-600' : 'text-green-600'}`}>
                  {formatAmount(vatBalance)} {currency}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Statut</label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value as 'draft' | 'submitted' | 'paid' })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="draft">Brouillon</option>
                  <option value="submitted">Déclarée</option>
                  <option value="paid">Payée</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Date de déclaration</label>
                <input
                  type="date"
                  value={formData.declarationDate}
                  onChange={(e) => setFormData({ ...formData, declarationDate: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Date de paiement</label>
                <input
                  type="date"
                  value={formData.paymentDate}
                  onChange={(e) => setFormData({ ...formData, paymentDate: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Observations</label>
              <textarea
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                rows={3}
                placeholder="Notes ou observations sur cette déclaration..."
              />
            </div>

            <div className="flex gap-3 justify-end">
              <button
                type="button"
                onClick={resetForm}
                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Annuler
              </button>
              <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors">
                {editingId ? 'Modifier' : 'Enregistrer'}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="p-6 border-b bg-gray-50 flex justify-between items-center">
          <h3 className="font-semibold text-gray-900">Déclarations {taxLabels.vat}</h3>
          <button className="border border-gray-300 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-50 flex items-center gap-2">
            <Download size={20} />
            Exporter
          </button>
        </div>

        {declarations.length === 0 ? (
          <div className="p-8 text-center">
            <FileText className="mx-auto text-gray-400 mb-4" size={64} />
            <h3 className="text-xl font-bold text-gray-900 mb-2">Aucune déclaration</h3>
            <p className="text-gray-600">Les déclarations {taxLabels.vat} seront affichées ici</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Période</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Dates</th>
                  <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">{taxLabels.vat} collectée</th>
                  <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">{taxLabels.vat} déductible</th>
                  <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">{taxLabels.vat} à payer</th>
                  <th className="text-center py-3 px-4 text-sm font-semibold text-gray-700">Statut</th>
                  <th className="text-center py-3 px-4 text-sm font-semibold text-gray-700">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {declarations.map((declaration) => (
                  <tr key={declaration.id} className="hover:bg-gray-50">
                    <td className="py-3 px-4 text-sm font-medium text-gray-900">
                      {declaration.period_label}
                    </td>
                    <td className="py-3 px-4 text-sm text-gray-600">
                      <div className="flex flex-col">
                        <span>{new Date(declaration.period_start).toLocaleDateString('fr-FR')}</span>
                        <span className="text-xs text-gray-500">au {new Date(declaration.period_end).toLocaleDateString('fr-FR')}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-sm text-right text-green-600 font-medium">
                      {formatAmount(Number(declaration.vat_collected))} {currency}
                    </td>
                    <td className="py-3 px-4 text-sm text-right text-orange-600 font-medium">
                      {formatAmount(Number(declaration.vat_deductible))} {currency}
                    </td>
                    <td className={`py-3 px-4 text-sm text-right font-bold ${
                      Number(declaration.vat_due) >= 0 ? 'text-red-600' : 'text-green-600'
                    }`}>
                      {formatAmount(Number(declaration.vat_due))} {currency}
                    </td>
                    <td className="py-3 px-4 text-center">
                      {getStatusBadge(declaration.status)}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => handleEdit(declaration)}
                          className="p-1 text-blue-600 hover:bg-blue-50 rounded transition-colors"
                          title="Modifier"
                        >
                          <Edit2 size={16} />
                        </button>
                        <button
                          onClick={() => handleDelete(declaration.id)}
                          className="p-1 text-red-600 hover:bg-red-50 rounded transition-colors"
                          title="Supprimer"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
