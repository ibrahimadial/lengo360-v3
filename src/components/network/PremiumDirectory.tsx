import { useState, useEffect } from 'react';
import { Search, Building2, Mail, Phone, MapPin, Award, Filter, TrendingUp, Users, Sparkles } from 'lucide-react';
import { supabase } from '../../lib/supabase';

export default function PremiumDirectory() {
  const [companies, setCompanies] = useState<any[]>([]);
  const [filteredCompanies, setFilteredCompanies] = useState<any[]>([]);
  const [currentCompanyId, setCurrentCompanyId] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [hasNimbaVerified, setHasNimbaVerified] = useState(false);
  const [showPremiumFilters, setShowPremiumFilters] = useState(false);
  const [filters, setFilters] = useState({
    sector: 'all',
    size: 'all',
    region: 'all',
    similarCompanies: false,
    compatibleCompanies: false
  });
  const [currentCompanyData, setCurrentCompanyData] = useState<any>(null);

  useEffect(() => {
    checkNimbaVerified();
    fetchData();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [companies, searchTerm, filters]);

  const checkNimbaVerified = async () => {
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

      setHasNimbaVerified(packData?.network_packs?.slug === 'nimba-verified');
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

      const [currentCompanyRes, companiesRes] = await Promise.all([
        supabase
          .from('companies')
          .select('*')
          .eq('id', profile.company_id)
          .maybeSingle(),
        supabase
          .from('companies')
          .select('*')
          .neq('id', profile.company_id)
          .neq('id', '00000000-0000-0000-0000-000000000000')
          .order('name')
      ]);

      if (currentCompanyRes.data) setCurrentCompanyData(currentCompanyRes.data);
      if (companiesRes.data) setCompanies(companiesRes.data);
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = () => {
    let result = [...companies];

    if (searchTerm) {
      result = result.filter(company =>
        company.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        company.business_sector?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (filters.sector !== 'all') {
      result = result.filter(company => company.business_sector === filters.sector);
    }

    if (filters.size !== 'all') {
      result = result.filter(company => {
        const effectifs = company.effectifs || 0;
        switch (filters.size) {
          case 'small':
            return effectifs < 10;
          case 'medium':
            return effectifs >= 10 && effectifs < 50;
          case 'large':
            return effectifs >= 50;
          default:
            return true;
        }
      });
    }

    if (filters.region !== 'all') {
      result = result.filter(company => company.country === filters.region);
    }

    if (filters.similarCompanies && currentCompanyData) {
      result = result.filter(company =>
        company.business_sector === currentCompanyData.business_sector &&
        company.business_type === currentCompanyData.business_type
      );
    }

    if (filters.compatibleCompanies && currentCompanyData) {
      result = result.filter(company =>
        company.business_sector !== currentCompanyData.business_sector
      );
    }

    setFilteredCompanies(result);
  };

  const getUniqueSectors = () => {
    const sectors = new Set(companies.map(c => c.business_sector).filter(Boolean));
    return Array.from(sectors);
  };

  const getUniqueRegions = () => {
    const regions = new Set(companies.map(c => c.country).filter(Boolean));
    return Array.from(regions);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-12 h-12 border-4 border-amber-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!hasNimbaVerified) {
    return (
      <div className="bg-gradient-to-br from-amber-50 to-yellow-50 rounded-xl p-8 text-center">
        <div className="w-16 h-16 bg-amber-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <Award className="text-amber-600" size={32} />
        </div>
        <h3 className="text-xl font-bold text-gray-900 mb-2">Annuaire Premium avec Filtres Avancés</h3>
        <p className="text-gray-600 mb-6">
          Accédez aux coordonnées complètes et filtres intelligents avec Nimba Verified
        </p>
        <div className="bg-white rounded-lg p-6 mb-6 text-left">
          <h4 className="font-semibold text-gray-900 mb-4">Fonctionnalités premium :</h4>
          <ul className="space-y-2 text-gray-700">
            <li className="flex items-start gap-2">
              <Phone className="text-amber-600 flex-shrink-0 mt-1" size={18} />
              <span>Accès illimité aux coordonnées (téléphone, email, adresse)</span>
            </li>
            <li className="flex items-start gap-2">
              <Filter className="text-amber-600 flex-shrink-0 mt-1" size={18} />
              <span>Filtres avancés : secteur, taille, région</span>
            </li>
            <li className="flex items-start gap-2">
              <Sparkles className="text-amber-600 flex-shrink-0 mt-1" size={18} />
              <span>Filtre IA : Entreprises similaires et compatibles</span>
            </li>
            <li className="flex items-start gap-2">
              <TrendingUp className="text-amber-600 flex-shrink-0 mt-1" size={18} />
              <span>Recommandations intelligentes basées sur votre profil</span>
            </li>
          </ul>
        </div>
        <button className="bg-amber-600 hover:bg-amber-700 text-white px-6 py-3 rounded-lg font-medium transition">
          Passer à Nimba Verified
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-amber-600 to-yellow-500 rounded-xl p-6 text-white">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold mb-2 flex items-center gap-2">
              Annuaire Premium
              <Award size={28} />
            </h2>
            <p className="opacity-90">Accès complet aux coordonnées et filtres intelligents</p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
        <div className="space-y-4">
          <div className="flex gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Rechercher une entreprise..."
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                />
              </div>
            </div>
            <button
              onClick={() => setShowPremiumFilters(!showPremiumFilters)}
              className="px-4 py-2 bg-amber-100 text-amber-700 rounded-lg font-medium hover:bg-amber-200 transition flex items-center gap-2"
            >
              <Filter size={20} />
              Filtres Premium
            </button>
          </div>

          {showPremiumFilters && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 p-4 bg-amber-50 rounded-lg border border-amber-200">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Secteur d'activité</label>
                <select
                  value={filters.sector}
                  onChange={(e) => setFilters({ ...filters, sector: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500"
                >
                  <option value="all">Tous les secteurs</option>
                  {getUniqueSectors().map(sector => (
                    <option key={sector} value={sector}>{sector}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Taille</label>
                <select
                  value={filters.size}
                  onChange={(e) => setFilters({ ...filters, size: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500"
                >
                  <option value="all">Toutes tailles</option>
                  <option value="small">Petite (&lt; 10)</option>
                  <option value="medium">Moyenne (10-49)</option>
                  <option value="large">Grande (50+)</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Région</label>
                <select
                  value={filters.region}
                  onChange={(e) => setFilters({ ...filters, region: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500"
                >
                  <option value="all">Toutes les régions</option>
                  {getUniqueRegions().map(region => (
                    <option key={region} value={region}>{region}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">Filtres IA</label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={filters.similarCompanies}
                    onChange={(e) => setFilters({ ...filters, similarCompanies: e.target.checked, compatibleCompanies: false })}
                    className="rounded text-amber-600 focus:ring-amber-500"
                  />
                  <span className="text-sm text-gray-700">Entreprises similaires</span>
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={filters.compatibleCompanies}
                    onChange={(e) => setFilters({ ...filters, compatibleCompanies: e.target.checked, similarCompanies: false })}
                    className="rounded text-amber-600 focus:ring-amber-500"
                  />
                  <span className="text-sm text-gray-700">Entreprises compatibles</span>
                </label>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredCompanies.map((company) => (
          <div key={company.id} className="bg-white rounded-xl border border-gray-200 p-6 hover:shadow-lg transition">
            <div className="flex items-start gap-4 mb-4">
              {company.logo_url ? (
                <img src={company.logo_url} alt={company.name} className="w-16 h-16 rounded-lg object-cover" />
              ) : (
                <div className="w-16 h-16 bg-amber-100 rounded-lg flex items-center justify-center">
                  <Building2 className="text-amber-600" size={32} />
                </div>
              )}
              <div className="flex-1 min-w-0">
                <h3 className="font-bold text-gray-900 text-lg truncate">{company.name}</h3>
                {company.business_sector && (
                  <span className="inline-block px-2 py-1 bg-amber-100 text-amber-800 text-xs rounded-full mt-1">
                    {company.business_sector}
                  </span>
                )}
              </div>
            </div>

            <div className="space-y-2 mb-4">
              {company.email && (
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Mail size={16} className="text-gray-400 flex-shrink-0" />
                  <span className="truncate">{company.email}</span>
                </div>
              )}
              {company.phone && (
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Phone size={16} className="text-gray-400 flex-shrink-0" />
                  <span>{company.phone}</span>
                </div>
              )}
              {company.country && (
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <MapPin size={16} className="text-gray-400 flex-shrink-0" />
                  <span>{company.country}</span>
                </div>
              )}
              {company.effectifs && (
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Users size={16} className="text-gray-400 flex-shrink-0" />
                  <span>{company.effectifs} employés</span>
                </div>
              )}
            </div>

            <button className="w-full px-4 py-2 bg-amber-600 text-white rounded-lg font-medium hover:bg-amber-700 transition">
              Voir le profil complet
            </button>
          </div>
        ))}
      </div>

      {filteredCompanies.length === 0 && (
        <div className="text-center py-12 bg-white rounded-xl border border-gray-200">
          <Building2 className="mx-auto mb-4 text-gray-400" size={48} />
          <p className="text-gray-600">Aucune entreprise trouvée</p>
        </div>
      )}

      <div className="bg-gradient-to-br from-blue-50 to-cyan-50 rounded-xl p-6 border border-blue-200">
        <div className="flex items-start gap-4">
          <div className="p-3 bg-blue-100 rounded-lg">
            <Sparkles className="text-blue-600" size={24} />
          </div>
          <div>
            <h3 className="text-lg font-bold text-gray-900 mb-2">Recommandations IA</h3>
            <p className="text-gray-700 mb-3">
              Basé sur votre profil ({currentCompanyData?.business_sector}), nous recommandons de vous connecter avec :
            </p>
            <ul className="space-y-1 text-gray-700">
              <li>• Entreprises du secteur {currentCompanyData?.business_sector} pour des synergies</li>
              <li>• Entreprises de secteurs complémentaires pour des partenariats</li>
              <li>• Entreprises de votre région pour des collaborations locales</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
