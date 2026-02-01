import { useState, useEffect } from 'react';
import { Calendar, Plus, MapPin, Clock, Users as UsersIcon, Check, X, HelpCircle } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';

interface EventsCalendarProps {
  team: any;
}

export default function EventsCalendar({ team }: EventsCalendarProps) {
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    location: '',
    start_time: '',
    end_time: '',
    all_day: false
  });
  const { user } = useAuth();

  useEffect(() => {
    if (team) {
      fetchEvents();
    }
  }, [team]);

  const fetchEvents = async () => {
    if (!team) return;

    try {
      setLoading(true);
      const { data } = await supabase
        .from('workplace_events')
        .select(`
          *,
          post:workplace_posts!inner(
            channel:workplace_channels!inner(team_id)
          ),
          organizer:profiles!workplace_events_organizer_id_fkey(first_name, last_name, avatar_url),
          workplace_event_attendees(
            status,
            user:profiles(id, first_name, last_name, avatar_url)
          )
        `)
        .eq('post.channel.team_id', team.id)
        .order('start_time', { ascending: true });

      // Map data to add full_name
      const mappedData = (data || []).map(event => ({
        ...event,
        organizer: event.organizer ? {
          ...event.organizer,
          full_name: `${event.organizer.first_name || ''} ${event.organizer.last_name || ''}`.trim() || 'Organisateur'
        } : null,
        workplace_event_attendees: event.workplace_event_attendees?.map((attendee: any) => ({
          ...attendee,
          user: attendee.user ? {
            ...attendee.user,
            full_name: `${attendee.user.first_name || ''} ${attendee.user.last_name || ''}`.trim() || 'Utilisateur'
          } : null
        }))
      }));

      setEvents(mappedData);
    } catch (error: any) {
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !team) return;

    try {
      const { data: channels } = await supabase
        .from('workplace_channels')
        .select('id')
        .eq('team_id', team.id)
        .limit(1);

      if (!channels || channels.length === 0) return;

      const { data: postData, error: postError } = await supabase
        .from('workplace_posts')
        .insert([{
          channel_id: channels[0].id,
          author_id: user.id,
          content: `Nouvel événement: ${formData.title}`,
          post_type: 'event'
        }])
        .select()
        .single();

      if (postError) throw postError;

      const { error: eventError } = await supabase
        .from('workplace_events')
        .insert([{
          ...formData,
          post_id: postData.id,
          organizer_id: user.id
        }]);

      if (eventError) throw eventError;

      setFormData({
        title: '',
        description: '',
        location: '',
        start_time: '',
        end_time: '',
        all_day: false
      });
      setShowForm(false);
      fetchEvents();
    } catch (error: any) {
      alert('Erreur: ' + error.message);
    }
  };

  const handleRSVP = async (eventId: string, status: 'going' | 'maybe' | 'not_going') => {
    if (!user) return;

    try {
      const { data: existing } = await supabase
        .from('workplace_event_attendees')
        .select('id')
        .eq('event_id', eventId)
        .eq('user_id', user.id)
        .maybeSingle();

      if (existing) {
        await supabase
          .from('workplace_event_attendees')
          .update({ status })
          .eq('id', existing.id);
      } else {
        await supabase
          .from('workplace_event_attendees')
          .insert([{
            event_id: eventId,
            user_id: user.id,
            status
          }]);
      }

      fetchEvents();
    } catch (error: any) {
    }
  };

  const formatEventDate = (start: string, end: string, allDay: boolean) => {
    const startDate = new Date(start);
    const endDate = new Date(end);

    if (allDay) {
      return startDate.toLocaleDateString('fr-FR', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
    }

    const sameDay = startDate.toDateString() === endDate.toDateString();

    if (sameDay) {
      return `${startDate.toLocaleDateString('fr-FR', {
        weekday: 'long',
        day: 'numeric',
        month: 'long'
      })} de ${startDate.toLocaleTimeString('fr-FR', {
        hour: '2-digit',
        minute: '2-digit'
      })} à ${endDate.toLocaleTimeString('fr-FR', {
        hour: '2-digit',
        minute: '2-digit'
      })}`;
    }

    return `Du ${startDate.toLocaleString('fr-FR', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit'
    })} au ${endDate.toLocaleString('fr-FR', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit'
    })}`;
  };

  const getUserRSVP = (event: any) => {
    const attendee = event.workplace_event_attendees?.find(
      (a: any) => a.user?.id === user?.id
    );
    return attendee?.status;
  };

  const getAttendeeCounts = (event: any) => {
    const counts = { going: 0, maybe: 0, not_going: 0 };
    event.workplace_event_attendees?.forEach((a: any) => {
      counts[a.status as keyof typeof counts]++;
    });
    return counts;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Événements</h2>
          <p className="text-gray-600 mt-1">Planifiez et suivez les événements de l'équipe</p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          <Plus size={20} />
          Nouvel événement
        </button>
      </div>

      <div className="space-y-4">
        {events.map((event) => {
          const userRSVP = getUserRSVP(event);
          const counts = getAttendeeCounts(event);

          return (
            <div key={event.id} className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <div className="flex items-start gap-4">
                <div className="w-16 h-16 bg-blue-100 rounded-lg flex flex-col items-center justify-center">
                  <div className="text-xl font-bold text-blue-600">
                    {new Date(event.start_time).getDate()}
                  </div>
                  <div className="text-xs text-blue-600 uppercase">
                    {new Date(event.start_time).toLocaleDateString('fr-FR', { month: 'short' })}
                  </div>
                </div>

                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">{event.title}</h3>

                  <div className="space-y-2 mb-4">
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <Clock size={16} />
                      {formatEventDate(event.start_time, event.end_time, event.all_day)}
                    </div>

                    {event.location && (
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <MapPin size={16} />
                        {event.location}
                      </div>
                    )}

                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <UsersIcon size={16} />
                      Organisé par {event.organizer?.full_name}
                    </div>
                  </div>

                  {event.description && (
                    <p className="text-gray-600 text-sm mb-4">{event.description}</p>
                  )}

                  <div className="flex items-center gap-4">
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleRSVP(event.id, 'going')}
                        className={`flex items-center gap-1 px-3 py-1 rounded-lg text-sm ${
                          userRSVP === 'going'
                            ? 'bg-green-100 text-green-700'
                            : 'bg-gray-100 text-gray-700 hover:bg-green-50'
                        }`}
                      >
                        <Check size={16} />
                        J'y vais ({counts.going})
                      </button>

                      <button
                        onClick={() => handleRSVP(event.id, 'maybe')}
                        className={`flex items-center gap-1 px-3 py-1 rounded-lg text-sm ${
                          userRSVP === 'maybe'
                            ? 'bg-yellow-100 text-yellow-700'
                            : 'bg-gray-100 text-gray-700 hover:bg-yellow-50'
                        }`}
                      >
                        <HelpCircle size={16} />
                        Peut-être ({counts.maybe})
                      </button>

                      <button
                        onClick={() => handleRSVP(event.id, 'not_going')}
                        className={`flex items-center gap-1 px-3 py-1 rounded-lg text-sm ${
                          userRSVP === 'not_going'
                            ? 'bg-red-100 text-red-700'
                            : 'bg-gray-100 text-gray-700 hover:bg-red-50'
                        }`}
                      >
                        <X size={16} />
                        Je n'y vais pas ({counts.not_going})
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {events.length === 0 && (
        <div className="text-center py-12 bg-gray-50 rounded-xl">
          <Calendar size={48} className="mx-auto text-gray-400 mb-3" />
          <p className="text-gray-600">Aucun événement</p>
          <p className="text-sm text-gray-500">Créez votre premier événement pour commencer</p>
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Nouvel événement</h2>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Titre de l'événement *
                </label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="Réunion d'équipe, Formation, etc."
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Description
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={3}
                  placeholder="Détails de l'événement..."
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Lieu
                </label>
                <input
                  type="text"
                  value={formData.location}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                  placeholder="Salle de réunion, En ligne, Adresse..."
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Date et heure de début *
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={formData.start_time}
                    onChange={(e) => setFormData({ ...formData, start_time: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Date et heure de fin *
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={formData.end_time}
                    onChange={(e) => setFormData({ ...formData, end_time: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.all_day}
                    onChange={(e) => setFormData({ ...formData, all_day: e.target.checked })}
                    className="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                  />
                  <span className="text-sm font-medium text-gray-700">
                    Événement sur toute la journée
                  </span>
                </label>
              </div>

              <div className="flex gap-4 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowForm(false);
                    setFormData({
                      title: '',
                      description: '',
                      location: '',
                      start_time: '',
                      end_time: '',
                      all_day: false
                    });
                  }}
                  className="flex-1 px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="flex-1 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  Créer l'événement
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
