import { useState, useEffect } from 'react';
import { Search, Building2, Users, Link as LinkIcon, Mail, Check, MapPin, Phone, Briefcase, Globe } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { navigateToPage } from '../../utils/navigation';

export default function CompanyDirectory() {
  const [companies, setCompanies] = useState<any[]>([]);
  const [connections, setConnections] = useState<any[]>([]);
  const [currentCompanyId, setCurrentCompanyId] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [hasNetworkPack, setHasNetworkPack] = useState(false);

  useEffect(() => {
    checkNetworkPack();
    fetchData();
  }, []);

  const checkNetworkPack = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (!profile?.company_id) return;

      const { data: packData } = await supabase
        .from('company_network_packs')
        .select(`
          *,
          network_packs!inner(slug, name)
        `)
        .eq('company_id', profile.company_id)
        .in('status', ['active', 'cancelled'])
        .gte('expires_at', new Date().toISOString())
        .maybeSingle();

      setHasNetworkPack(!!packData);
    } catch (error) {
    }
  };

  const fetchData = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (!profile?.company_id) return;

      setCurrentCompanyId(profile.company_id);

      const [companiesRes, connectionsRes] = await Promise.all([
        supabase
          .from('companies')
          .select('*')
          .neq('id', profile.company_id)
          .neq('id', '00000000-0000-0000-0000-000000000000')
          .order('name'),
        supabase
          .from('network_connections')
          .select('*')
          .or(`requester_company_id.eq.${profile.company_id},receiver_company_id.eq.${profile.company_id}`)
      ]);

      if (companiesRes.data) setCompanies(companiesRes.data);
      if (connectionsRes.data) setConnections(connectionsRes.data);
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  const getConnectionStatus = (companyId: string) => {
    const connection = connections.find(
      c => (c.requester_company_id === currentCompanyId && c.receiver_company_id === companyId) ||
           (c.receiver_company_id === currentCompanyId && c.requester_company_id === companyId)
    );
    return connection;
  };

  const handleConnect = async (companyId: string) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { error } = await supabase
        .from('network_connections')
        .insert([{
          requester_company_id: currentCompanyId,
          receiver_company_id: companyId,
          status: 'pending'
        }]);

      if (error) throw error;
      await fetchData();
    } catch (error: any) {
      alert(error.message || 'Erreur lors de la connexion');
    }
  };

  const filteredCompanies = companies.filter(company =>
    company.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    company.business_sector?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">Chargement...</div>
      </div>
    );
  }

  if (!hasNetworkPack) {
    return (
      <div className="space-y-6">
        <div className="bg-gradient-to-br from-amber-50 to-orange-50 rounded-2xl p-12 text-center border border-amber-100">
          <div className="max-w-2xl mx-auto">
            <div className="w-20 h-20 bg-gradient-to-br from-amber-500 to-orange-600 rounded-full flex items-center justify-center mx-auto mb-6">
              <Building2 className="text-white" size={40} />
            </div>
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              Annuaire des Entreprises
            </h2>
            <p className="text-lg text-gray-600 mb-8">
              Accédez à l'annuaire complet des entreprises membres et découvrez de nouvelles opportunités de collaboration.
            </p>
            <div className="bg-white rounded-xl p-6 mb-8 text-left">
              <h3 className="font-semibold text-gray-900 mb-4 text-center">Avec les packs réseau, vous débloquez :</h3>
              <ul className="space-y-3">
                <li className="flex items-start gap-3">
                  <Check className="text-green-500 flex-shrink-0 mt-1" size={20} />
                  <span className="text-gray-700">Consultation complète de l'annuaire des entreprises</span>
                </li>
                <li className="flex items-start gap-3">
                  <Check className="text-green-500 flex-shrink-0 mt-1" size={20} />
                  <span className="text-gray-700">Recherche avancée par secteur et localisation</span>
                </li>
                <li className="flex items-start gap-3">
                  <Check className="text-green-500 flex-shrink-0 mt-1" size={20} />
                  <span className="text-gray-700">Accès aux profils détaillés des entreprises</span>
                </li>
                <li className="flex items-start gap-3">
                  <Check className="text-green-500 flex-shrink-0 mt-1" size={20} />
                  <span className="text-gray-700">Connexion avec des milliers d'entreprises</span>
                </li>
              </ul>
            </div>
            <button
              onClick={() => {
                console.log('Bouton cliqué - Navigation vers Pack Network');
                navigateToPage('Pack Network');
              }}
              className="px-8 py-4 bg-gradient-to-r from-amber-600 to-orange-600 text-white rounded-xl font-semibold hover:from-amber-700 hover:to-orange-700 transition-all transform hover:scale-105 shadow-lg"
            >
              Découvrir les packs réseau
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="rounded-xl p-8 text-white" style={{ backgroundColor: '#2362B0' }}>
        <h2 className="text-3xl font-bold mb-2">Annuaire des Entreprises</h2>
        <p className="text-white/90">Découvrez et connectez-vous avec {companies.length} entreprises membres du réseau Lengo 360</p>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-lengo-orange" size={20} />
          <input
            type="text"
            placeholder="Rechercher par nom ou secteur d'activité..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-3 border-2 border-gray-200 rounded-lg focus:ring-2 focus:ring-lengo-orange focus:border-lengo-orange transition-colors"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredCompanies.map((company) => {
          const connection = getConnectionStatus(company.id);
          const isConnected = connection?.status === 'accepted';
          const isPending = connection?.status === 'pending';

          return (
            <div key={company.id} className="bg-white rounded-xl border-2 border-gray-200 p-6 hover:shadow-xl hover:border-lengo-orange transition-all duration-200">
              <div className="flex items-start gap-4 mb-4">
                {company.logo_url ? (
                  <img src={company.logo_url} alt={company.name} className="w-16 h-16 rounded-lg object-cover ring-2 ring-gray-100" />
                ) : (
                  <div className="w-16 h-16 bg-gradient-to-br from-lengo-orange to-amber-500 rounded-lg flex items-center justify-center">
                    <Building2 className="text-white" size={32} />
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-gray-900 truncate text-lg">{company.name}</h3>
                  {company.business_sector && (
                    <div className="flex items-center gap-1.5 mt-1">
                      <Briefcase size={14} className="text-gray-400 flex-shrink-0" />
                      <p className="text-sm text-gray-600 truncate">{company.business_sector}</p>
                    </div>
                  )}
                </div>
              </div>

              {company.description && (
                <p className="text-sm text-gray-600 mb-4 line-clamp-2">{company.description}</p>
              )}

              <div className="space-y-2.5 mb-4">
                {company.business_type && (
                  <div className="flex items-center gap-2 text-sm">
                    <div className="w-1.5 h-1.5 bg-lengo-orange rounded-full"></div>
                    <span className="font-medium text-gray-700">{company.business_type}</span>
                  </div>
                )}

                {company.country && (
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <MapPin size={14} className="text-gray-400 flex-shrink-0" />
                    <span className="truncate">{company.country}</span>
                  </div>
                )}

                {company.effectifs && (
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <Users size={14} className="text-gray-400 flex-shrink-0" />
                    <span>{company.effectifs} employés</span>
                  </div>
                )}

                {company.phone && (
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <Phone size={14} className="text-gray-400 flex-shrink-0" />
                    <span className="truncate">{company.phone}</span>
                  </div>
                )}

                {company.email && (
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <Mail size={14} className="text-gray-400 flex-shrink-0" />
                    <span className="truncate">{company.email}</span>
                  </div>
                )}

                {company.website && (
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <Globe size={14} className="text-gray-400 flex-shrink-0" />
                    <a
                      href={company.website.startsWith('http') ? company.website : `https://${company.website}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="truncate hover:text-lengo-orange transition-colors"
                    >
                      {company.website}
                    </a>
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-gray-200">
                {isConnected ? (
                  <div className="flex items-center justify-center gap-2 px-4 py-2 bg-green-50 text-green-700 rounded-lg border border-green-200">
                    <Users size={16} />
                    <span className="text-sm font-medium">Connecté</span>
                  </div>
                ) : isPending ? (
                  <div className="flex items-center justify-center gap-2 px-4 py-2 bg-orange-50 text-orange-700 rounded-lg border border-orange-200">
                    <LinkIcon size={16} />
                    <span className="text-sm font-medium">En attente</span>
                  </div>
                ) : (
                  <button
                    onClick={() => handleConnect(company.id)}
                    className="w-full px-4 py-2 bg-lengo-orange text-white rounded-lg hover:bg-amber-600 flex items-center justify-center gap-2 font-medium transition-colors shadow-sm hover:shadow-md"
                  >
                    <LinkIcon size={16} />
                    Se connecter
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {filteredCompanies.length === 0 && (
        <div className="text-center py-12 bg-white rounded-xl border border-gray-200">
          <Building2 className="mx-auto text-gray-400 mb-4" size={48} />
          <p className="text-gray-500">Aucune entreprise trouvée</p>
        </div>
      )}
    </div>
  );
}
