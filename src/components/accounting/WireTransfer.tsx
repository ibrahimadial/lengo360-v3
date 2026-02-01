import { useState, useEffect } from 'react';
import { Plus, Send, FileText, Clock, CheckCircle, XCircle, Eye, Trash2, Filter, Download, Building2 } from 'lucide-react';
import { useCompanyCurrency } from '../../hooks/useCompanyCurrency';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { formatCurrency } from '../../utils/formatCurrency';

interface Bank {
  id: string;
  bank_name: string;
  account_number: string;
  currency: string;
}

interface WireTransfer {
  id: string;
  beneficiary_name: string;
  beneficiary_bank: string;
  beneficiary_account: string;
  from_bank_id: string;
  amount: number;
  currency: string;
  transfer_date: string;
  reference_number: string;
  description: string;
  status: 'pending' | 'completed' | 'cancelled';
  created_at: string;
  banks?: {
    bank_name: string;
    account_number: string;
  };
  profiles?: {
    first_name: string;
    last_name: string;
  };
}

export default function WireTransfer() {
  const { currency } = useCompanyCurrency();
  const { profile } = useAuth();
  const [showForm, setShowForm] = useState(false);
  const [showDetails, setShowDetails] = useState<string | null>(null);
  const [banks, setBanks] = useState<Bank[]>([]);
  const [transfers, setTransfers] = useState<WireTransfer[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [formData, setFormData] = useState({
    transfer_date: new Date().toISOString().split('T')[0],
    beneficiary_name: '',
    beneficiary_bank: '',
    beneficiary_account: '',
    from_bank_id: '',
    amount: '',
    reference_number: '',
    description: '',
    status: 'pending' as 'pending' | 'completed'
  });

  useEffect(() => {
    loadData();
  }, [profile?.company_id]);

  const loadData = async () => {
    if (!profile?.company_id) {
      setLoading(false);
      return;
    }

    try {
      const [banksRes, transfersRes] = await Promise.all([
        supabase
          .from('banks')
          .select('*')
          .eq('company_id', profile.company_id)
          .order('bank_name'),
        supabase
          .from('wire_transfers')
          .select(`
            *,
            banks(bank_name, account_number),
            profiles(first_name, last_name)
          `)
          .eq('company_id', profile.company_id)
          .order('transfer_date', { ascending: false })
      ]);

      if (banksRes.error) {
              } else {
        setBanks(banksRes.data || []);
      }

      if (transfersRes.error) {
              } else {
        setTransfers(transfersRes.data || []);
      }
    } catch (error) {
          } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile?.company_id) return;

    try {
      const { error } = await supabase
        .from('wire_transfers')
        .insert({
          company_id: profile.company_id,
          beneficiary_name: formData.beneficiary_name,
          beneficiary_bank: formData.beneficiary_bank,
          beneficiary_account: formData.beneficiary_account,
          from_bank_id: formData.from_bank_id,
          amount: parseFloat(formData.amount),
          currency: currency,
          transfer_date: formData.transfer_date,
          reference_number: formData.reference_number || null,
          description: formData.description,
          status: formData.status,
          created_by: profile.id
        });

      if (error) throw error;

      setFormData({
        transfer_date: new Date().toISOString().split('T')[0],
        beneficiary_name: '',
        beneficiary_bank: '',
        beneficiary_account: '',
        from_bank_id: '',
        amount: '',
        reference_number: '',
        description: '',
        status: 'pending'
      });
      setShowForm(false);
      loadData();
    } catch (error) {
            alert('Erreur lors de la création du virement');
    }
  };

  const handleUpdateStatus = async (id: string, status: 'completed' | 'cancelled') => {
    try {
      const { error } = await supabase
        .from('wire_transfers')
        .update({ status })
        .eq('id', id);

      if (error) throw error;
      loadData();
    } catch (error) {
            alert('Erreur lors de la mise à jour du statut');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer ce virement ?')) return;

    try {
      const { error } = await supabase
        .from('wire_transfers')
        .delete()
        .eq('id', id);

      if (error) throw error;
      loadData();
    } catch (error) {
            alert('Erreur lors de la suppression');
    }
  };

  const getStatusBadge = (status: string) => {
    const badges = {
      pending: { color: 'bg-yellow-100 text-yellow-800', icon: Clock, label: 'En attente' },
      completed: { color: 'bg-green-100 text-green-800', icon: CheckCircle, label: 'Effectué' },
      cancelled: { color: 'bg-red-100 text-red-800', icon: XCircle, label: 'Annulé' }
    };
    const badge = badges[status as keyof typeof badges] || badges.pending;
    const Icon = badge.icon;
    return (
      <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-sm font-medium ${badge.color}`}>
        <Icon size={14} />
        {badge.label}
      </span>
    );
  };

  const filteredTransfers = transfers.filter(t =>
    filterStatus === 'all' || t.status === filterStatus
  );

  const stats = {
    total: transfers.reduce((sum, t) => t.status !== 'cancelled' ? sum + parseFloat(t.amount.toString()) : sum, 0),
    pending: transfers.filter(t => t.status === 'pending').length,
    completed: transfers.filter(t => t.status === 'completed').length
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Paiement par virement</h2>
          <p className="text-gray-600 mt-1">Gestion des virements bancaires sortants</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
        >
          <Plus size={20} />
          Nouveau virement
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-600">Total virements</span>
            <FileText className="text-blue-600" size={24} />
          </div>
          <p className="text-2xl font-bold text-gray-900">{formatCurrency(stats.total, currency)}</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-600">En attente</span>
            <Clock className="text-yellow-600" size={24} />
          </div>
          <p className="text-2xl font-bold text-gray-900">{stats.pending}</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-600">Effectués</span>
            <CheckCircle className="text-green-600" size={24} />
          </div>
          <p className="text-2xl font-bold text-gray-900">{stats.completed}</p>
        </div>
      </div>

      {showForm && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Nouveau virement</h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Date du virement</label>
                <input
                  type="date"
                  value={formData.transfer_date}
                  onChange={(e) => setFormData({ ...formData, transfer_date: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Banque émettrice <span className="text-red-500">*</span>
                </label>
                <select
                  value={formData.from_bank_id}
                  onChange={(e) => setFormData({ ...formData, from_bank_id: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  required
                >
                  <option value="">Sélectionner une banque</option>
                  {banks.map(bank => (
                    <option key={bank.id} value={bank.id}>
                      {bank.bank_name} - {bank.account_number}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Nom du bénéficiaire <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.beneficiary_name}
                  onChange={(e) => setFormData({ ...formData, beneficiary_name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="Nom complet du bénéficiaire"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Banque du bénéficiaire <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.beneficiary_bank}
                  onChange={(e) => setFormData({ ...formData, beneficiary_bank: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="Ex: UBA, Ecobank..."
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  N° de compte bénéficiaire <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.beneficiary_account}
                  onChange={(e) => setFormData({ ...formData, beneficiary_account: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="Numéro de compte"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Montant ({currency}) <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={formData.amount}
                  onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="0.00"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Référence</label>
                <input
                  type="text"
                  value={formData.reference_number}
                  onChange={(e) => setFormData({ ...formData, reference_number: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="Optionnel"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Statut <span className="text-red-500">*</span>
                </label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value as 'pending' | 'completed' })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  required
                >
                  <option value="pending">En attente</option>
                  <option value="completed">Effectué</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Motif du virement <span className="text-red-500">*</span>
              </label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                rows={3}
                placeholder="Décrivez le motif du virement..."
                required
              />
            </div>
            <div className="flex gap-3 justify-end">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Annuler
              </button>
              <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 flex items-center gap-2">
                <Send size={20} />
                Enregistrer le virement
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="bg-white rounded-xl border border-gray-200">
        <div className="p-4 border-b border-gray-200 flex items-center justify-between">
          <h3 className="font-semibold text-gray-900">Liste des virements</h3>
          <div className="flex items-center gap-2">
            <Filter size={18} className="text-gray-400" />
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm"
            >
              <option value="all">Tous les statuts</option>
              <option value="pending">En attente</option>
              <option value="completed">Effectués</option>
              <option value="cancelled">Annulés</option>
            </select>
          </div>
        </div>

        {filteredTransfers.length === 0 ? (
          <div className="p-8 text-center">
            <FileText className="mx-auto text-gray-400 mb-4" size={64} />
            <h3 className="text-xl font-bold text-gray-900 mb-2">Aucun virement</h3>
            <p className="text-gray-600">Créez votre premier virement bancaire</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="text-left px-4 py-3 text-sm font-medium text-gray-700">Date</th>
                  <th className="text-left px-4 py-3 text-sm font-medium text-gray-700">Bénéficiaire</th>
                  <th className="text-left px-4 py-3 text-sm font-medium text-gray-700">Banque émettrice</th>
                  <th className="text-right px-4 py-3 text-sm font-medium text-gray-700">Montant</th>
                  <th className="text-center px-4 py-3 text-sm font-medium text-gray-700">Statut</th>
                  <th className="text-center px-4 py-3 text-sm font-medium text-gray-700">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {filteredTransfers.map((transfer) => (
                  <tr key={transfer.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-sm text-gray-900">
                      {new Date(transfer.transfer_date).toLocaleDateString('fr-FR')}
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-sm font-medium text-gray-900">{transfer.beneficiary_name}</div>
                      <div className="text-xs text-gray-500">{transfer.beneficiary_bank}</div>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600">
                      <div className="flex items-center gap-2">
                        <Building2 size={16} className="text-gray-400" />
                        {transfer.banks?.bank_name}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm font-semibold text-gray-900 text-right">
                      {formatCurrency(transfer.amount, transfer.currency)}
                    </td>
                    <td className="px-4 py-3 text-center">
                      {getStatusBadge(transfer.status)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => setShowDetails(showDetails === transfer.id ? null : transfer.id)}
                          className="p-1 text-blue-600 hover:bg-blue-50 rounded"
                          title="Voir détails"
                        >
                          <Eye size={18} />
                        </button>
                        {transfer.status === 'pending' && (
                          <>
                            <button
                              onClick={() => handleUpdateStatus(transfer.id, 'completed')}
                              className="p-1 text-green-600 hover:bg-green-50 rounded"
                              title="Marquer comme effectué"
                            >
                              <CheckCircle size={18} />
                            </button>
                            <button
                              onClick={() => handleUpdateStatus(transfer.id, 'cancelled')}
                              className="p-1 text-red-600 hover:bg-red-50 rounded"
                              title="Annuler"
                            >
                              <XCircle size={18} />
                            </button>
                          </>
                        )}
                        <button
                          onClick={() => handleDelete(transfer.id)}
                          className="p-1 text-red-600 hover:bg-red-50 rounded"
                          title="Supprimer"
                        >
                          <Trash2 size={18} />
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

      {showDetails && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            {(() => {
              const transfer = transfers.find(t => t.id === showDetails);
              if (!transfer) return null;
              return (
                <>
                  <div className="p-6 border-b border-gray-200">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xl font-bold text-gray-900">Détails du virement</h3>
                      <button
                        onClick={() => setShowDetails(null)}
                        className="text-gray-400 hover:text-gray-600"
                      >
                        <XCircle size={24} />
                      </button>
                    </div>
                  </div>
                  <div className="p-6 space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="text-sm text-gray-600">Date</label>
                        <p className="font-medium text-gray-900">
                          {new Date(transfer.transfer_date).toLocaleDateString('fr-FR')}
                        </p>
                      </div>
                      <div>
                        <label className="text-sm text-gray-600">Statut</label>
                        <div className="mt-1">{getStatusBadge(transfer.status)}</div>
                      </div>
                      <div>
                        <label className="text-sm text-gray-600">Référence</label>
                        <p className="font-medium text-gray-900">
                          {transfer.reference_number || '-'}
                        </p>
                      </div>
                      <div>
                        <label className="text-sm text-gray-600">Montant</label>
                        <p className="font-bold text-xl text-gray-900">
                          {formatCurrency(transfer.amount, transfer.currency)}
                        </p>
                      </div>
                    </div>

                    <div className="border-t pt-4">
                      <h4 className="font-semibold text-gray-900 mb-3">Banque émettrice</h4>
                      <div className="bg-gray-50 rounded-lg p-4">
                        <p className="font-medium text-gray-900">{transfer.banks?.bank_name}</p>
                        <p className="text-sm text-gray-600">{transfer.banks?.account_number}</p>
                      </div>
                    </div>

                    <div className="border-t pt-4">
                      <h4 className="font-semibold text-gray-900 mb-3">Bénéficiaire</h4>
                      <div className="bg-gray-50 rounded-lg p-4 space-y-2">
                        <div>
                          <label className="text-sm text-gray-600">Nom</label>
                          <p className="font-medium text-gray-900">{transfer.beneficiary_name}</p>
                        </div>
                        <div>
                          <label className="text-sm text-gray-600">Banque</label>
                          <p className="text-gray-900">{transfer.beneficiary_bank}</p>
                        </div>
                        <div>
                          <label className="text-sm text-gray-600">N° de compte</label>
                          <p className="font-mono text-gray-900">{transfer.beneficiary_account}</p>
                        </div>
                      </div>
                    </div>

                    <div className="border-t pt-4">
                      <label className="text-sm text-gray-600">Motif</label>
                      <p className="text-gray-900 mt-1">{transfer.description}</p>
                    </div>

                    <div className="border-t pt-4 text-sm text-gray-500">
                      <p>Créé le {new Date(transfer.created_at).toLocaleString('fr-FR')}</p>
                      {transfer.profiles && (
                        <p>Par {transfer.profiles.first_name} {transfer.profiles.last_name}</p>
                      )}
                    </div>
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
}
