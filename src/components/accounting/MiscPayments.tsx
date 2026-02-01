import { useState, useEffect } from 'react';
import { Plus, FileText, DollarSign, Calendar, CheckCircle, Clock, XCircle, Edit2, Trash2, TrendingUp, Filter, Download } from 'lucide-react';
import { useCompanyCurrency } from '../../hooks/useCompanyCurrency';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../lib/supabase';
import { formatCurrency } from '../../utils/formatCurrency';

interface MiscPayment {
  id: string;
  company_id: string;
  payment_date: string;
  beneficiary: string;
  category: string;
  amount: number;
  payment_method: string;
  bank_id: string | null;
  reference: string;
  description: string;
  receipt_url: string | null;
  status: 'pending' | 'completed' | 'cancelled';
  created_at: string;
}

interface Bank {
  id: string;
  bank_name: string;
}

export default function MiscPayments() {
  const { user } = useAuth();
  const { currency } = useCompanyCurrency();
  const [showForm, setShowForm] = useState(false);
  const [companyId, setCompanyId] = useState<string | null>(null);
  const [payments, setPayments] = useState<MiscPayment[]>([]);
  const [banks, setBanks] = useState<Bank[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [formData, setFormData] = useState({
    date: new Date().toISOString().split('T')[0],
    beneficiary: '',
    category: '',
    amount: '',
    paymentMethod: 'cash',
    bankId: '',
    reference: '',
    description: '',
    status: 'completed' as 'pending' | 'completed' | 'cancelled'
  });

  useEffect(() => {
    loadCompanyId();
  }, [user]);

  useEffect(() => {
    if (companyId) {
      loadPayments();
    }
  }, [companyId, filterCategory, filterStatus]);

  useEffect(() => {
    if (companyId) {
      loadBanks();
    }
  }, [companyId]);

  const loadCompanyId = async () => {
    try {
      const { data: profileData } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user?.id)
        .maybeSingle();

      if (profileData?.company_id) {
        setCompanyId(profileData.company_id);
      }
    } catch (error) {
          }
  };

  const loadPayments = async () => {
    if (!companyId) return;

    setLoading(true);
    try {
      let query = supabase
        .from('misc_payments')
        .select('*')
        .eq('company_id', companyId)
        .order('payment_date', { ascending: false });

      if (filterCategory !== 'all') {
        query = query.eq('category', filterCategory);
      }

      if (filterStatus !== 'all') {
        query = query.eq('status', filterStatus);
      }

      const { data, error } = await query;

      if (error) throw error;
      setPayments(data || []);
    } catch (error) {
          } finally {
      setLoading(false);
    }
  };

  const loadBanks = async () => {
    if (!companyId) return;

    try {
      const { data, error } = await supabase
        .from('banks')
        .select('id, bank_name')
        .eq('company_id', companyId)
        .eq('is_active', true)
        .order('bank_name');

      if (error) throw error;
      setBanks(data || []);
    } catch (error) {
          }
  };

  const getCategoryLabel = (category: string) => {
    const labels: Record<string, string> = {
      honoraires: 'Honoraires',
      loyer: 'Loyer',
      assurance: 'Assurance',
      abonnement: 'Abonnement',
      fournitures: 'Fournitures',
      entretien: 'Entretien',
      communication: 'Communication',
      deplacement: 'Déplacement',
      formation: 'Formation',
      autre: 'Autre'
    };
    return labels[category] || category;
  };

  const getPaymentMethodLabel = (method: string) => {
    const labels: Record<string, string> = {
      cash: 'Espèces',
      bank: 'Banque',
      check: 'Chèque',
      transfer: 'Virement',
      mobile_money: 'Mobile Money'
    };
    return labels[method] || method;
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'completed':
        return <span className="inline-flex items-center gap-1 px-2 py-1 bg-green-100 text-green-800 rounded-full text-xs font-medium">
          <CheckCircle size={14} /> Complété
        </span>;
      case 'pending':
        return <span className="inline-flex items-center gap-1 px-2 py-1 bg-yellow-100 text-yellow-800 rounded-full text-xs font-medium">
          <Clock size={14} /> En attente
        </span>;
      case 'cancelled':
        return <span className="inline-flex items-center gap-1 px-2 py-1 bg-red-100 text-red-800 rounded-full text-xs font-medium">
          <XCircle size={14} /> Annulé
        </span>;
      default:
        return null;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyId) return;

    try {
      const paymentData = {
        company_id: companyId,
        payment_date: formData.date,
        beneficiary: formData.beneficiary,
        category: formData.category,
        amount: parseFloat(formData.amount),
        payment_method: formData.paymentMethod,
        bank_id: formData.bankId || null,
        reference: formData.reference,
        description: formData.description,
        status: formData.status,
        created_by: user?.id
      };

      if (editingId) {
        const { error } = await supabase
          .from('misc_payments')
          .update(paymentData)
          .eq('id', editingId);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('misc_payments')
          .insert([paymentData]);

        if (error) throw error;
      }

      setShowForm(false);
      setEditingId(null);
      resetForm();
      loadPayments();
    } catch (error) {
            alert('Erreur lors de l\'enregistrement du paiement');
    }
  };

  const handleEdit = (payment: MiscPayment) => {
    setFormData({
      date: payment.payment_date,
      beneficiary: payment.beneficiary,
      category: payment.category,
      amount: payment.amount.toString(),
      paymentMethod: payment.payment_method,
      bankId: payment.bank_id || '',
      reference: payment.reference || '',
      description: payment.description || '',
      status: payment.status
    });
    setEditingId(payment.id);
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer ce paiement ?')) return;

    try {
      const { error } = await supabase
        .from('misc_payments')
        .delete()
        .eq('id', id);

      if (error) throw error;
      loadPayments();
    } catch (error) {
            alert('Erreur lors de la suppression');
    }
  };

  const resetForm = () => {
    setFormData({
      date: new Date().toISOString().split('T')[0],
      beneficiary: '',
      category: '',
      amount: '',
      paymentMethod: 'cash',
      bankId: '',
      reference: '',
      description: '',
      status: 'completed'
    });
  };

  const handleCancel = () => {
    setShowForm(false);
    setEditingId(null);
    resetForm();
  };

  // Calculer les statistiques
  const stats = {
    total: payments.filter(p => p.status === 'completed').reduce((sum, p) => sum + p.amount, 0),
    pending: payments.filter(p => p.status === 'pending').reduce((sum, p) => sum + p.amount, 0),
    count: payments.filter(p => p.status === 'completed').length,
    byCategory: payments
      .filter(p => p.status === 'completed')
      .reduce((acc, p) => {
        acc[p.category] = (acc[p.category] || 0) + p.amount;
        return acc;
      }, {} as Record<string, number>)
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Paiements divers</h2>
          <p className="text-gray-600 mt-1">Paiements et décaissements divers</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
        >
          <Plus size={20} />
          Nouveau paiement
        </button>
      </div>

      {/* Statistiques */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-2">
            <DollarSign className="text-blue-500" size={24} />
            <span className="text-xs text-gray-500">Total payé</span>
          </div>
          <div className="text-2xl font-bold text-gray-900">{formatCurrency(stats.total, currency)}</div>
          <div className="text-xs text-gray-500 mt-1">{stats.count} paiements</div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-2">
            <Clock className="text-yellow-500" size={24} />
            <span className="text-xs text-gray-500">En attente</span>
          </div>
          <div className="text-2xl font-bold text-yellow-600">{formatCurrency(stats.pending, currency)}</div>
          <div className="text-xs text-gray-500 mt-1">{payments.filter(p => p.status === 'pending').length} en attente</div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-2">
            <TrendingUp className="text-green-500" size={24} />
            <span className="text-xs text-gray-500">Ce mois</span>
          </div>
          <div className="text-2xl font-bold text-gray-900">
            {formatCurrency(
              payments
                .filter(p => {
                  const date = new Date(p.payment_date);
                  const now = new Date();
                  return date.getMonth() === now.getMonth() &&
                         date.getFullYear() === now.getFullYear() &&
                         p.status === 'completed';
                })
                .reduce((sum, p) => sum + p.amount, 0),
              currency
            )}
          </div>
          <div className="text-xs text-gray-500 mt-1">Mois en cours</div>
        </div>
      </div>

      {/* Top catégories */}
      {Object.keys(stats.byCategory).length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="font-semibold text-gray-900 mb-4">Top catégories</h3>
          <div className="space-y-3">
            {Object.entries(stats.byCategory)
              .sort(([, a], [, b]) => b - a)
              .slice(0, 5)
              .map(([category, amount]) => (
                <div key={category} className="flex items-center justify-between">
                  <span className="text-sm text-gray-700">{getCategoryLabel(category)}</span>
                  <span className="text-sm font-medium text-gray-900">{formatCurrency(amount, currency)}</span>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* Formulaire */}
      {showForm && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            {editingId ? 'Modifier le paiement' : 'Nouveau paiement divers'}
          </h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Date *</label>
                <input
                  type="date"
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Bénéficiaire *</label>
                <input
                  type="text"
                  value={formData.beneficiary}
                  onChange={(e) => setFormData({ ...formData, beneficiary: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="Nom du bénéficiaire"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Catégorie *</label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  required
                >
                  <option value="">Sélectionner</option>
                  <option value="honoraires">Honoraires</option>
                  <option value="loyer">Loyer</option>
                  <option value="assurance">Assurance</option>
                  <option value="abonnement">Abonnement</option>
                  <option value="fournitures">Fournitures</option>
                  <option value="entretien">Entretien</option>
                  <option value="communication">Communication</option>
                  <option value="deplacement">Déplacement</option>
                  <option value="formation">Formation</option>
                  <option value="autre">Autre</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Montant ({currency}) *</label>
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
                <label className="block text-sm font-medium text-gray-700 mb-2">Mode de paiement *</label>
                <select
                  value={formData.paymentMethod}
                  onChange={(e) => {
                    const newMethod = e.target.value;
                    setFormData({
                      ...formData,
                      paymentMethod: newMethod,
                      // Réinitialiser bankId si on change vers un mode qui ne nécessite pas de banque
                      bankId: (newMethod === 'bank' || newMethod === 'transfer') ? formData.bankId : ''
                    });
                  }}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  required
                >
                  <option value="cash">Espèces</option>
                  <option value="bank">Banque</option>
                  <option value="check">Chèque</option>
                  <option value="transfer">Virement</option>
                  <option value="mobile_money">Mobile Money</option>
                </select>
              </div>
              {(formData.paymentMethod === 'bank' || formData.paymentMethod === 'transfer') && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Banque *</label>
                  <select
                    value={formData.bankId}
                    onChange={(e) => setFormData({ ...formData, bankId: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    required
                  >
                    <option value="">Sélectionner une banque</option>
                    {banks.map(bank => (
                      <option key={bank.id} value={bank.id}>{bank.bank_name}</option>
                    ))}
                  </select>
                  {banks.length === 0 && (
                    <p className="text-xs text-red-600 mt-1">
                      Aucune banque disponible. Veuillez d'abord créer un compte bancaire.
                    </p>
                  )}
                </div>
              )}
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
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Statut *</label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  required
                >
                  <option value="completed">Complété</option>
                  <option value="pending">En attente</option>
                  <option value="cancelled">Annulé</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Description *</label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                rows={3}
                placeholder="Description du paiement..."
                required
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
      <div className="flex items-center gap-4 flex-wrap">
        <div className="flex items-center gap-2">
          <Filter size={20} className="text-gray-500" />
          <span className="text-sm font-medium text-gray-700">Filtres :</span>
        </div>
        <select
          value={filterCategory}
          onChange={(e) => setFilterCategory(e.target.value)}
          className="px-3 py-1 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
        >
          <option value="all">Toutes catégories</option>
          <option value="honoraires">Honoraires</option>
          <option value="loyer">Loyer</option>
          <option value="assurance">Assurance</option>
          <option value="abonnement">Abonnement</option>
          <option value="fournitures">Fournitures</option>
          <option value="entretien">Entretien</option>
          <option value="communication">Communication</option>
          <option value="deplacement">Déplacement</option>
          <option value="formation">Formation</option>
          <option value="autre">Autre</option>
        </select>
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="px-3 py-1 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
        >
          <option value="all">Tous statuts</option>
          <option value="completed">Complété</option>
          <option value="pending">En attente</option>
          <option value="cancelled">Annulé</option>
        </select>
      </div>

      {/* Liste des paiements */}
      {loading ? (
        <div className="bg-white rounded-xl border border-gray-200 p-8 text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="text-gray-600 mt-4">Chargement...</p>
        </div>
      ) : payments.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 p-8 text-center">
          <FileText className="mx-auto text-gray-400 mb-4" size={64} />
          <h3 className="text-xl font-bold text-gray-900 mb-2">Aucun paiement</h3>
          <p className="text-gray-600">Commencez par ajouter un nouveau paiement divers</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Date
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Bénéficiaire
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Catégorie
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Montant
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Mode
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
                {payments.map((payment) => (
                  <tr key={payment.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2 text-sm text-gray-900">
                        <Calendar size={14} className="text-gray-400" />
                        {new Date(payment.payment_date).toLocaleDateString('fr-FR')}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm font-medium text-gray-900">{payment.beneficiary}</div>
                      {payment.reference && (
                        <div className="text-xs text-gray-500">Réf: {payment.reference}</div>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">{getCategoryLabel(payment.category)}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">
                        {formatCurrency(payment.amount, currency)}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-700">{getPaymentMethodLabel(payment.payment_method)}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {getStatusBadge(payment.status)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleEdit(payment)}
                          className="text-blue-600 hover:text-blue-900 p-1 hover:bg-blue-50 rounded"
                          title="Modifier"
                        >
                          <Edit2 size={16} />
                        </button>
                        <button
                          onClick={() => handleDelete(payment.id)}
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
