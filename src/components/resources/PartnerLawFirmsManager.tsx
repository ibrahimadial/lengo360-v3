import { useState, useEffect } from 'react';
import { Building2, Search, MapPin, Phone, Mail, Globe, Star } from 'lucide-react';
import { supabase } from '../../lib/supabase';

export default function PartnerLawFirmsManager() {
  const [firms, setFirms] = useState<any[]>([]);
  const [filteredFirms, setFilteredFirms] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [cityFilter, setCityFilter] = useState('all');
  const [specialtyFilter, setSpecialtyFilter] = useState('all');
  const [selectedFirm, setSelectedFirm] = useState<any>(null);

  const specialties = [
    'Droit des affaires',
    'Droit commercial',
    'Droit du travail',
    'Droit fiscal',
    'Propriété intellectuelle',
    'Droit immobilier',
    'Droit des contrats',
    'Contentieux',
    'Compliance',
    'Droit pénal des affaires'
  ];

  useEffect(() => {
    fetchFirms();
  }, []);

  useEffect(() => {
    filterFirms();
  }, [firms, searchTerm, cityFilter, specialtyFilter]);

  const fetchFirms = async () => {
    try {
      const { data, error } = await supabase
        .from('partner_law_firms')
        .select('*')
        .eq('is_verified', true)
        .order('rating', { ascending: false });

      if (error) throw error;
      setFirms(data || []);
    } catch (error: any) {
    } finally {
      setLoading(false);
    }
  };

  const filterFirms = () => {
    let filtered = firms;

    if (searchTerm) {
      filtered = filtered.filter(f =>
        f.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        f.description?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (cityFilter !== 'all') {
      filtered = filtered.filter(f => f.city === cityFilter);
    }

    if (specialtyFilter !== 'all') {
      filtered = filtered.filter(f => f.specialties?.includes(specialtyFilter));
    }

    setFilteredFirms(filtered);
  };

  const cities = Array.from(new Set(firms.map(f => f.city))).filter(Boolean).sort();

  if (loading) {
    return <div className="flex items-center justify-center h-64"><div className="text-gray-500">Chargement...</div></div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-xl font-bold text-gray-900">Cabinets Partenaires</h3>
        <p className="text-gray-600 mt-1">Réseau de cabinets juridiques vérifiés et recommandés</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
          <input
            type="text"
            placeholder="Rechercher un cabinet..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <select
          value={cityFilter}
          onChange={(e) => setCityFilter(e.target.value)}
          className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
        >
          <option value="all">Toutes les villes</option>
          {cities.map(city => (
            <option key={city} value={city}>{city}</option>
          ))}
        </select>
        <select
          value={specialtyFilter}
          onChange={(e) => setSpecialtyFilter(e.target.value)}
          className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
        >
          <option value="all">Toutes les spécialités</option>
          {specialties.map(spec => (
            <option key={spec} value={spec}>{spec}</option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredFirms.map(firm => (
          <div
            key={firm.id}
            className="bg-white rounded-xl border border-gray-200 overflow-hidden hover:shadow-lg transition-all cursor-pointer"
            onClick={() => setSelectedFirm(firm)}
          >
            <div className="bg-gradient-to-br from-blue-500 to-blue-600 p-6 text-white">
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  {firm.logo_url ? (
                    <img src={firm.logo_url} alt={firm.name} className="w-12 h-12 rounded-lg bg-white" />
                  ) : (
                    <div className="p-3 bg-white/20 rounded-lg">
                      <Building2 size={24} />
                    </div>
                  )}
                </div>
                {firm.rating > 0 && (
                  <div className="flex items-center gap-1 bg-white/20 px-2 py-1 rounded-lg">
                    <Star size={14} className="fill-yellow-300 text-yellow-300" />
                    <span className="text-sm font-medium">{firm.rating.toFixed(1)}</span>
                  </div>
                )}
              </div>
              <h4 className="font-bold text-lg mb-1">{firm.name}</h4>
              <div className="flex items-center gap-2 text-white/90 text-sm">
                <MapPin size={14} />
                <span>{firm.city}, {firm.country}</span>
              </div>
            </div>

            <div className="p-6">
              {firm.description && (
                <p className="text-sm text-gray-600 mb-4 line-clamp-2">{firm.description}</p>
              )}

              {firm.specialties && firm.specialties.length > 0 && (
                <div className="mb-4">
                  <p className="text-xs font-medium text-gray-500 mb-2">Spécialités</p>
                  <div className="flex flex-wrap gap-1">
                    {firm.specialties.slice(0, 3).map((spec: string, index: number) => (
                      <span
                        key={index}
                        className="text-xs px-2 py-1 bg-blue-50 text-blue-700 rounded-full"
                      >
                        {spec}
                      </span>
                    ))}
                    {firm.specialties.length > 3 && (
                      <span className="text-xs px-2 py-1 bg-gray-100 text-gray-600 rounded-full">
                        +{firm.specialties.length - 3}
                      </span>
                    )}
                  </div>
                </div>
              )}

              <div className="space-y-2 pt-4 border-t border-gray-100">
                {firm.phone && (
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <Phone size={14} />
                    <span>{firm.phone}</span>
                  </div>
                )}
                {firm.email && (
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <Mail size={14} />
                    <span className="truncate">{firm.email}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {filteredFirms.length === 0 && (
        <div className="text-center py-12 bg-gray-50 rounded-xl">
          <Building2 size={48} className="mx-auto text-gray-400 mb-3" />
          <p className="text-gray-600">Aucun cabinet trouvé</p>
          <p className="text-sm text-gray-500 mt-1">Essayez de modifier vos critères de recherche</p>
        </div>
      )}

      {selectedFirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-3xl w-full max-h-[90vh] overflow-hidden flex flex-col">
            <div className="bg-gradient-to-br from-blue-500 to-blue-600 p-8 text-white">
              <div className="flex items-start justify-between mb-6">
                <div className="flex items-center gap-4">
                  {selectedFirm.logo_url ? (
                    <img src={selectedFirm.logo_url} alt={selectedFirm.name} className="w-16 h-16 rounded-lg bg-white" />
                  ) : (
                    <div className="p-4 bg-white/20 rounded-lg">
                      <Building2 size={32} />
                    </div>
                  )}
                  <div>
                    <h3 className="text-2xl font-bold mb-2">{selectedFirm.name}</h3>
                    <div className="flex items-center gap-2">
                      <MapPin size={16} />
                      <span>{selectedFirm.city}, {selectedFirm.country}</span>
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedFirm(null)}
                  className="p-2 hover:bg-white/20 rounded-lg transition-colors"
                >
                  ✕
                </button>
              </div>

              {selectedFirm.rating > 0 && (
                <div className="flex items-center gap-2 bg-white/20 px-4 py-2 rounded-lg w-fit">
                  <Star size={18} className="fill-yellow-300 text-yellow-300" />
                  <span className="font-medium">{selectedFirm.rating.toFixed(1)} / 5</span>
                </div>
              )}
            </div>

            <div className="p-8 overflow-y-auto flex-1">
              {selectedFirm.description && (
                <div className="mb-6">
                  <h4 className="font-semibold text-gray-900 mb-2">À propos</h4>
                  <p className="text-gray-700">{selectedFirm.description}</p>
                </div>
              )}

              {selectedFirm.specialties && selectedFirm.specialties.length > 0 && (
                <div className="mb-6">
                  <h4 className="font-semibold text-gray-900 mb-3">Domaines d'expertise</h4>
                  <div className="flex flex-wrap gap-2">
                    {selectedFirm.specialties.map((spec: string, index: number) => (
                      <span
                        key={index}
                        className="px-3 py-2 bg-blue-50 text-blue-700 rounded-lg text-sm font-medium"
                      >
                        {spec}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-4 pt-6 border-t border-gray-200">
                <h4 className="font-semibold text-gray-900">Coordonnées</h4>

                {selectedFirm.address && (
                  <div className="flex items-start gap-3">
                    <MapPin size={20} className="text-gray-400 mt-0.5" />
                    <div>
                      <p className="text-sm text-gray-600">Adresse</p>
                      <p className="text-gray-900">{selectedFirm.address}</p>
                    </div>
                  </div>
                )}

                {selectedFirm.phone && (
                  <div className="flex items-start gap-3">
                    <Phone size={20} className="text-gray-400 mt-0.5" />
                    <div>
                      <p className="text-sm text-gray-600">Téléphone</p>
                      <a href={`tel:${selectedFirm.phone}`} className="text-blue-600 hover:underline">
                        {selectedFirm.phone}
                      </a>
                    </div>
                  </div>
                )}

                {selectedFirm.email && (
                  <div className="flex items-start gap-3">
                    <Mail size={20} className="text-gray-400 mt-0.5" />
                    <div>
                      <p className="text-sm text-gray-600">Email</p>
                      <a href={`mailto:${selectedFirm.email}`} className="text-blue-600 hover:underline">
                        {selectedFirm.email}
                      </a>
                    </div>
                  </div>
                )}

                {selectedFirm.website && (
                  <div className="flex items-start gap-3">
                    <Globe size={20} className="text-gray-400 mt-0.5" />
                    <div>
                      <p className="text-sm text-gray-600">Site web</p>
                      <a
                        href={selectedFirm.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:underline"
                      >
                        {selectedFirm.website}
                      </a>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="p-6 border-t border-gray-200 flex gap-3">
              {selectedFirm.email && (
                <a
                  href={`mailto:${selectedFirm.email}`}
                  className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium text-center"
                >
                  Contacter
                </a>
              )}
              <button
                onClick={() => setSelectedFirm(null)}
                className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg font-medium"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
