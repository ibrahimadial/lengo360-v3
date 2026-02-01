import { useState, useEffect } from 'react';
import { Banknote, Calendar, CreditCard, DollarSign, Download, Edit2, Eye, File, FileText, Filter, Image, Plus, Trash2, TrendingUp, Upload, X } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useCompanyCurrency } from '../../hooks/useCompanyCurrency';
import { formatCurrency } from '../../utils/formatCurrency';
import { useAuth } from '../../contexts/AuthContext';

interface Bank {
  id: string;
  bank_name: string;
  account_number: string;
}

interface DepositSlip {
  id: string;
  company_id: string;
  deposit_date: string;
  bank_id: string;
  reference: string;
  cash_amount: number;
  check_amount: number;
  total_amount: number;
  description: string;
  image_url: string | null;
  created_at: string;
}

export default function DepositSlips() {
  const { user } = useAuth();
  const { currency } = useCompanyCurrency();
  const [showForm, setShowForm] = useState(false);
  const [banks, setBanks] = useState<Bank[]>([]);
  const [depositSlips, setDepositSlips] = useState<DepositSlip[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploadedImage, setUploadedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [filterBank, setFilterBank] = useState<string>('all');
  const [filterDateStart, setFilterDateStart] = useState<string>('');
  const [filterDateEnd, setFilterDateEnd] = useState<string>('');
  const [viewImageModal, setViewImageModal] = useState<string | null>(null);
  const [imageLoading, setImageLoading] = useState(false);
  const [imageError, setImageError] = useState(false);
  const [formData, setFormData] = useState({
    date: new Date().toISOString().split('T')[0],
    bank: '',
    reference: '',
    type: 'checks', // 'checks' ou 'cash'
    amount: '',
    description: ''
  });

  useEffect(() => {
    fetchData();
  }, [user]);

  useEffect(() => {
    if (banks.length > 0) {
      fetchData();
    }
  }, [filterBank, filterDateStart, filterDateEnd]);

  const fetchData = async () => {
    try {
      if (!user) return;

      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (!profile?.company_id) return;

      const [banksResult, slipsResult] = await Promise.all([
        supabase
          .from('banks')
          .select('id, bank_name, account_number')
          .eq('company_id', profile.company_id)
          .eq('is_active', true),
        (async () => {
          let query = supabase
            .from('deposit_slips')
            .select('*')
            .eq('company_id', profile.company_id);

          if (filterBank !== 'all') {
            query = query.eq('bank_id', filterBank);
          }

          if (filterDateStart) {
            query = query.gte('deposit_date', filterDateStart);
          }

          if (filterDateEnd) {
            query = query.lte('deposit_date', filterDateEnd);
          }

          return query.order('deposit_date', { ascending: false });
        })()
      ]);

      if (banksResult.data) setBanks(banksResult.data);
      if (slipsResult.data) setDepositSlips(slipsResult.data);
    } catch (error) {
          } finally {
      setLoading(false);
    }
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.type.startsWith('image/')) {
        alert('Veuillez sélectionner une image valide');
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        alert('La taille de l\'image ne doit pas dépasser 5 MB');
        return;
      }
      setUploadedImage(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const removeImage = () => {
    setUploadedImage(null);
    setImagePreview(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      if (!user) return;

      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (!profile?.company_id) {
        alert('Vous devez avoir une entreprise associée à votre compte');
        return;
      }

      let imageUrl = imagePreview;

      if (uploadedImage) {
        const fileExt = uploadedImage.name.split('.').pop();
        const fileName = `${profile.company_id}/${Date.now()}.${fileExt}`;

        const { error: uploadError } = await supabase.storage
          .from('deposit-slips')
          .upload(fileName, uploadedImage);

        if (uploadError) {
          alert('Erreur lors du téléchargement de l\'image');
          return;
        }

        const { data: { publicUrl } } = supabase.storage
          .from('deposit-slips')
          .getPublicUrl(fileName);

        imageUrl = publicUrl;
      }

      const amount = parseFloat(formData.amount) || 0;

      // Validation
      if (!formData.bank) {
        alert('Veuillez sélectionner une banque');
        return;
      }
      if (!formData.reference) {
        alert('Veuillez saisir le numéro de bordereau');
        return;
      }
      if (amount <= 0) {
        alert('Le montant doit être supérieur à 0');
        return;
      }

      const slipData = {
        company_id: profile.company_id,
        deposit_date: formData.date,
        bank_id: formData.bank,
        reference: formData.reference,
        cash_amount: formData.type === 'cash' ? amount : 0,
        check_amount: formData.type === 'checks' ? amount : 0,
        description: formData.description,
        image_url: imageUrl
      };

      if (editingId) {
        const { error } = await supabase
          .from('deposit_slips')
          .update(slipData)
          .eq('id', editingId);

        if (error) {
          console.error('Erreur de mise à jour:', error);
          alert('Erreur lors de la mise à jour: ' + error.message);
          return;
        }
        alert('Bordereau modifié avec succès');
      } else {
        const { error } = await supabase
          .from('deposit_slips')
          .insert([slipData]);

        if (error) {
          console.error('Erreur d\'insertion:', error);
          alert('Erreur lors de l\'enregistrement: ' + error.message);
          return;
        }
        alert('Bordereau enregistré avec succès');
      }

      resetForm();
      await fetchData();
    } catch (error) {
      console.error('Erreur générale:', error);
      alert('Erreur lors de l\'enregistrement du bordereau: ' + (error as Error).message);
    }
  };

  const handleEdit = (slip: DepositSlip) => {
    const type = slip.check_amount > 0 ? 'checks' : 'cash';
    const amount = slip.check_amount > 0 ? slip.check_amount : slip.cash_amount;

    setFormData({
      date: slip.deposit_date,
      bank: slip.bank_id,
      reference: slip.reference,
      type: type,
      amount: amount.toString(),
      description: slip.description || ''
    });
    if (slip.image_url) {
      setImagePreview(slip.image_url);
    }
    setEditingId(slip.id);
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer ce bordereau ?')) return;

    try {
      const { error } = await supabase
        .from('deposit_slips')
        .delete()
        .eq('id', id);

      if (error) throw error;
      alert('Bordereau supprimé avec succès');
      await fetchData();
    } catch (error) {
            alert('Erreur lors de la suppression');
    }
  };

  const resetForm = () => {
    setFormData({
      date: new Date().toISOString().split('T')[0],
      bank: '',
      reference: '',
      type: 'checks',
      amount: '',
      description: ''
    });
    setUploadedImage(null);
    setImagePreview(null);
    setEditingId(null);
    setShowForm(false);
  };

  const getBankName = (bankId: string) => {
    const bank = banks.find(b => b.id === bankId);
    return bank ? bank.bank_name : 'N/A';
  };

  const total = parseFloat(formData.amount) || 0;

  // Calculer les statistiques
  // Initialiser avec toutes les banques actives à 0
  const bankStats: Record<string, number> = {};
  banks.forEach(bank => {
    bankStats[bank.bank_name] = 0;
  });

  // Ajouter les montants des bordereaux existants
  depositSlips.forEach(slip => {
    const bankName = getBankName(slip.bank_id);
    if (bankName !== 'N/A') {
      bankStats[bankName] = (bankStats[bankName] || 0) + slip.total_amount;
    }
  });

  const stats = {
    totalSlips: depositSlips.length,
    totalAmount: depositSlips.reduce((sum, slip) => sum + slip.total_amount, 0),
    totalCash: depositSlips.reduce((sum, slip) => sum + slip.cash_amount, 0),
    totalChecks: depositSlips.reduce((sum, slip) => sum + slip.check_amount, 0),
    byBank: bankStats,
    banksWithDeposits: Object.values(bankStats).filter(amount => amount > 0).length
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Bordereaux de remise</h2>
          <p className="text-gray-600 mt-1">Gestion des remises bancaires</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
        >
          <Plus size={20} />
          Nouveau bordereau
        </button>
      </div>

      {/* Statistiques */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-2">
            <TrendingUp className="text-blue-500" size={24} />
            <span className="text-xs text-gray-500">Total</span>
          </div>
          <div className="text-2xl font-bold text-blue-600">{formatCurrency(stats.totalAmount, currency)}</div>
          <div className="text-xs text-gray-500 mt-1">{stats.totalSlips} bordereaux</div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-2">
            <Banknote className="text-green-500" size={24} />
            <span className="text-xs text-gray-500">Espèces</span>
          </div>
          <div className="text-2xl font-bold text-green-600">{formatCurrency(stats.totalCash, currency)}</div>
          <div className="text-xs text-gray-500 mt-1">Total espèces</div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-2">
            <CreditCard className="text-orange-500" size={24} />
            <span className="text-xs text-gray-500">Chèques</span>
          </div>
          <div className="text-2xl font-bold text-orange-600">{formatCurrency(stats.totalChecks, currency)}</div>
          <div className="text-xs text-gray-500 mt-1">Total chèques</div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-2">
            <DollarSign className="text-purple-500" size={24} />
            <span className="text-xs text-gray-500">Banques</span>
          </div>
          <div className="text-2xl font-bold text-purple-600">{stats.banksWithDeposits}/{banks.length}</div>
          <div className="text-xs text-gray-500 mt-1">Avec dépôts / Total</div>
        </div>
      </div>

      {/* Répartition par banque */}
      {banks.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
            Répartition par banque
            <span className="text-xs text-gray-500 font-normal">
              (Toutes vos banques actives)
            </span>
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {Object.entries(stats.byBank)
              .sort(([, a], [, b]) => b - a)
              .map(([bank, amount]) => (
                <div
                  key={bank}
                  className={`text-center p-4 rounded-lg border-2 transition-all ${
                    amount > 0
                      ? 'border-blue-200 bg-blue-50'
                      : 'border-gray-200 bg-gray-50'
                  }`}
                >
                  <div className={`text-xl font-bold ${amount > 0 ? 'text-blue-600' : 'text-gray-400'}`}>
                    {formatCurrency(amount, currency)}
                  </div>
                  <div className="text-sm text-gray-600 mt-1">{bank}</div>
                  {amount === 0 ? (
                    <div className="text-xs text-gray-400 mt-1">Aucun dépôt</div>
                  ) : stats.totalAmount > 0 ? (
                    <div className="text-xs text-gray-500 mt-1">
                      {((amount / stats.totalAmount) * 100).toFixed(1)}%
                    </div>
                  ) : null}
                </div>
              ))}
          </div>
        </div>
      )}

      {showForm && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            {editingId ? 'Modifier le bordereau' : 'Nouveau bordereau de remise'}
          </h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Date</label>
                <input
                  type="date"
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Banque</label>
                <select
                  value={formData.bank}
                  onChange={(e) => setFormData({ ...formData, bank: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  required
                >
                  <option value="">Sélectionner une banque</option>
                  {banks.map((bank) => (
                    <option key={bank.id} value={bank.id}>
                      {bank.bank_name} - {bank.account_number}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Type de remise</label>
                <select
                  value={formData.type}
                  onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  required
                >
                  <option value="checks">Chèques ({currency})</option>
                  <option value="cash">Espèces ({currency})</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">N° bordereau</label>
                <input
                  type="text"
                  value={formData.reference}
                  onChange={(e) => setFormData({ ...formData, reference: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Montant ({formData.type === 'checks' ? 'Chèques' : 'Espèces'} - {currency})
                </label>
                <input
                  type="number"
                  value={formData.amount}
                  onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  step="0.01"
                  min="0"
                  required
                  placeholder="0.00"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Total ({currency})</label>
                <input
                  type="text"
                  value={formatCurrency(total, currency)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 font-semibold text-blue-600"
                  readOnly
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Observation</label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                rows={2}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Image du bordereau (optionnel)
              </label>

              {!imagePreview ? (
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-blue-400 transition-colors">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageChange}
                    className="hidden"
                    id="bordereau-image"
                  />
                  <label htmlFor="bordereau-image" className="cursor-pointer">
                    <Upload className="mx-auto text-gray-400 mb-2" size={32} />
                    <p className="text-sm text-gray-600 mb-1">
                      Cliquez pour télécharger une image
                    </p>
                    <p className="text-xs text-gray-500">
                      PNG, JPG jusqu'à 5 MB
                    </p>
                  </label>
                </div>
              ) : (
                <div className="relative border-2 border-gray-300 rounded-lg p-4">
                  <button
                    type="button"
                    onClick={removeImage}
                    className="absolute top-2 right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600 transition-colors z-10"
                  >
                    <X size={16} />
                  </button>
                  <img
                    src={imagePreview}
                    alt="Aperçu du bordereau"
                    className="w-full h-64 object-contain rounded"
                  />
                  <p className="text-sm text-gray-600 mt-2 text-center">
                    {uploadedImage?.name}
                  </p>
                </div>
              )}
            </div>

            <div className="flex gap-3 justify-end">
              <button
                type="button"
                onClick={resetForm}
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
          value={filterBank}
          onChange={(e) => setFilterBank(e.target.value)}
          className="px-3 py-1 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
        >
          <option value="all">Toutes les banques</option>
          {banks.map(bank => (
            <option key={bank.id} value={bank.id}>{bank.bank_name}</option>
          ))}
        </select>
        <div className="flex items-center gap-2">
          <input
            type="date"
            value={filterDateStart}
            onChange={(e) => setFilterDateStart(e.target.value)}
            className="px-3 py-1 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
            placeholder="Date début"
          />
          <span className="text-gray-500">-</span>
          <input
            type="date"
            value={filterDateEnd}
            onChange={(e) => setFilterDateEnd(e.target.value)}
            className="px-3 py-1 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
            placeholder="Date fin"
          />
        </div>
        {(filterBank !== 'all' || filterDateStart || filterDateEnd) && (
          <button
            onClick={() => {
              setFilterBank('all');
              setFilterDateStart('');
              setFilterDateEnd('');
            }}
            className="px-3 py-1 text-sm text-blue-600 hover:text-blue-700"
          >
            Réinitialiser
          </button>
        )}
      </div>

      {/* Liste des bordereaux */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {depositSlips.length === 0 ? (
          <div className="p-8 text-center">
            <FileText className="mx-auto text-gray-400 mb-4" size={64} />
            <h3 className="text-xl font-bold text-gray-900 mb-2">Aucun bordereau</h3>
            <p className="text-gray-600">Commencez par créer un nouveau bordereau de remise</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Référence</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Banque</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Espèces</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Chèques</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Total</th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Image</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Description</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {depositSlips.map((slip) => (
                  <tr key={slip.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2 text-sm text-gray-900">
                        <Calendar size={14} className="text-gray-400" />
                        {new Date(slip.deposit_date).toLocaleDateString('fr-FR')}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <Eye size={16} className="text-gray-400" />
                        <span className="text-sm font-medium text-gray-900">{slip.reference}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="text-sm text-gray-900">{getBankName(slip.bank_id)}</span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right">
                      <div className="text-sm text-green-600 font-medium">
                        {formatCurrency(slip.cash_amount, currency)}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right">
                      <div className="text-sm text-orange-600 font-medium">
                        {formatCurrency(slip.check_amount, currency)}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right">
                      <div className="text-sm font-bold text-gray-900">
                        {formatCurrency(slip.total_amount, currency)}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-center">
                      {slip.image_url ? (
                        <button
                          onClick={() => {
                            setViewImageModal(slip.image_url);
                            setImageLoading(true);
                            setImageError(false);
                          }}
                          className="inline-flex items-center gap-1 text-blue-600 hover:text-blue-700 text-xs"
                        >
                          <Image size={16} />
                          Voir
                        </button>
                      ) : (
                        <span className="text-xs text-gray-400">-</span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-600 max-w-xs truncate">
                        {slip.description || '-'}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleEdit(slip)}
                          className="text-blue-600 hover:text-blue-900 p-1 hover:bg-blue-50 rounded"
                          title="Modifier"
                        >
                          <Edit2 size={16} />
                        </button>
                        <button
                          onClick={() => handleDelete(slip.id)}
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
        )}
      </div>

      {/* Modal pour afficher l'image */}
      {viewImageModal && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
          onClick={() => {
            setViewImageModal(null);
            setImageLoading(false);
            setImageError(false);
          }}
        >
          <div
            className="bg-white rounded-xl max-w-4xl w-full max-h-[90vh] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center p-4 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900">Image du bordereau</h3>
              <button
                onClick={() => {
                  setViewImageModal(null);
                  setImageLoading(false);
                  setImageError(false);
                }}
                className="text-gray-500 hover:text-gray-700 p-1 hover:bg-gray-100 rounded"
              >
                <X size={20} />
              </button>
            </div>
            <div className="p-4 overflow-auto max-h-[calc(90vh-220px)] flex items-center justify-center bg-gray-50 min-h-[400px]">
              {imageLoading && !imageError && (
                <div className="flex flex-col items-center gap-3">
                  <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                  <p className="text-sm text-gray-600">Chargement de l'image...</p>
                </div>
              )}
              {imageError && (
                <div className="flex flex-col items-center gap-3 p-8">
                  <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center">
                    <X size={40} className="text-red-600" />
                  </div>
                  <p className="text-lg font-medium text-gray-900">Impossible de charger l'image</p>
                  <p className="text-sm text-gray-600 text-center max-w-md">
                    L'image n'a pas pu être chargée. Veuillez vérifier votre connexion ou essayer de l'ouvrir dans un nouvel onglet.
                  </p>
                  <a
                    href={viewImageModal}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
                  >
                    <Eye size={16} />
                    Ouvrir dans un nouvel onglet
                  </a>
                </div>
              )}
              <img
                src={viewImageModal}
                alt="Bordereau de remise"
                className={`max-w-full h-auto rounded-lg shadow-lg ${imageLoading || imageError ? 'hidden' : ''}`}
                onLoad={() => {
                  setImageLoading(false);
                  setImageError(false);
                }}
                onError={() => {
                  console.error('Erreur de chargement de l\'image:', viewImageModal);
                  setImageLoading(false);
                  setImageError(true);
                }}
              />
            </div>
            <div className="flex flex-col gap-2 p-4 border-t border-gray-200">
              <div className="text-xs text-gray-500 break-all mb-2">
                <strong>URL:</strong> {viewImageModal}
              </div>
              <div className="flex justify-between items-center gap-2">
                <a
                  href={viewImageModal}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 text-sm text-gray-600 hover:text-gray-800 flex items-center gap-2"
                >
                  <Eye size={16} />
                  Ouvrir dans un nouvel onglet
                </a>
                <div className="flex gap-2">
                  <a
                    href={viewImageModal}
                    download
                    className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 flex items-center gap-2"
                  >
                    <Download size={16} />
                    Télécharger
                  </a>
                  <button
                    onClick={() => {
                      setViewImageModal(null);
                      setImageLoading(false);
                      setImageError(false);
                    }}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                  >
                    Fermer
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
