import { useState, useEffect } from 'react';
import { Plus, FileText, AlertCircle, DollarSign, Calendar, CheckCircle, Clock, XCircle, Edit2, Trash2, TrendingUp, AlertTriangle } from 'lucide-react';
import { useCompanyCurrency } from '../../hooks/useCompanyCurrency';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../lib/supabase';
import { getTaxLabels } from '../../utils/accountingSystem';
import { formatCurrency } from '../../utils/formatCurrency';

interface TaxCharge {
  id: string;
  company_id: string;
  tax_type: string;
  period: string;
  fiscal_year: number;
  due_date: string;
  amount: number;
  paid_amount: number;
  reference: string;
  status: 'pending' | 'paid' | 'overdue' | 'partial';
  payment_date: string | null;
  notes: string;
  created_at: string;
}

export default function TaxCharges() {
  const { user } = useAuth();
  const { currency } = useCompanyCurrency();
  const [showForm, setShowForm] = useState(false);
  const [companyCountry, setCompanyCountry] = useState('');
  const [companyId, setCompanyId] = useState<string | null>(null);
  const [taxCharges, setTaxCharges] = useState<TaxCharge[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [formData, setFormData] = useState({
    dueDate: new Date().toISOString().split('T')[0],
    taxType: '',
    period: '',
    fiscalYear: new Date().getFullYear(),
    amount: '',
    paidAmount: '0',
    reference: '',
    status: 'pending' as 'pending' | 'paid' | 'overdue' | 'partial',
    paymentDate: '',
    notes: ''
  });

  useEffect(() => {
    loadCompanyData();
  }, [user]);

  useEffect(() => {
    if (companyId) {
      loadTaxCharges();
    }
  }, [companyId, filterStatus]);

  const loadCompanyData = async () => {
    try {
      const { data: profileData } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user?.id)
        .maybeSingle();

      if (profileData?.company_id) {
        setCompanyId(profileData.company_id);

        const { data: companyData } = await supabase
          .from('companies')
          .select('country')
          .eq('id', profileData.company_id)
          .maybeSingle();

        if (companyData?.country) {
          setCompanyCountry(companyData.country);
        }
      }
    } catch (error) {
          }
  };

  const loadTaxCharges = async () => {
    if (!companyId) return;

    setLoading(true);
    try {
      let query = supabase
        .from('tax_charges')
        .select('*')
        .eq('company_id', companyId)
        .order('due_date', { ascending: false });

      if (filterStatus !== 'all') {
        query = query.eq('status', filterStatus);
      }

      const { data, error } = await query;

      if (error) throw error;
      setTaxCharges(data || []);
    } catch (error) {
          } finally {
      setLoading(false);
    }
  };

  const taxLabels = getTaxLabels(companyCountry);

  const getTaxTypeLabel = (type: string) => {
    switch (type) {
      case 'is': return taxLabels.corporateTax;
      case 'taxe_professionnelle': return taxLabels.professionalTax;
      case 'tva': return taxLabels.vat;
      case 'irpp': return taxLabels.incomeTax;
      case 'taxe_fonciere': return 'Taxe foncière';
      case 'patente': return 'Patente';
      default: return 'Autre';
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'paid':
        return <span className="inline-flex items-center gap-1 px-2 py-1 bg-green-100 text-green-800 rounded-full text-xs font-medium">
          <CheckCircle size={14} /> Payé
        </span>;
      case 'pending':
        return <span className="inline-flex items-center gap-1 px-2 py-1 bg-yellow-100 text-yellow-800 rounded-full text-xs font-medium">
          <Clock size={14} /> En attente
        </span>;
      case 'overdue':
        return <span className="inline-flex items-center gap-1 px-2 py-1 bg-red-100 text-red-800 rounded-full text-xs font-medium">
          <XCircle size={14} /> En retard
        </span>;
      case 'partial':
        return <span className="inline-flex items-center gap-1 px-2 py-1 bg-blue-100 text-blue-800 rounded-full text-xs font-medium">
          <TrendingUp size={14} /> Partiel
        </span>;
      default:
        return null;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyId) return;

    try {
      const chargeData = {
        company_id: companyId,
        tax_type: formData.taxType,
        period: formData.period,
        fiscal_year: formData.fiscalYear,
        due_date: formData.dueDate,
        amount: parseFloat(formData.amount),
        paid_amount: parseFloat(formData.paidAmount),
        reference: formData.reference,
        status: formData.status,
        payment_date: formData.paymentDate || null,
        notes: formData.notes,
        created_by: user?.id
      };

      if (editingId) {
        const { error } = await supabase
          .from('tax_charges')
          .update(chargeData)
          .eq('id', editingId);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('tax_charges')
          .insert([chargeData]);

        if (error) throw error;
      }

      setShowForm(false);
      setEditingId(null);
      resetForm();
      loadTaxCharges();
    } catch (error) {
            alert('Erreur lors de l\'enregistrement de la charge fiscale');
    }
  };

  const handleEdit = (charge: TaxCharge) => {
    setFormData({
      dueDate: charge.due_date,
      taxType: charge.tax_type,
      period: charge.period,
      fiscalYear: charge.fiscal_year,
      amount: charge.amount.toString(),
      paidAmount: charge.paid_amount.toString(),
      reference: charge.reference || '',
      status: charge.status,
      paymentDate: charge.payment_date || '',
      notes: charge.notes || ''
    });
    setEditingId(charge.id);
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer cette charge fiscale ?')) return;

    try {
      const { error } = await supabase
        .from('tax_charges')
        .delete()
        .eq('id', id);

      if (error) throw error;
      loadTaxCharges();
    } catch (error) {
            alert('Erreur lors de la suppression');
    }
  };

  const resetForm = () => {
    setFormData({
      dueDate: new Date().toISOString().split('T')[0],
      taxType: '',
      period: '',
      fiscalYear: new Date().getFullYear(),
      amount: '',
      paidAmount: '0',
      reference: '',
      status: 'pending',
      paymentDate: '',
      notes: ''
    });
  };

  const handleCancel = () => {
    setShowForm(false);
    setEditingId(null);
    resetForm();
  };

  // Calculer les statistiques
  const stats = {
    total: taxCharges.reduce((sum, c) => sum + c.amount, 0),
    paid: taxCharges.filter(c => c.status === 'paid').reduce((sum, c) => sum + c.amount, 0),
    pending: taxCharges.filter(c => c.status === 'pending').reduce((sum, c) => sum + c.amount, 0),
    overdue: taxCharges.filter(c => c.status === 'overdue').reduce((sum, c) => sum + c.amount, 0),
  };

  // Alertes pour les échéances proches
  const upcomingCharges = taxCharges.filter(c => {
    if (c.status !== 'pending') return false;
    const dueDate = new Date(c.due_date);
    const today = new Date();
    const daysDiff = Math.ceil((dueDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    return daysDiff <= 30 && daysDiff >= 0;
  });

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Charges fiscales</h2>
          <p className="text-gray-600 mt-1">Gestion des obligations fiscales</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
        >
          <Plus size={20} />
          Nouvelle charge
        </button>
      </div>

      {/* Statistiques */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-2">
            <DollarSign className="text-gray-400" size={24} />
            <span className="text-xs text-gray-500">Total</span>
          </div>
          <div className="text-2xl font-bold text-gray-900">{formatCurrency(stats.total, currency)}</div>
          <div className="text-xs text-gray-500 mt-1">{taxCharges.length} charges</div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-2">
            <CheckCircle className="text-green-500" size={24} />
            <span className="text-xs text-gray-500">Payé</span>
          </div>
          <div className="text-2xl font-bold text-green-600">{formatCurrency(stats.paid, currency)}</div>
          <div className="text-xs text-gray-500 mt-1">{taxCharges.filter(c => c.status === 'paid').length} paiements</div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-2">
            <Clock className="text-yellow-500" size={24} />
            <span className="text-xs text-gray-500">En attente</span>
          </div>
          <div className="text-2xl font-bold text-yellow-600">{formatCurrency(stats.pending, currency)}</div>
          <div className="text-xs text-gray-500 mt-1">{taxCharges.filter(c => c.status === 'pending').length} en attente</div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-2">
            <AlertTriangle className="text-red-500" size={24} />
            <span className="text-xs text-gray-500">En retard</span>
          </div>
          <div className="text-2xl font-bold text-red-600">{formatCurrency(stats.overdue, currency)}</div>
          <div className="text-xs text-gray-500 mt-1">{taxCharges.filter(c => c.status === 'overdue').length} en retard</div>
        </div>
      </div>

      {/* Alertes échéances proches */}
      {upcomingCharges.length > 0 && (
        <div className="bg-orange-50 border border-orange-200 rounded-xl p-4">
          <div className="flex gap-3">
            <AlertCircle className="text-orange-600 flex-shrink-0 mt-0.5" size={20} />
            <div>
              <h4 className="font-semibold text-orange-900 mb-1">Échéances à venir</h4>
              <p className="text-sm text-orange-800 mb-2">
                {upcomingCharges.length} charge(s) fiscale(s) arrivent à échéance dans les 30 prochains jours
              </p>
              <div className="space-y-1">
                {upcomingCharges.slice(0, 3).map(charge => (
                  <div key={charge.id} className="text-xs text-orange-700">
                    - {getTaxTypeLabel(charge.tax_type)} ({charge.period}) : {formatCurrency(charge.amount, currency)} - échéance le {new Date(charge.due_date).toLocaleDateString('fr-FR')}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Formulaire */}
      {showForm && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            {editingId ? 'Modifier la charge fiscale' : 'Nouvelle charge fiscale'}
          </h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Type d'impôt *</label>
                <select
                  value={formData.taxType}
                  onChange={(e) => setFormData({ ...formData, taxType: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  required
                >
                  <option value="">Sélectionner</option>
                  <option value="is">{taxLabels.corporateTax}</option>
                  <option value="taxe_professionnelle">{taxLabels.professionalTax}</option>
                  <option value="tva">{taxLabels.vat}</option>
                  <option value="irpp">{taxLabels.incomeTax}</option>
                  <option value="taxe_fonciere">Taxe foncière</option>
                  <option value="patente">Patente</option>
                  <option value="autre">Autre</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Période *</label>
                <input
                  type="text"
                  value={formData.period}
                  onChange={(e) => setFormData({ ...formData, period: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="Ex: Q1 2024, Janvier 2024"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Année fiscale *</label>
                <input
                  type="number"
                  value={formData.fiscalYear}
                  onChange={(e) => setFormData({ ...formData, fiscalYear: parseInt(e.target.value) })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  min="2000"
                  max="2100"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Date d'échéance *</label>
                <input
                  type="date"
                  value={formData.dueDate}
                  onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Montant dû ({currency}) *</label>
                <input
                  type="number"
                  step="0.01"
                  value={formData.amount}
                  onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Montant payé ({currency})</label>
                <input
                  type="number"
                  step="0.01"
                  value={formData.paidAmount}
                  onChange={(e) => setFormData({ ...formData, paidAmount: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Statut *</label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  required
                >
                  <option value="pending">En attente</option>
                  <option value="paid">Payé</option>
                  <option value="partial">Partiellement payé</option>
                  <option value="overdue">En retard</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Date de paiement</label>
                <input
                  type="date"
                  value={formData.paymentDate}
                  onChange={(e) => setFormData({ ...formData, paymentDate: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Référence</label>
                <input
                  type="text"
                  value={formData.reference}
                  onChange={(e) => setFormData({ ...formData, reference: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="N° de référence"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Notes</label>
              <textarea
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                rows={3}
                placeholder="Notes supplémentaires..."
              />
            </div>
            <div className="flex gap-3 justify-end">
              <button
                type="button"
                onClick={handleCancel}
                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Annuler
              </button>
              <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700">
                {editingId ? 'Mettre à jour' : 'Enregistrer'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Filtres */}
      <div className="flex items-center gap-4">
        <span className="text-sm font-medium text-gray-700">Filtrer par statut :</span>
        <div className="flex gap-2">
          <button
            onClick={() => setFilterStatus('all')}
            className={`px-3 py-1 rounded-lg text-sm font-medium transition-colors ${
              filterStatus === 'all'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Tous
          </button>
          <button
            onClick={() => setFilterStatus('pending')}
            className={`px-3 py-1 rounded-lg text-sm font-medium transition-colors ${
              filterStatus === 'pending'
                ? 'bg-yellow-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            En attente
          </button>
          <button
            onClick={() => setFilterStatus('paid')}
            className={`px-3 py-1 rounded-lg text-sm font-medium transition-colors ${
              filterStatus === 'paid'
                ? 'bg-green-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Payé
          </button>
          <button
            onClick={() => setFilterStatus('overdue')}
            className={`px-3 py-1 rounded-lg text-sm font-medium transition-colors ${
              filterStatus === 'overdue'
                ? 'bg-red-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            En retard
          </button>
        </div>
      </div>

      {/* Liste des charges */}
      {loading ? (
        <div className="bg-white rounded-xl border border-gray-200 p-8 text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="text-gray-600 mt-4">Chargement...</p>
        </div>
      ) : taxCharges.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 p-8 text-center">
          <FileText className="mx-auto text-gray-400 mb-4" size={64} />
          <h3 className="text-xl font-bold text-gray-900 mb-2">Aucune charge fiscale</h3>
          <p className="text-gray-600">
            {filterStatus !== 'all'
              ? `Aucune charge avec le statut "${filterStatus}"`
              : 'Commencez par ajouter une nouvelle charge fiscale'}
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Type d'impôt
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Période
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Échéance
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Montant
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Payé
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Statut
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {taxCharges.map((charge) => (
                  <tr key={charge.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">
                        {getTaxTypeLabel(charge.tax_type)}
                      </div>
                      {charge.reference && (
                        <div className="text-xs text-gray-500">Réf: {charge.reference}</div>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">{charge.period}</div>
                      <div className="text-xs text-gray-500">{charge.fiscal_year}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2 text-sm text-gray-900">
                        <Calendar size={14} className="text-gray-400" />
                        {new Date(charge.due_date).toLocaleDateString('fr-FR')}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">
                        {formatCurrency(charge.amount, currency)}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">
                        {formatCurrency(charge.paid_amount, currency)}
                      </div>
                      {charge.paid_amount > 0 && charge.paid_amount < charge.amount && (
                        <div className="text-xs text-gray-500">
                          {Math.round((charge.paid_amount / charge.amount) * 100)}%
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {getStatusBadge(charge.status)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleEdit(charge)}
                          className="text-blue-600 hover:text-blue-900 p-1 hover:bg-blue-50 rounded"
                          title="Modifier"
                        >
                          <Edit2 size={16} />
                        </button>
                        <button
                          onClick={() => handleDelete(charge.id)}
                          className="text-red-600 hover:text-red-900 p-1 hover:bg-red-50 rounded"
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
        </div>
      )}
    </div>
  );
}
