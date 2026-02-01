import { useState, useEffect } from 'react';
import { Plus, Calendar, Search, X } from 'lucide-react';
import { supabase } from '../../lib/supabase';

export default function PartnershipActivitiesManager() {
  const [activities, setActivities] = useState<any[]>([]);
  const [partners, setPartners] = useState<any[]>([]);
  const [filteredActivities, setFilteredActivities] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    partner_id: '',
    activity_type: 'meeting',
    title: '',
    description: '',
    activity_date: new Date().toISOString().split('T')[0],
    participants: '',
    outcome: '',
    follow_up_required: false,
    follow_up_date: '',
    notes: ''
  });

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    filterActivities();
  }, [activities, searchTerm, typeFilter]);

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

      const [activitiesResult, partnersResult] = await Promise.all([
        supabase
          .from('partnership_activities')
          .select(`
            *,
            partner:partners(company_name)
          `)
          .eq('company_id', profile.company_id)
          .order('activity_date', { ascending: false }),
        supabase
          .from('partners')
          .select('id, company_name')
          .eq('company_id', profile.company_id)
          .eq('status', 'active')
          .order('company_name')
      ]);

      if (activitiesResult.error) throw activitiesResult.error;
      setActivities(activitiesResult.data || []);
      setPartners(partnersResult.data || []);
    } catch (error: any) {
    } finally {
      setLoading(false);
    }
  };

  const filterActivities = () => {
    let filtered = activities;

    if (searchTerm) {
      filtered = filtered.filter(a =>
        a.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (a.partner && a.partner.company_name.toLowerCase().includes(searchTerm.toLowerCase()))
      );
    }

    if (typeFilter !== 'all') {
      filtered = filtered.filter(a => a.activity_type === typeFilter);
    }

    setFilteredActivities(filtered);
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

      const activityData = {
        ...formData,
        follow_up_date: formData.follow_up_date || null,
        company_id: profile.company_id,
        created_by: user.id
      };

      const { error } = await supabase
        .from('partnership_activities')
        .insert([activityData]);

      if (error) throw error;

      setShowForm(false);
      resetForm();
      await fetchData();
    } catch (error: any) {
      alert(error.message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer cette activité ?')) return;

    try {
      const { error } = await supabase
        .from('partnership_activities')
        .delete()
        .eq('id', id);

      if (error) throw error;
      await fetchData();
    } catch (error: any) {
      alert(error.message);
    }
  };

  const resetForm = () => {
    setFormData({
      partner_id: '',
      activity_type: 'meeting',
      title: '',
      description: '',
      activity_date: new Date().toISOString().split('T')[0],
      participants: '',
      outcome: '',
      follow_up_required: false,
      follow_up_date: '',
      notes: ''
    });
  };

  const getTypeColor = (type: string) => {
    const colors: any = {
      meeting: 'bg-blue-100 text-blue-700',
      call: 'bg-green-100 text-green-700',
      email: 'bg-purple-100 text-purple-700',
      event: 'bg-orange-100 text-orange-700',
      visit: 'bg-yellow-100 text-yellow-700',
      project: 'bg-red-100 text-red-700'
    };
    return colors[type] || colors.meeting;
  };

  const getTypeLabel = (type: string) => {
    const labels: any = {
      meeting: 'Réunion',
      call: 'Appel',
      email: 'Email',
      event: 'Événement',
      visit: 'Visite',
      project: 'Projet'
    };
    return labels[type] || type;
  };

  if (loading) {
    return <div className="flex items-center justify-center h-64"><div className="text-gray-500">Chargement...</div></div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Activités de Partenariat</h2>
          <p className="text-gray-600 mt-1">{filteredActivities.length} activités</p>
        </div>
        <button
          onClick={() => {
            resetForm();
            setShowForm(!showForm);
          }}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg flex items-center gap-2 font-medium"
        >
          <Plus size={20} />
          Nouvelle Activité
        </button>
      </div>

      {showForm && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-bold text-gray-900">Nouvelle activité</h3>
            <button onClick={() => setShowForm(false)} className="p-2 hover:bg-gray-100 rounded-lg">
              <X size={20} />
            </button>
          </div>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Partenaire <span className="text-red-500">*</span>
                </label>
                <select
                  required
                  value={formData.partner_id}
                  onChange={(e) => setFormData({ ...formData, partner_id: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Sélectionner un partenaire</option>
                  {partners.map(p => (
                    <option key={p.id} value={p.id}>{p.company_name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Type d'activité <span className="text-red-500">*</span>
                </label>
                <select
                  required
                  value={formData.activity_type}
                  onChange={(e) => setFormData({ ...formData, activity_type: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="meeting">Réunion</option>
                  <option value="call">Appel</option>
                  <option value="email">Email</option>
                  <option value="event">Événement</option>
                  <option value="visit">Visite</option>
                  <option value="project">Projet</option>
                </select>
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Titre <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Date <span className="text-red-500">*</span>
                </label>
                <input
                  type="date"
                  required
                  value={formData.activity_date}
                  onChange={(e) => setFormData({ ...formData, activity_date: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Participants</label>
                <input
                  type="text"
                  value={formData.participants}
                  onChange={(e) => setFormData({ ...formData, participants: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="Noms des participants"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">Résultat</label>
                <textarea
                  value={formData.outcome}
                  onChange={(e) => setFormData({ ...formData, outcome: e.target.value })}
                  rows={2}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="md:col-span-2 flex items-center gap-4">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={formData.follow_up_required}
                    onChange={(e) => setFormData({ ...formData, follow_up_required: e.target.checked })}
                    className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-2 focus:ring-blue-500"
                  />
                  <span className="text-sm font-medium text-gray-700">Suivi requis</span>
                </label>

                {formData.follow_up_required && (
                  <div className="flex-1">
                    <input
                      type="date"
                      value={formData.follow_up_date}
                      onChange={(e) => setFormData({ ...formData, follow_up_date: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                )}
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
                <textarea
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  rows={2}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>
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
                onClick={() => setShowForm(false)}
                className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
              >
                Annuler
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="bg-white rounded-xl border border-gray-200 p-4">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="Rechercher une activité..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">Tous les types</option>
            <option value="meeting">Réunion</option>
            <option value="call">Appel</option>
            <option value="email">Email</option>
            <option value="event">Événement</option>
            <option value="visit">Visite</option>
            <option value="project">Projet</option>
          </select>
        </div>
      </div>

      <div className="space-y-4">
        {filteredActivities.map((activity) => (
          <div key={activity.id} className="bg-white rounded-xl border border-gray-200 p-6 hover:shadow-lg transition-shadow">
            <div className="flex items-start justify-between mb-4">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <Calendar size={20} className="text-blue-600" />
                  <h3 className="text-lg font-bold text-gray-900">{activity.title}</h3>
                  <span className={`px-3 py-1 text-sm rounded-full font-medium ${getTypeColor(activity.activity_type)}`}>
                    {getTypeLabel(activity.activity_type)}
                  </span>
                  {activity.follow_up_required && (
                    <span className="px-3 py-1 text-sm rounded-full font-medium bg-orange-100 text-orange-700">
                      Suivi requis
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-4 text-sm text-gray-600">
                  <span>{new Date(activity.activity_date).toLocaleDateString('fr-FR')}</span>
                  {activity.partner && (
                    <>
                      <span>•</span>
                      <span>{activity.partner.company_name}</span>
                    </>
                  )}
                </div>
              </div>
              <button
                onClick={() => handleDelete(activity.id)}
                className="px-3 py-1 text-red-600 hover:bg-red-50 rounded-lg"
              >
                Supprimer
              </button>
            </div>

            {activity.description && (
              <p className="text-gray-700 mb-3">{activity.description}</p>
            )}

            {activity.participants && (
              <div className="text-sm mb-3">
                <span className="text-gray-600">Participants: </span>
                <span className="text-gray-900">{activity.participants}</span>
              </div>
            )}

            {activity.outcome && (
              <div className="bg-green-50 border border-green-200 rounded-lg p-3 mb-3">
                <div className="text-sm font-medium text-green-900 mb-1">Résultat:</div>
                <div className="text-sm text-green-800">{activity.outcome}</div>
              </div>
            )}

            {activity.follow_up_required && activity.follow_up_date && (
              <div className="border-t border-gray-200 pt-3 text-sm text-orange-600">
                Suivi prévu le: {new Date(activity.follow_up_date).toLocaleDateString('fr-FR')}
              </div>
            )}
          </div>
        ))}
      </div>

      {filteredActivities.length === 0 && (
        <div className="text-center py-12 bg-gray-50 rounded-xl">
          <Calendar size={48} className="mx-auto text-gray-400 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">Aucune activité trouvée</h3>
          <p className="text-gray-600">Commencez par enregistrer votre première activité</p>
        </div>
      )}
    </div>
  );
}
