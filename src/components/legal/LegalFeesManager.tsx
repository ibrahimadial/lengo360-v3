import { useState, useEffect } from 'react';
import { Plus, DollarSign, Download, X } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useCompanyCurrency } from '../../hooks/useCompanyCurrency';

interface LegalFeesManagerProps {
  feeCategory?: 'contract' | 'litigation';
}

export default function LegalFeesManager({ feeCategory = 'contract' }: LegalFeesManagerProps) {
  const { currency } = useCompanyCurrency();
  const [fees, setFees] = useState<any[]>([]);
  const [contracts, setContracts] = useState<any[]>([]);
  const [disputes, setDisputes] = useState<any[]>([]);
  const [lawFirms, setLawFirms] = useState<any[]>([]);
  const [consultants, setConsultants] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [providerType, setProviderType] = useState<'law_firm' | 'consultant'>('law_firm');

  const getDefaultFeeType = () => {
    return feeCategory === 'litigation' ? 'court_representation' : 'consultation';
  };

  const [formData, setFormData] = useState({
    description: '',
    fee_type: getDefaultFeeType(),
    fee_category: feeCategory,
    amount: '',
    hours_worked: '',
    fee_date: new Date().toISOString().split('T')[0],
    payment_status: 'pending',
    paid_amount: '0',
    payment_date: '',
    invoice_number: '',
    contract_id: '',
    dispute_id: '',
    law_firm_id: '',
    consultant_id: '',
    notes: ''
  });

  useEffect(() => {
    fetchFees();
  }, []);

  const fetchFees = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (!profile?.company_id) return;

      const queries: Promise<any>[] = [
        supabase
          .from('legal_fees')
          .select(`
            *,
            law_firm:law_firms(name),
            consultant:legal_consultants(first_name, last_name),
            contract:contracts(reference, title),
            dispute:disputes(reference, title)
          `)
          .eq('company_id', profile.company_id)
          .eq('fee_category', feeCategory)
          .order('fee_date', { ascending: false }),
        supabase
          .from('law_firms')
          .select('id, name')
          .eq('company_id', profile.company_id)
          .order('name'),
        supabase
          .from('legal_consultants')
          .select('id, first_name, last_name')
          .eq('company_id', profile.company_id)
          .order('last_name')
      ];

      if (feeCategory === 'contract') {
        queries.push(
          supabase
            .from('contracts')
            .select('id, reference, title')
            .eq('company_id', profile.company_id)
            .order('reference')
        );
      } else {
        queries.push(
          supabase
            .from('disputes')
            .select('id, reference, title')
            .eq('company_id', profile.company_id)
            .order('reference')
        );
      }

      const results = await Promise.all(queries);
      const [feesResult, firmsResult, consultantsResult, relatedResult] = results;

      if (feesResult.error) throw feesResult.error;
      setFees(feesResult.data || []);
      setLawFirms(firmsResult.data || []);
      setConsultants(consultantsResult.data || []);

      if (feeCategory === 'contract') {
        setContracts(relatedResult.data || []);
      } else {
        setDisputes(relatedResult.data || []);
      }
    } catch (error: any) {
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Non authentifié');

      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (!profile?.company_id) throw new Error('Entreprise non trouvée');

      const feeData = {
        ...formData,
        amount: parseFloat(formData.amount),
        hours_worked: formData.hours_worked ? parseFloat(formData.hours_worked) : null,
        paid_amount: parseFloat(formData.paid_amount),
        fee_category: feeCategory,
        contract_id: feeCategory === 'contract' ? (formData.contract_id || null) : null,
        dispute_id: feeCategory === 'litigation' ? (formData.dispute_id || null) : null,
        law_firm_id: providerType === 'law_firm' ? (formData.law_firm_id || null) : null,
        consultant_id: providerType === 'consultant' ? (formData.consultant_id || null) : null,
        payment_date: formData.payment_date || null,
        company_id: profile.company_id,
        created_by: user.id
      };

      const { error } = await supabase
        .from('legal_fees')
        .insert([feeData]);

      if (error) throw error;

      setShowForm(false);
      setProviderType('law_firm');
      setFormData({
        description: '',
        fee_type: getDefaultFeeType(),
        fee_category: feeCategory,
        amount: '',
        hours_worked: '',
        fee_date: new Date().toISOString().split('T')[0],
        payment_status: 'pending',
        paid_amount: '0',
        payment_date: '',
        invoice_number: '',
        contract_id: '',
        dispute_id: '',
        law_firm_id: '',
        consultant_id: '',
        notes: ''
      });
      await fetchFees();
    } catch (error: any) {
      alert(error.message);
    }
  };

  const stats = {
    total: fees.reduce((sum, f) => sum + parseFloat(f.amount), 0),
    paid: fees.reduce((sum, f) => sum + parseFloat(f.paid_amount || 0), 0),
    pending: fees.filter(f => f.payment_status === 'pending').length
  };

  const getStatusColor = (status: string) => {
    const colors: any = {
      pending: 'bg-yellow-100 text-yellow-700',
      paid: 'bg-green-100 text-green-700',
      partially_paid: 'bg-blue-100 text-blue-700',
      overdue: 'bg-red-100 text-red-700'
    };
    return colors[status] || colors.pending;
  };

  if (loading) {
    return <div className="flex items-center justify-center h-64"><div className="text-gray-500">Chargement...</div></div>;
  }

  const title = feeCategory === 'litigation' ? 'Frais de Litige' : 'Frais Juridiques';
  const formTitle = feeCategory === 'litigation' ? 'Nouveau Frais de Litige' : 'Nouveau Frais Juridique';

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900">{title}</h2>
        <button
          onClick={() => {
            setShowForm(!showForm);
            if (!showForm) {
              setProviderType('law_firm');
            }
          }}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg flex items-center gap-2"
        >
          <Plus size={20} />
          Nouveau Frais
        </button>
      </div>

      {showForm && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-bold text-gray-900">{formTitle}</h3>
            <button
              onClick={() => {
                setShowForm(false);
                setProviderType('law_firm');
              }}
              className="p-2 hover:bg-gray-100 rounded-lg"
            >
              <X size={20} />
            </button>
          </div>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Description <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Type de frais <span className="text-red-500">*</span>
                </label>
                <select
                  required
                  value={formData.fee_type}
                  onChange={(e) => setFormData({ ...formData, fee_type: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  {feeCategory === 'contract' ? (
                    <>
                      <option value="consultation">Consultation</option>
                      <option value="contract_drafting">Rédaction de contrat</option>
                      <option value="review">Révision</option>
                      <option value="negotiation">Négociation</option>
                      <option value="notary">Frais de notaire</option>
                      <option value="registration">Enregistrement</option>
                      <option value="other">Autre</option>
                    </>
                  ) : (
                    <>
                      <option value="court_representation">Représentation en justice</option>
                      <option value="litigation_consultation">Consultation contentieuse</option>
                      <option value="defense">Frais de défense</option>
                      <option value="prosecution">Frais de poursuite</option>
                      <option value="expert_fees">Frais d'expertise</option>
                      <option value="court_fees">Frais de justice</option>
                      <option value="bailiff">Frais d'huissier</option>
                      <option value="other">Autre</option>
                    </>
                  )}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Date <span className="text-red-500">*</span>
                </label>
                <input
                  type="date"
                  required
                  value={formData.fee_date}
                  onChange={(e) => setFormData({ ...formData, fee_date: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Montant ({currency}) <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  required
                  value={formData.amount}
                  onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Heures travaillées</label>
                <input
                  type="number"
                  step="0.5"
                  value={formData.hours_worked}
                  onChange={(e) => setFormData({ ...formData, hours_worked: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="md:col-span-2">
                {feeCategory === 'contract' ? (
                  <>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Contrat lié</label>
                    <select
                      value={formData.contract_id}
                      onChange={(e) => setFormData({ ...formData, contract_id: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">Aucun</option>
                      {contracts.map(c => (
                        <option key={c.id} value={c.id}>{c.reference} - {c.title}</option>
                      ))}
                    </select>
                  </>
                ) : (
                  <>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Litige lié</label>
                    <select
                      value={formData.dispute_id}
                      onChange={(e) => setFormData({ ...formData, dispute_id: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">Aucun</option>
                      {disputes.map(d => (
                        <option key={d.id} value={d.id}>{d.reference} - {d.title}</option>
                      ))}
                    </select>
                  </>
                )}
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-3">
                  Prestataire <span className="text-red-500">*</span>
                </label>

                <div className="flex border-b border-gray-200 mb-4">
                  <button
                    type="button"
                    onClick={() => {
                      setProviderType('law_firm');
                      setFormData({ ...formData, consultant_id: '' });
                    }}
                    className={`flex-1 py-2 px-4 text-sm font-medium transition-colors ${
                      providerType === 'law_firm'
                        ? 'text-blue-600 border-b-2 border-blue-600'
                        : 'text-gray-500 hover:text-gray-700'
                    }`}
                  >
                    Cabinet juridique
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProviderType('consultant');
                      setFormData({ ...formData, law_firm_id: '' });
                    }}
                    className={`flex-1 py-2 px-4 text-sm font-medium transition-colors ${
                      providerType === 'consultant'
                        ? 'text-blue-600 border-b-2 border-blue-600'
                        : 'text-gray-500 hover:text-gray-700'
                    }`}
                  >
                    Consultant juridique
                  </button>
                </div>

                {providerType === 'law_firm' ? (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Sélectionner un cabinet juridique <span className="text-red-500">*</span>
                    </label>
                    <select
                      required
                      value={formData.law_firm_id}
                      onChange={(e) => setFormData({ ...formData, law_firm_id: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">-- Choisir un cabinet --</option>
                      {lawFirms.map(f => (
                        <option key={f.id} value={f.id}>{f.name}</option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Sélectionner un consultant <span className="text-red-500">*</span>
                    </label>
                    <select
                      required
                      value={formData.consultant_id}
                      onChange={(e) => setFormData({ ...formData, consultant_id: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">-- Choisir un consultant --</option>
                      {consultants.map(c => (
                        <option key={c.id} value={c.id}>{c.first_name} {c.last_name}</option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Statut de paiement</label>
                <select
                  value={formData.payment_status}
                  onChange={(e) => setFormData({ ...formData, payment_status: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="pending">En attente</option>
                  <option value="paid">Payé</option>
                  <option value="partially_paid">Partiellement payé</option>
                  <option value="overdue">En retard</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Montant payé ({currency})</label>
                <input
                  type="number"
                  value={formData.paid_amount}
                  onChange={(e) => setFormData({ ...formData, paid_amount: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Date de paiement</label>
                <input
                  type="date"
                  value={formData.payment_date}
                  onChange={(e) => setFormData({ ...formData, payment_date: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Numéro de facture</label>
                <input
                  type="text"
                  value={formData.invoice_number}
                  onChange={(e) => setFormData({ ...formData, invoice_number: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
              <textarea
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="flex gap-4">
              <button
                type="submit"
                className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium"
              >
                Enregistrer
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowForm(false);
                  setProviderType('law_firm');
                }}
                className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
              >
                Annuler
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl p-6 text-white">
          <DollarSign size={24} className="mb-2" />
          <p className="text-2xl font-bold">{stats.total.toLocaleString('fr-FR')} {currency}</p>
          <p className="text-white/90">Total Frais</p>
        </div>
        <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-xl p-6 text-white">
          <DollarSign size={24} className="mb-2" />
          <p className="text-2xl font-bold">{stats.paid.toLocaleString('fr-FR')} {currency}</p>
          <p className="text-white/90">Payé</p>
        </div>
        <div className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl p-6 text-white">
          <DollarSign size={24} className="mb-2" />
          <p className="text-2xl font-bold">{stats.pending}</p>
          <p className="text-white/90">En Attente</p>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Description</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Montant</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Statut</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {fees.map((fee) => (
                <tr key={fee.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 text-sm text-gray-900">
                    {new Date(fee.fee_date).toLocaleDateString('fr-FR')}
                  </td>
                  <td className="px-6 py-4">
                    <div className="text-sm font-medium text-gray-900">{fee.description}</div>
                    {fee.contract && (
                      <div className="text-xs text-gray-500">Contrat: {fee.contract.title}</div>
                    )}
                    {fee.dispute && (
                      <div className="text-xs text-gray-500">Litige: {fee.dispute.title}</div>
                    )}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-600">{fee.fee_type}</td>
                  <td className="px-6 py-4 text-sm font-semibold text-gray-900">
                    {parseFloat(fee.amount).toLocaleString('fr-FR')} {fee.currency}
                  </td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-1 text-xs rounded-full ${getStatusColor(fee.payment_status)}`}>
                      {fee.payment_status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
