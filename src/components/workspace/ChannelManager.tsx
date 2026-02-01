import { useState } from 'react';
import { Plus, Hash, Lock, MessageCircle, Pin, Trash2 } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';

interface ChannelManagerProps {
  team: any;
  channels: any[];
  onChannelsChange: () => void;
}

export default function ChannelManager({ team, channels, onChannelsChange }: ChannelManagerProps) {
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    type: 'discussion' as 'general' | 'announcements' | 'discussion' | 'project',
    is_private: false
  });
  const { user } = useAuth();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    try {
      const { error } = await supabase
        .from('workplace_channels')
        .insert([{
          ...formData,
          team_id: team.id,
          created_by: user.id
        }]);

      if (error) throw error;

      setFormData({
        name: '',
        description: '',
        type: 'discussion',
        is_private: false
      });
      setShowForm(false);
      onChannelsChange();
    } catch (error: any) {
      alert('Erreur: ' + error.message);
    }
  };

  const handleDeleteChannel = async (channelId: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer ce canal ? Toutes les publications seront perdues.')) return;

    try {
      const { error } = await supabase
        .from('workplace_channels')
        .delete()
        .eq('id', channelId);

      if (error) throw error;

      onChannelsChange();
    } catch (error: any) {
      alert('Erreur: ' + error.message);
    }
  };

  const getChannelTypeIcon = (type: string) => {
    switch (type) {
      case 'announcements':
        return <Pin size={20} className="text-yellow-600" />;
      case 'project':
        return <MessageCircle size={20} className="text-green-600" />;
      default:
        return <Hash size={20} className="text-blue-600" />;
    }
  };

  const getChannelTypeLabel = (type: string) => {
    switch (type) {
      case 'announcements':
        return 'Annonces';
      case 'project':
        return 'Projet';
      case 'general':
        return 'Général';
      default:
        return 'Discussion';
    }
  };

  if (!team) {
    return (
      <div className="p-6 text-center">
        <p className="text-gray-600">Chargement...</p>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Canaux de {team.name}</h2>
          <p className="text-gray-600 mt-1">Organisez vos conversations par thème</p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          <Plus size={20} />
          Nouveau canal
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {channels.map((channel) => (
          <div key={channel.id} className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center">
                  {channel.is_private ? (
                    <Lock size={24} className="text-gray-600" />
                  ) : (
                    getChannelTypeIcon(channel.type)
                  )}
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">#{channel.name}</h3>
                  <div className="text-xs text-gray-500">
                    {getChannelTypeLabel(channel.type)}
                    {channel.is_private && ' • Privé'}
                  </div>
                </div>
              </div>
              {channel.name !== 'general' && (
                <button
                  onClick={() => handleDeleteChannel(channel.id)}
                  className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                  title="Supprimer"
                >
                  <Trash2 size={16} />
                </button>
              )}
            </div>

            <p className="text-gray-600 text-sm mb-4 line-clamp-2">
              {channel.description || 'Aucune description'}
            </p>

            <div className="pt-4 border-t border-gray-200">
              <div className="text-sm text-gray-500">
                Créé le {new Date(channel.created_at).toLocaleDateString('fr-FR')}
              </div>
            </div>
          </div>
        ))}
      </div>

      {channels.length === 0 && (
        <div className="text-center py-12 bg-gray-50 rounded-xl">
          <Hash size={48} className="mx-auto text-gray-400 mb-3" />
          <p className="text-gray-600">Aucun canal</p>
          <p className="text-sm text-gray-500">Créez votre premier canal pour commencer</p>
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full p-6">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Nouveau canal</h2>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Nom du canal *
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value.toLowerCase().replace(/\s+/g, '-') })}
                  placeholder="projets, discussions, annonces..."
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Le nom sera en minuscules sans espaces
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Description
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={3}
                  placeholder="À quoi sert ce canal ?"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Type de canal *
                </label>
                <select
                  value={formData.type}
                  onChange={(e) => setFormData({ ...formData, type: e.target.value as any })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="discussion">Discussion</option>
                  <option value="announcements">Annonces</option>
                  <option value="project">Projet</option>
                  <option value="general">Général</option>
                </select>
              </div>

              <div>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.is_private}
                    onChange={(e) => setFormData({ ...formData, is_private: e.target.checked })}
                    className="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                  />
                  <span className="text-sm font-medium text-gray-700">
                    Canal privé (accessible uniquement sur invitation)
                  </span>
                </label>
              </div>

              <div className="flex gap-4 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowForm(false);
                    setFormData({
                      name: '',
                      description: '',
                      type: 'discussion',
                      is_private: false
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
                  Créer le canal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
