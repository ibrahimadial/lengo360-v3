import { useState, useEffect } from 'react';
import { Plus, BarChart3, Check } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';

interface PollsManagerProps {
  team: any;
}

export default function PollsManager({ team }: PollsManagerProps) {
  const [polls, setPolls] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    question: '',
    options: ['', ''],
    allow_multiple: false,
    closes_at: ''
  });
  const { user } = useAuth();

  useEffect(() => {
    if (team) {
      fetchPolls();
    }
  }, [team]);

  const fetchPolls = async () => {
    if (!team) return;

    try {
      const { data: channels } = await supabase
        .from('workplace_channels')
        .select('id')
        .eq('team_id', team.id);

      if (!channels || channels.length === 0) return;

      const channelIds = channels.map(c => c.id);

      const { data: postsData } = await supabase
        .from('workplace_posts')
        .select(`
          *,
          workplace_polls(
            *,
            workplace_poll_votes(user_id, option_index)
          )
        `)
        .eq('post_type', 'poll')
        .eq('archived', false)
        .in('channel_id', channelIds)
        .order('created_at', { ascending: false });

      if (!postsData || postsData.length === 0) {
        setPolls([]);
        return;
      }

      // Fetch authors separately
      const authorIds = [...new Set(postsData.map(p => p.author_id).filter(Boolean))];
      const { data: authors } = await supabase
        .from('profiles')
        .select('id, first_name, last_name')
        .in('id', authorIds);

      const authorsMap = new Map(authors?.map(a => [a.id, a]) || []);

      // Map data to add author and full_name
      const mappedData = postsData.map(post => ({
        ...post,
        author: post.author_id && authorsMap.has(post.author_id) ? {
          ...authorsMap.get(post.author_id),
          full_name: `${authorsMap.get(post.author_id)?.first_name || ''} ${authorsMap.get(post.author_id)?.last_name || ''}`.trim() || 'Auteur'
        } : null
      }));

      setPolls(mappedData);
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
          content: formData.question,
          post_type: 'poll'
        }])
        .select()
        .single();

      if (postError) throw postError;

      await supabase
        .from('workplace_polls')
        .insert([{
          post_id: postData.id,
          question: formData.question,
          options: formData.options.filter(opt => opt.trim() !== ''),
          allow_multiple: formData.allow_multiple,
          closes_at: formData.closes_at || null
        }]);

      setFormData({
        question: '',
        options: ['', ''],
        allow_multiple: false,
        closes_at: ''
      });
      setShowForm(false);
      fetchPolls();
    } catch (error: any) {
      alert('Erreur: ' + error.message);
    }
  };

  const handleVote = async (pollId: string, optionIndex: number) => {
    if (!user) return;

    try {
      const poll = polls.find(p => p.workplace_polls[0]?.id === pollId)?.workplace_polls[0];
      if (!poll) return;

      const hasVoted = poll.workplace_poll_votes?.some((v: any) => v.user_id === user.id);

      if (hasVoted && !poll.allow_multiple) {
        await supabase
          .from('workplace_poll_votes')
          .delete()
          .eq('poll_id', pollId)
          .eq('user_id', user.id);
      }

      await supabase
        .from('workplace_poll_votes')
        .insert([{
          poll_id: pollId,
          user_id: user.id,
          option_index: optionIndex
        }]);

      fetchPolls();
    } catch (error: any) {
    }
  };

  const calculateResults = (poll: any) => {
    const votes = poll.workplace_poll_votes || [];
    const total = votes.length;
    const results: { [key: number]: number } = {};

    votes.forEach((vote: any) => {
      results[vote.option_index] = (results[vote.option_index] || 0) + 1;
    });

    return { results, total };
  };

  const userHasVoted = (poll: any) => {
    return poll.workplace_poll_votes?.some((v: any) => v.user_id === user?.id);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto p-6">
      <div className="max-w-4xl mx-auto">
        <div className="mb-6">
          <button
            onClick={() => setShowForm(true)}
            className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            <Plus size={20} />
            Créer un sondage
          </button>
        </div>

        <div className="space-y-6">
          {polls.map((post) => {
            const poll = post.workplace_polls?.[0];
            if (!poll) return null;

            const { results, total } = calculateResults(poll);
            const hasVoted = userHasVoted(poll);

            return (
              <div key={post.id} className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                <div className="flex items-start gap-3 mb-4">
                  <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                    <BarChart3 size={20} className="text-purple-600" />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-gray-900 mb-1">{poll.question}</h3>
                    <p className="text-sm text-gray-500">
                      Par {post.author?.full_name} • {total} vote{total > 1 ? 's' : ''}
                      {hasVoted && <span className="ml-2 text-green-600">• Vous avez voté</span>}
                    </p>
                  </div>
                </div>

                <div className="space-y-3">
                  {poll.options.map((option: string, index: number) => {
                    const votes = results[index] || 0;
                    const percentage = total > 0 ? (votes / total) * 100 : 0;

                    return (
                      <button
                        key={index}
                        onClick={() => handleVote(poll.id, index)}
                        className="w-full text-left"
                      >
                        <div className="relative">
                          <div
                            className="absolute inset-0 bg-blue-100 rounded-lg transition-all"
                            style={{ width: `${percentage}%` }}
                          ></div>
                          <div className="relative flex items-center justify-between px-4 py-3 rounded-lg border-2 border-gray-200 hover:border-blue-400 transition-colors">
                            <span className="font-medium text-gray-900">{option}</span>
                            <div className="flex items-center gap-3">
                              <span className="text-sm text-gray-600">{votes} vote{votes > 1 ? 's' : ''}</span>
                              <span className="text-sm font-semibold text-blue-600 min-w-[3rem] text-right">
                                {percentage.toFixed(0)}%
                              </span>
                              {userHasVoted(poll) && poll.workplace_poll_votes?.some((v: any) =>
                                v.user_id === user?.id && v.option_index === index
                              ) && (
                                <Check size={20} className="text-green-600" />
                              )}
                            </div>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {poll.closes_at && (
                  <p className="text-sm text-gray-500 mt-4">
                    Se termine le {new Date(poll.closes_at).toLocaleDateString('fr-FR')}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        {polls.length === 0 && (
          <div className="text-center py-12 bg-white rounded-xl border border-gray-200">
            <BarChart3 size={48} className="mx-auto text-gray-400 mb-3" />
            <p className="text-gray-600">Aucun sondage</p>
            <p className="text-sm text-gray-500">Créez votre premier sondage pour recueillir les avis</p>
          </div>
        )}

        {showForm && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full p-6">
              <h2 className="text-2xl font-bold text-gray-900 mb-6">Créer un sondage</h2>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Question *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.question}
                    onChange={(e) => setFormData({ ...formData, question: e.target.value })}
                    placeholder="Quelle est votre question ?"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Options de réponse
                  </label>
                  {formData.options.map((option, index) => (
                    <input
                      key={index}
                      type="text"
                      value={option}
                      onChange={(e) => {
                        const newOptions = [...formData.options];
                        newOptions[index] = e.target.value;
                        setFormData({ ...formData, options: newOptions });
                      }}
                      placeholder={`Option ${index + 1}`}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 mb-2"
                    />
                  ))}
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, options: [...formData.options, ''] })}
                    className="text-blue-600 text-sm hover:underline"
                  >
                    + Ajouter une option
                  </button>
                </div>

                <div>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={formData.allow_multiple}
                      onChange={(e) => setFormData({ ...formData, allow_multiple: e.target.checked })}
                      className="w-4 h-4 text-blue-600 rounded"
                    />
                    <span className="text-sm text-gray-700">Permettre plusieurs réponses</span>
                  </label>
                </div>

                <div className="flex gap-4 pt-4">
                  <button
                    type="button"
                    onClick={() => setShowForm(false)}
                    className="flex-1 px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    className="flex-1 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                  >
                    Créer le sondage
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
