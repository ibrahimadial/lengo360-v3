import { useState, useEffect } from 'react';
import { Plus, Phone, Mail, MessageSquare, Calendar, Video } from 'lucide-react';
import { supabase } from '../../lib/supabase';

export default function InteractionsManager() {
  const [interactions, setInteractions] = useState<any[]>([]);
  const [contacts, setContacts] = useState<any[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    contact_id: '',
    type: 'call',
    subject: '',
    description: '',
    outcome: '',
    duration_minutes: '',
    completed_at: new Date().toISOString().slice(0, 16)
  });

  useEffect(() => {
    fetchData();
  }, []);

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

      const [intResult, contactsResult] = await Promise.all([
        supabase
          .from('crm_interactions')
          .select('*, contact:crm_contacts!inner(*)')
          .eq('company_id', profile.company_id)
          .neq('contact.organization', 'Lengo360 Platform')
          .order('completed_at', { ascending: false })
          .limit(50),
        supabase
          .from('crm_contacts')
          .select('id, first_name, last_name, organization')
          .eq('company_id', profile.company_id)
          .neq('organization', 'Lengo360 Platform')
      ]);

      setInteractions(intResult.data || []);
      setContacts(contactsResult.data || []);
    } catch (error) {
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (!profile?.company_id) return;

      const { data: employee } = await supabase
        .from('employees')
        .select('id')
        .eq('user_id', user.id)
        .eq('company_id', profile.company_id)
        .maybeSingle();

      await supabase.from('crm_interactions').insert([{
        ...formData,
        duration_minutes: formData.duration_minutes ? parseInt(formData.duration_minutes) : null,
        company_id: profile.company_id,
        created_by: employee?.id || null,
        status: 'completed'
      }]);

      setShowForm(false);
      setFormData({
        contact_id: '',
        type: 'call',
        subject: '',
        description: '',
        outcome: '',
        duration_minutes: '',
        completed_at: new Date().toISOString().slice(0, 16)
      });
      await fetchData();
    } catch (error: any) {
      alert(error.message);
    }
  };

  const getTypeIcon = (type: string) => {
    const icons: any = {
      call: Phone,
      email: Mail,
      meeting: Video,
      note: MessageSquare,
      demo: Video
    };
    const Icon = icons[type] || MessageSquare;
    return <Icon size={20} />;
  };

  const getTypeColor = (type: string) => {
    const colors: any = {
      call: 'bg-blue-100 text-blue-700',
      email: 'bg-green-100 text-green-700',
      meeting: 'bg-purple-100 text-purple-700',
      note: 'bg-gray-100 text-gray-700',
      demo: 'bg-orange-100 text-orange-700'
    };
    return colors[type] || colors.note;
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Historique des Interactions</h2>
          <p className="text-gray-600 mt-1">{interactions.length} interactions enregistrées</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg flex items-center gap-2 font-medium"
        >
          <Plus size={20} />
          Nouvelle Interaction
        </button>
      </div>

      {showForm && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-lg font-bold text-gray-900 mb-4">Enregistrer une Interaction</h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Contact *</label>
                <select
                  required
                  value={formData.contact_id}
                  onChange={(e) => setFormData({ ...formData, contact_id: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600"
                >
                  <option value="">Sélectionner</option>
                  {contacts.map(c => (
                    <option key={c.id} value={c.id}>{c.first_name} {c.last_name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Type *</label>
                <select
                  value={formData.type}
                  onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600"
                >
                  <option value="call">Appel</option>
                  <option value="email">Email</option>
                  <option value="meeting">Réunion</option>
                  <option value="note">Note</option>
                  <option value="demo">Démo</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Sujet *</label>
                <input
                  type="text"
                  required
                  value={formData.subject}
                  onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Durée (min)</label>
                <input
                  type="number"
                  value={formData.duration_minutes}
                  onChange={(e) => setFormData({ ...formData, duration_minutes: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Date et heure</label>
              <input
                type="datetime-local"
                value={formData.completed_at}
                onChange={(e) => setFormData({ ...formData, completed_at: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Résultat</label>
              <input
                type="text"
                value={formData.outcome}
                onChange={(e) => setFormData({ ...formData, outcome: e.target.value })}
                placeholder="Rendez-vous pris, Devis envoyé, etc."
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div className="flex gap-4">
              <button type="submit" className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium">
                Enregistrer
              </button>
              <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg">
                Annuler
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="space-y-4">
        {interactions.map((int) => (
          <div key={int.id} className="bg-white rounded-xl border border-gray-200 p-6">
            <div className="flex items-start gap-4">
              <div className={`w-12 h-12 rounded-full flex items-center justify-center ${getTypeColor(int.type)}`}>
                {getTypeIcon(int.type)}
              </div>
              <div className="flex-1">
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <h3 className="font-semibold text-gray-900">{int.subject}</h3>
                    <p className="text-sm text-gray-600">
                      {int.contact && `${int.contact.first_name} ${int.contact.last_name}`}
                      {int.duration_minutes && ` • ${int.duration_minutes} min`}
                    </p>
                  </div>
                  <span className="text-sm text-gray-500">
                    {new Date(int.completed_at).toLocaleString('fr-FR')}
                  </span>
                </div>
                {int.description && <p className="text-gray-700 mb-2">{int.description}</p>}
                {int.outcome && (
                  <div className="inline-block px-3 py-1 bg-green-50 text-green-700 text-sm rounded-full">
                    {int.outcome}
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
