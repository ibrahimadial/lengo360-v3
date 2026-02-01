import { useState, useEffect } from 'react';
import { Search, Building2, User, Mail, Phone, Edit2, Trash2, TrendingUp, Calendar, DollarSign, CheckCircle } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { useCompanyCurrency } from '../../hooks/useCompanyCurrency';

interface ProspectListProps {
  onEdit: (prospect: any) => void;
  refreshTrigger: number;
}

export default function ProspectList({ onEdit, refreshTrigger }: ProspectListProps) {
  const { currency } = useCompanyCurrency();
  const { user } = useAuth();
  const [prospects, setProspects] = useState<any[]>([]);
  const [filteredProspects, setFilteredProspects] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterSource, setFilterSource] = useState('all');
  const [filterProbability, setFilterProbability] = useState('all');

  useEffect(() => {
    fetchProspects();
  }, [user, refreshTrigger]);

  useEffect(() => {
    filterProspectsList();
  }, [searchTerm, filterSource, filterProbability, prospects]);

  const fetchProspects = async () => {
    try {
      setLoading(true);

      const { data: profileData } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user?.id)
        .maybeSingle();

      if (profileData?.company_id) {
        const { data, error } = await supabase
          .from('customers')
          .select('*')
          .eq('company_id', profileData.company_id)
          .in('third_party_nature', ['prospect', 'client_prospect'])
          .order('created_at', { ascending: false });

        if (error) throw error;
        setProspects(data || []);
      }
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  const filterProspectsList = () => {
    let filtered = [...prospects];

    if (searchTerm) {
      filtered = filtered.filter(prospect =>
        prospect.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        prospect.company_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        prospect.email.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (filterSource !== 'all') {
      filtered = filtered.filter(prospect => prospect.source === filterSource);
    }

    if (filterProbability !== 'all') {
      filtered = filtered.filter(prospect => {
        const prob = parseInt(prospect.probability || '50');
        if (filterProbability === 'low') return prob < 40;
        if (filterProbability === 'medium') return prob >= 40 && prob < 70;
        if (filterProbability === 'high') return prob >= 70;
        return true;
      });
    }

    setFilteredProspects(filtered);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer ce prospect ?')) return;

    try {
      const { error } = await supabase
        .from('customers')
        .delete()
        .eq('id', id);

      if (error) throw error;
      fetchProspects();
    } catch (error) {
      alert('Erreur lors de la suppression du prospect');
    }
  };

  const convertToClient = async (prospect: any) => {
    if (!confirm('Convertir ce prospect en client ?')) return;

    try {
      const { error } = await supabase
        .from('customers')
        .update({ status: 'client' })
        .eq('id', prospect.id);

      if (error) throw error;
      fetchProspects();
      alert('Prospect converti en client avec succès !');
    } catch (error) {
      alert('Erreur lors de la conversion');
    }
  };

  const getProbabilityColor = (probability: string) => {
    const prob = parseInt(probability || '50');
    if (prob < 40) return 'text-red-600 bg-red-50';
    if (prob < 70) return 'text-orange-600 bg-orange-50';
    return 'text-green-600 bg-green-50';
  };

  const getProbabilityLabel = (probability: string) => {
    const prob = parseInt(probability || '50');
    if (prob < 40) return 'Faible';
    if (prob < 70) return 'Moyen';
    return 'Élevé';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <div className="w-16 h-16 bg-primary/10 rounded-full animate-pulse mx-auto mb-4"></div>
          <p className="text-gray-600">Chargement des prospects...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
            <input
              type="text"
              placeholder="Rechercher un prospect..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/10 focus:border-primary transition-all"
            />
          </div>

          <select
            value={filterSource}
            onChange={(e) => setFilterSource(e.target.value)}
            className="px-3 py-2 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/10 focus:border-primary transition-all"
          >
            <option value="all">Toutes les sources</option>
            <option value="website">Site web</option>
            <option value="referral">Recommandation</option>
            <option value="social_media">Réseaux sociaux</option>
            <option value="event">Événement</option>
            <option value="cold_call">Prospection</option>
            <option value="email_campaign">Campagne email</option>
            <option value="partner">Partenaire</option>
            <option value="other">Autre</option>
          </select>

          <select
            value={filterProbability}
            onChange={(e) => setFilterProbability(e.target.value)}
            className="px-3 py-2 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/10 focus:border-primary transition-all"
          >
            <option value="all">Toutes probabilités</option>
            <option value="low">Faible (&lt;40%)</option>
            <option value="medium">Moyen (40-70%)</option>
            <option value="high">Élevé (&gt;70%)</option>
          </select>
        </div>

        <div className="mt-4 text-xs text-gray-500">
          <span className="font-medium text-gray-900">{filteredProspects.length}</span> prospect{filteredProspects.length > 1 ? 's' : ''}
        </div>
      </div>

      {filteredProspects.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-12 text-center">
          <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4">
            <TrendingUp size={32} className="text-gray-300" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-1">Aucun prospect trouvé</h3>
          <p className="text-sm text-gray-500">
            {searchTerm || filterSource !== 'all' || filterProbability !== 'all'
              ? 'Aucun prospect ne correspond à vos critères de recherche'
              : 'Commencez par ajouter votre premier prospect'}
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50/50">
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Prospect
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Contact
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Probabilité
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Source
                  </th>
                  <th className="px-6 py-4 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredProspects.map((prospect) => (
                  <tr key={prospect.id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg flex items-center justify-center flex-shrink-0">
                          {prospect.type === 'company' ? (
                            <Building2 className="text-blue-600" size={20} />
                          ) : (
                            <User className="text-blue-600" size={20} />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-gray-900 truncate">
                            {prospect.company_name || prospect.name}
                          </p>
                          {prospect.company_name && prospect.name && prospect.company_name !== prospect.name && (
                            <p className="text-xs text-gray-500 truncate">Contact: {prospect.name}</p>
                          )}
                        </div>
                      </div>
                    </td>

                    <td className="px-6 py-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 text-sm text-gray-900">
                          <Mail className="text-gray-400" size={14} />
                          <span className="truncate max-w-xs">{prospect.email}</span>
                        </div>
                        {prospect.phone && (
                          <div className="flex items-center gap-2 text-sm text-gray-600">
                            <Phone className="text-gray-400" size={14} />
                            <span>{prospect.phone}</span>
                          </div>
                        )}
                      </div>
                    </td>

                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <div className="flex-1">
                          <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all ${
                                parseInt(prospect.probability || '50') < 40
                                  ? 'bg-red-500'
                                  : parseInt(prospect.probability || '50') < 70
                                  ? 'bg-orange-500'
                                  : 'bg-green-500'
                              }`}
                              style={{ width: `${prospect.probability || 50}%` }}
                            />
                          </div>
                        </div>
                        <span className="text-xs font-semibold text-gray-600 whitespace-nowrap">
                          {prospect.probability || 50}%
                        </span>
                      </div>
                    </td>

                    <td className="px-6 py-4">
                      {prospect.source && (
                        <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium bg-gray-100 text-gray-700">
                          {prospect.source === 'website' && 'Site web'}
                          {prospect.source === 'referral' && 'Recommandation'}
                          {prospect.source === 'social_media' && 'Réseaux sociaux'}
                          {prospect.source === 'event' && 'Événement'}
                          {prospect.source === 'cold_call' && 'Prospection'}
                          {prospect.source === 'email_campaign' && 'Email'}
                          {prospect.source === 'partner' && 'Partenaire'}
                          {prospect.source === 'other' && 'Autre'}
                        </span>
                      )}
                    </td>

                    <td className="px-6 py-4">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => convertToClient(prospect)}
                          className="p-2 hover:bg-green-50 rounded-lg transition-colors group"
                          title="Convertir en client"
                        >
                          <CheckCircle size={18} className="text-gray-400 group-hover:text-green-600" />
                        </button>
                        <button
                          onClick={() => onEdit(prospect)}
                          className="p-2 hover:bg-blue-50 rounded-lg transition-colors group"
                          title="Modifier"
                        >
                          <Edit2 size={18} className="text-gray-400 group-hover:text-blue-600" />
                        </button>
                        <button
                          onClick={() => handleDelete(prospect.id)}
                          className="p-2 hover:bg-red-50 rounded-lg transition-colors group"
                          title="Supprimer"
                        >
                          <Trash2 size={18} className="text-gray-400 group-hover:text-red-600" />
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
