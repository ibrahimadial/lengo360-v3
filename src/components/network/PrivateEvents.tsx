import { useState, useEffect } from 'react';
import { Calendar, Users, Video, MapPin, Clock, Award, Check, X } from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface Event {
  id: string;
  title: string;
  description: string;
  type: 'webinar' | 'networking' | 'mentoring' | 'workshop';
  date: string;
  time: string;
  duration: string;
  location: string;
  maxParticipants: number;
  currentParticipants: number;
  speaker?: string;
  topics: string[];
  isRegistered: boolean;
}

export default function PrivateEvents() {
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [hasNimbaVerified, setHasNimbaVerified] = useState(false);
  const [filterType, setFilterType] = useState<string>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6;

  useEffect(() => {
    checkNimbaVerified();
    loadEvents();
  }, []);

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

  const loadEvents = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setLoading(false);
        return;
      }

      const { data: eventsData, error } = await supabase
        .from('private_events')
        .select('*')
        .eq('is_active', true)
        .gte('date', new Date().toISOString().split('T')[0])
        .order('created_at', { ascending: false });

      if (error) throw error;

      const { data: registrationsData } = await supabase
        .from('private_event_registrations')
        .select('event_id, status')
        .eq('user_id', user.id)
        .eq('status', 'registered');

      const registeredEventIds = new Set(registrationsData?.map(r => r.event_id) || []);

      const eventsWithRegistrations = await Promise.all((eventsData || []).map(async (event) => {
        const { count } = await supabase
          .from('private_event_registrations')
          .select('*', { count: 'exact', head: true })
          .eq('event_id', event.id)
          .eq('status', 'registered');

        return {
          id: event.id,
          title: event.title,
          description: event.description,
          type: event.type as 'webinar' | 'networking' | 'mentoring' | 'workshop',
          date: event.date,
          time: event.time,
          duration: event.duration,
          location: event.location,
          maxParticipants: event.max_participants,
          currentParticipants: count || 0,
          speaker: event.speaker || undefined,
          topics: Array.isArray(event.topics) ? event.topics : [],
          isRegistered: registeredEventIds.has(event.id)
        };
      }));

      setEvents(eventsWithRegistrations);
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (eventId: string) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (!profile?.company_id) return;

      const event = events.find(e => e.id === eventId);
      if (!event) return;

      if (event.currentParticipants >= event.maxParticipants) {
        alert('Désolé, cet événement est complet');
        return;
      }

      const { error } = await supabase
        .from('private_event_registrations')
        .insert({
          event_id: eventId,
          company_id: profile.company_id,
          user_id: user.id,
          status: 'registered'
        });

      if (error) {
        if (error.code === '23505') {
          alert('Vous êtes déjà inscrit à cet événement');
        } else {
          throw error;
        }
        return;
      }

      setEvents(events.map(event =>
        event.id === eventId
          ? { ...event, isRegistered: true, currentParticipants: event.currentParticipants + 1 }
          : event
      ));

      alert('Inscription confirmée ! Vous recevrez les détails par email.');
    } catch (error) {
      alert('Erreur lors de l\'inscription');
    }
  };

  const handleUnregister = async (eventId: string) => {
    if (!confirm('Êtes-vous sûr de vouloir annuler votre inscription ?')) return;

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { error } = await supabase
        .from('private_event_registrations')
        .delete()
        .eq('event_id', eventId)
        .eq('user_id', user.id);

      if (error) throw error;

      setEvents(events.map(event =>
        event.id === eventId
          ? { ...event, isRegistered: false, currentParticipants: Math.max(0, event.currentParticipants - 1) }
          : event
      ));

      alert('Inscription annulée avec succès');
    } catch (error) {
      alert('Erreur lors de l\'annulation');
    }
  };

  const getEventTypeIcon = (type: string) => {
    switch (type) {
      case 'webinar':
        return <Video className="text-blue-600" size={24} />;
      case 'networking':
        return <Users className="text-green-600" size={24} />;
      case 'mentoring':
        return <Award className="text-purple-600" size={24} />;
      case 'workshop':
        return <Calendar className="text-orange-600" size={24} />;
      default:
        return <Calendar className="text-gray-600" size={24} />;
    }
  };

  const getEventTypeLabel = (type: string) => {
    switch (type) {
      case 'webinar':
        return 'Webinar';
      case 'networking':
        return 'Networking';
      case 'mentoring':
        return 'Mentoring';
      case 'workshop':
        return 'Atelier';
      default:
        return type;
    }
  };

  const getEventTypeBadgeClass = (type: string) => {
    switch (type) {
      case 'webinar':
        return 'bg-blue-100 text-blue-800';
      case 'networking':
        return 'bg-green-100 text-green-800';
      case 'mentoring':
        return 'bg-purple-100 text-purple-800';
      case 'workshop':
        return 'bg-orange-100 text-orange-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const filteredEvents = filterType === 'all'
    ? events
    : events.filter(e => e.type === filterType);

  const totalPages = Math.ceil(filteredEvents.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedEvents = filteredEvents.slice(startIndex, startIndex + itemsPerPage);

  useEffect(() => {
    setCurrentPage(1);
  }, [filterType]);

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
        <h3 className="text-xl font-bold text-gray-900 mb-2">Événements Privés Lengo Network</h3>
        <p className="text-gray-600 mb-6">
          Accédez aux webinars exclusifs, rencontres business et sessions de mentoring réservés aux membres Nimba Verified
        </p>
        <div className="bg-white rounded-lg p-6 mb-6 text-left">
          <h4 className="font-semibold text-gray-900 mb-4">Événements exclusifs :</h4>
          <ul className="space-y-2 text-gray-700">
            <li className="flex items-start gap-2">
              <Video className="text-blue-600 flex-shrink-0 mt-1" size={18} />
              <span>Webinars avec des experts reconnus</span>
            </li>
            <li className="flex items-start gap-2">
              <Users className="text-green-600 flex-shrink-0 mt-1" size={18} />
              <span>Rencontres business networking</span>
            </li>
            <li className="flex items-start gap-2">
              <Award className="text-purple-600 flex-shrink-0 mt-1" size={18} />
              <span>Sessions de mentoring personnalisées</span>
            </li>
            <li className="flex items-start gap-2">
              <Calendar className="text-orange-600 flex-shrink-0 mt-1" size={18} />
              <span>Ateliers pratiques et workshops</span>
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
      <div className="rounded-xl p-6 text-white" style={{ backgroundColor: '#2362B0' }}>
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold mb-2">Événements Privés Lengo Network</h2>
            <p className="opacity-90">Webinars, networking, mentoring réservés aux membres Nimba Verified</p>
          </div>
          <Award size={48} className="opacity-80" />
        </div>
      </div>

      <div className="flex gap-2 flex-wrap">
        <button
          onClick={() => setFilterType('all')}
          className={`px-4 py-2 rounded-lg font-medium transition ${
            filterType === 'all'
              ? 'text-white'
              : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
          }`}
          style={filterType === 'all' ? { backgroundColor: '#2362B0' } : {}}
        >
          Tous
        </button>
        <button
          onClick={() => setFilterType('webinar')}
          className={`px-4 py-2 rounded-lg font-medium transition ${
            filterType === 'webinar'
              ? 'text-white'
              : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
          }`}
          style={filterType === 'webinar' ? { backgroundColor: '#2362B0' } : {}}
        >
          Webinars
        </button>
        <button
          onClick={() => setFilterType('networking')}
          className={`px-4 py-2 rounded-lg font-medium transition ${
            filterType === 'networking'
              ? 'text-white'
              : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
          }`}
          style={filterType === 'networking' ? { backgroundColor: '#2362B0' } : {}}
        >
          Networking
        </button>
        <button
          onClick={() => setFilterType('mentoring')}
          className={`px-4 py-2 rounded-lg font-medium transition ${
            filterType === 'mentoring'
              ? 'text-white'
              : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
          }`}
          style={filterType === 'mentoring' ? { backgroundColor: '#2362B0' } : {}}
        >
          Mentoring
        </button>
        <button
          onClick={() => setFilterType('workshop')}
          className={`px-4 py-2 rounded-lg font-medium transition ${
            filterType === 'workshop'
              ? 'text-white'
              : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
          }`}
          style={filterType === 'workshop' ? { backgroundColor: '#2362B0' } : {}}
        >
          Ateliers
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {paginatedEvents.map((event) => (
          <div key={event.id} className="bg-white rounded-xl border border-gray-200 p-6 hover:shadow-lg transition">
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-start gap-3">
                <div className="p-3 bg-gray-50 rounded-lg">
                  {getEventTypeIcon(event.type)}
                </div>
                <div>
                  <span className={`inline-block px-3 py-1 rounded-full text-xs font-semibold mb-2 ${getEventTypeBadgeClass(event.type)}`}>
                    {getEventTypeLabel(event.type)}
                  </span>
                  <h3 className="text-lg font-bold text-gray-900">{event.title}</h3>
                </div>
              </div>
              {event.isRegistered && (
                <span className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-xs font-semibold">
                  Inscrit
                </span>
              )}
            </div>

            <p className="text-gray-600 mb-4">{event.description}</p>

            {event.speaker && (
              <div className="mb-4 p-3 bg-amber-50 rounded-lg">
                <p className="text-sm font-semibold text-gray-900">{event.speaker}</p>
              </div>
            )}

            <div className="space-y-2 mb-4">
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <Calendar size={16} className="text-gray-400" />
                <span>{new Date(event.date).toLocaleDateString('fr-FR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <Clock size={16} className="text-gray-400" />
                <span>{event.time} - Durée : {event.duration}</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <MapPin size={16} className="text-gray-400" />
                <span>{event.location}</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <Users size={16} className="text-gray-400" />
                <span>{event.currentParticipants} / {event.maxParticipants} participants</span>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 mb-4">
              {event.topics.map((topic, index) => (
                <span key={index} className="px-2 py-1 bg-gray-100 text-gray-700 rounded text-xs">
                  {topic}
                </span>
              ))}
            </div>

            {event.currentParticipants < event.maxParticipants ? (
              event.isRegistered ? (
                <button
                  onClick={() => handleUnregister(event.id)}
                  className="w-full px-4 py-2 bg-red-100 text-red-700 rounded-lg font-medium hover:bg-red-200 transition flex items-center justify-center gap-2"
                >
                  <X size={18} />
                  Se désinscrire
                </button>
              ) : (
                <button
                  onClick={() => handleRegister(event.id)}
                  className="w-full px-4 py-2 text-white rounded-lg font-medium transition flex items-center justify-center gap-2"
                  style={{ backgroundColor: '#2362B0' }}
                  onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#1a4d8a'}
                  onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#2362B0'}
                >
                  <Check size={18} />
                  S'inscrire
                </button>
              )
            ) : (
              <button
                disabled
                className="w-full px-4 py-2 bg-gray-100 text-gray-500 rounded-lg font-medium cursor-not-allowed"
              >
                Complet
              </button>
            )}
          </div>
        ))}
      </div>

      {filteredEvents.length === 0 && (
        <div className="text-center py-12 bg-white rounded-xl border border-gray-200">
          <Calendar className="mx-auto mb-4 text-gray-400" size={48} />
          <p className="text-gray-600">Aucun événement dans cette catégorie</p>
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 mt-6">
          <button
            onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
            disabled={currentPage === 1}
            className={`px-4 py-2 rounded-lg font-medium transition ${
              currentPage === 1
                ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
            }`}
          >
            Précédent
          </button>

          <div className="flex gap-1">
            {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
              <button
                key={page}
                onClick={() => setCurrentPage(page)}
                className={`w-10 h-10 rounded-lg font-medium transition ${
                  currentPage === page
                    ? 'text-white'
                    : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
                }`}
                style={currentPage === page ? { backgroundColor: '#2362B0' } : {}}
              >
                {page}
              </button>
            ))}
          </div>

          <button
            onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
            disabled={currentPage === totalPages}
            className={`px-4 py-2 rounded-lg font-medium transition ${
              currentPage === totalPages
                ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
            }`}
          >
            Suivant
          </button>
        </div>
      )}
    </div>
  );
}
