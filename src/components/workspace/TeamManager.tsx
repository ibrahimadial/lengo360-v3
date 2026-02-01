import { useState } from 'react';
import { Plus, Users, Lock, Globe, Edit2, Trash2, UserPlus } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';

interface TeamManagerProps {
  teams: any[];
  onTeamsChange: () => void;
}

export default function TeamManager({ teams, onTeamsChange }: TeamManagerProps) {
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    type: 'public' as 'public' | 'private'
  });
  const { user } = useAuth();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    try {
      const { data: profileData } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (!profileData?.company_id) return;

      const { data: teamData, error: teamError } = await supabase
        .from('workplace_teams')
        .insert([{
          ...formData,
          company_id: profileData.company_id,
          created_by: user.id
        }])
        .select()
        .single();

      if (teamError) throw teamError;

      await supabase
        .from('workplace_team_members')
        .insert([{
          team_id: teamData.id,
          user_id: user.id,
          role: 'admin'
        }]);

      await supabase
        .from('workplace_channels')
        .insert([{
          team_id: teamData.id,
          name: 'general',
          description: 'Canal général pour toute l\'équipe',
          type: 'general',
          is_private: false,
          created_by: user.id
        }]);

      setFormData({ name: '', description: '', type: 'public' });
      setShowForm(false);
      onTeamsChange();
    } catch (error: any) {
      alert('Erreur: ' + error.message);
    }
  };

  const handleDeleteTeam = async (teamId: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer cette équipe ? Toutes les données associées seront perdues.')) return;

    try {
      const { error } = await supabase
        .from('workplace_teams')
        .delete()
        .eq('id', teamId);

      if (error) throw error;

      onTeamsChange();
    } catch (error: any) {
      alert('Erreur: ' + error.message);
    }
  };

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Gestion des équipes</h2>
          <p className="text-gray-600 mt-1">Créez et gérez vos équipes de travail</p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          <Plus size={20} />
          Nouvelle équipe
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {teams.map((team) => (
          <div key={team.id} className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                {team.avatar_url ? (
                  <img
                    src={team.avatar_url}
                    alt={team.name}
                    className="w-12 h-12 rounded-lg object-cover"
                  />
                ) : (
                  <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                    <Users size={24} className="text-blue-600" />
                  </div>
                )}
                <div>
                  <h3 className="font-semibold text-gray-900">{team.name}</h3>
                  <div className="flex items-center gap-1 text-sm text-gray-500">
                    {team.type === 'private' ? (
                      <>
                        <Lock size={14} />
                        <span>Privée</span>
                      </>
                    ) : (
                      <>
                        <Globe size={14} />
                        <span>Publique</span>
                      </>
                    )}
                  </div>
                </div>
              </div>
              <div className="flex gap-1">
                <button
                  onClick={() => handleDeleteTeam(team.id)}
                  className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                  title="Supprimer"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>

            <p className="text-gray-600 text-sm mb-4 line-clamp-2">
              {team.description || 'Aucune description'}
            </p>

            <div className="flex items-center justify-between pt-4 border-t border-gray-200">
              <div className="text-sm text-gray-500">
                {team.workplace_team_members?.length || 0} membre(s)
              </div>
              <button className="flex items-center gap-1 px-3 py-1 text-blue-600 hover:bg-blue-50 rounded-lg text-sm">
                <UserPlus size={16} />
                Inviter
              </button>
            </div>
          </div>
        ))}
      </div>

      {teams.length === 0 && (
        <div className="text-center py-12 bg-gray-50 rounded-xl">
          <Users size={48} className="mx-auto text-gray-400 mb-3" />
          <p className="text-gray-600">Aucune équipe</p>
          <p className="text-sm text-gray-500">Créez votre première équipe pour commencer</p>
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full p-6">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Nouvelle équipe</h2>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Nom de l'équipe *
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Marketing, Développement, Support..."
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
                  placeholder="Décrivez l'objectif de cette équipe..."
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Type d'équipe *
                </label>
                <div className="grid grid-cols-2 gap-4">
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, type: 'public' })}
                    className={`flex items-center gap-3 p-4 border-2 rounded-lg ${
                      formData.type === 'public'
                        ? 'border-blue-600 bg-blue-50'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <Globe size={24} className="text-blue-600" />
                    <div className="text-left">
                      <div className="font-semibold text-gray-900">Publique</div>
                      <div className="text-xs text-gray-600">Visible par tous</div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, type: 'private' })}
                    className={`flex items-center gap-3 p-4 border-2 rounded-lg ${
                      formData.type === 'private'
                        ? 'border-blue-600 bg-blue-50'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <Lock size={24} className="text-blue-600" />
                    <div className="text-left">
                      <div className="font-semibold text-gray-900">Privée</div>
                      <div className="text-xs text-gray-600">Sur invitation</div>
                    </div>
                  </button>
                </div>
              </div>

              <div className="flex gap-4 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowForm(false);
                    setFormData({ name: '', description: '', type: 'public' });
                  }}
                  className="flex-1 px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="flex-1 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  Créer l'équipe
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
