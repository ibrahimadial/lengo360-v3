import { useState, useEffect } from 'react';
import { MessageCircle, Trash2, Archive, ArchiveX } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';

interface PostsFeedProps {
  channel: any;
  team: any;
  employees: any[];
  onMentionsChange: () => void;
  isAdmin: boolean;
  departmentFilter?: string | null;
}

export default function PostsFeed({ channel, team, employees, onMentionsChange, isAdmin, departmentFilter }: PostsFeedProps) {
  const [posts, setPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedPostId, setExpandedPostId] = useState<string | null>(null);
  const [comments, setComments] = useState<{ [key: string]: any[] }>({});
  const [newComment, setNewComment] = useState<{ [key: string]: string }>({});
  const [visibleCount, setVisibleCount] = useState(4);
  const [showArchived, setShowArchived] = useState(false);
  const { user } = useAuth();

  useEffect(() => {
    if (channel?.id || departmentFilter) {
      fetchPosts();
      setVisibleCount(4);
    }
  }, [channel?.id, showArchived, departmentFilter]);

  const fetchPosts = async () => {
    if (!channel && !departmentFilter) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      let query = supabase
        .from('workplace_posts')
        .select('*')
        .eq('archived', showArchived);

      // Filtrer par canal si spécifié
      if (channel?.id) {
        query = query.eq('channel_id', channel.id);
      }

      // Filtrer par département si spécifié
      if (departmentFilter) {
        query = query.eq('department_id', departmentFilter);
      }

      const { data: postsData } = await query.order('created_at', { ascending: false });

      if (!postsData || postsData.length === 0) {
        setPosts([]);
        setLoading(false);
        return;
      }

      // Fetch authors separately
      const authorIds = [...new Set(postsData.map(p => p.author_id).filter(Boolean))];
      const { data: authors } = await supabase
        .from('profiles')
        .select('id, first_name, last_name, avatar_url')
        .in('id', authorIds);

      const authorsMap = new Map(authors?.map(a => [a.id, a]) || []);

      // Map posts to add author and full_name
      const mappedPostsData = postsData.map(post => ({
        ...post,
        author: post.author_id && authorsMap.has(post.author_id) ? {
          ...authorsMap.get(post.author_id),
          full_name: `${authorsMap.get(post.author_id)?.first_name || ''} ${authorsMap.get(post.author_id)?.last_name || ''}`.trim() || 'Auteur'
        } : null
      }));

      const postsWithDetails = await Promise.all(
        mappedPostsData.map(async (post) => {
          const { count: commentsCount } = await supabase
            .from('workplace_comments')
            .select('*', { count: 'exact', head: true })
            .eq('post_id', post.id);

          const { data: reactions } = await supabase
            .from('workplace_reactions')
            .select('reaction_type, user_id')
            .eq('target_type', 'post')
            .eq('target_id', post.id);

          return {
            ...post,
            workplace_comments: [{ count: commentsCount || 0 }],
            workplace_reactions: reactions || []
          };
        })
      );

      setPosts(postsWithDetails);
    } catch (error: any) {
    } finally {
      setLoading(false);
    }
  };

  const handleReaction = async (postId: string, emoji: string) => {
    if (!user) return;

    try {
      const existingReaction = await supabase
        .from('workplace_reactions')
        .select('*')
        .eq('target_type', 'post')
        .eq('target_id', postId)
        .eq('user_id', user.id)
        .eq('reaction_type', emoji)
        .maybeSingle();

      if (existingReaction.data) {
        await supabase
          .from('workplace_reactions')
          .delete()
          .eq('id', existingReaction.data.id);
      } else {
        await supabase
          .from('workplace_reactions')
          .insert([{
            target_type: 'post',
            target_id: postId,
            user_id: user.id,
            reaction_type: emoji
          }]);
      }

      fetchPosts();
    } catch (error: any) {
    }
  };

  const handleDeletePost = async (postId: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer cette publication ?')) return;

    try {
      const { error } = await supabase
        .from('workplace_posts')
        .delete()
        .eq('id', postId);

      if (error) throw error;

      fetchPosts();
    } catch (error: any) {
      alert('Erreur: ' + error.message);
    }
  };

  const fetchComments = async (postId: string) => {
    try {
      const { data } = await supabase
        .from('workplace_comments')
        .select('*')
        .eq('post_id', postId)
        .is('parent_comment_id', null)
        .order('created_at', { ascending: true });

      if (!data || data.length === 0) {
        setComments(prev => ({ ...prev, [postId]: [] }));
        return;
      }

      // Fetch authors separately
      const authorIds = [...new Set(data.map(c => c.author_id).filter(Boolean))];
      const { data: authors } = await supabase
        .from('profiles')
        .select('id, first_name, last_name, avatar_url')
        .in('id', authorIds);

      const authorsMap = new Map(authors?.map(a => [a.id, a]) || []);

      // Map comments to add author and full_name
      const mappedComments = data.map(comment => ({
        ...comment,
        author: comment.author_id && authorsMap.has(comment.author_id) ? {
          ...authorsMap.get(comment.author_id),
          full_name: `${authorsMap.get(comment.author_id)?.first_name || ''} ${authorsMap.get(comment.author_id)?.last_name || ''}`.trim() || 'Auteur'
        } : null
      }));

      setComments(prev => ({ ...prev, [postId]: mappedComments }));
    } catch (error: any) {
    }
  };

  const handleToggleComments = async (postId: string) => {
    if (expandedPostId === postId) {
      setExpandedPostId(null);
    } else {
      setExpandedPostId(postId);
      if (!comments[postId]) {
        await fetchComments(postId);
      }
    }
  };

  const handleAddComment = async (postId: string) => {
    if (!user || !newComment[postId]?.trim()) return;

    try {
      const { error } = await supabase
        .from('workplace_comments')
        .insert([{
          post_id: postId,
          author_id: user.id,
          content: newComment[postId].trim()
        }]);

      if (error) throw error;

      setNewComment(prev => ({ ...prev, [postId]: '' }));
      await fetchComments(postId);
      await fetchPosts();
    } catch (error: any) {
      alert('Erreur lors de l\'ajout du commentaire');
    }
  };

  const handleDeleteComment = async (commentId: string, postId: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer ce commentaire ?')) return;

    try {
      const { error } = await supabase
        .from('workplace_comments')
        .delete()
        .eq('id', commentId);

      if (error) throw error;

      await fetchComments(postId);
      await fetchPosts();
    } catch (error: any) {
    }
  };

  const groupReactions = (reactions: any[]) => {
    const grouped: { [key: string]: { count: number; users: string[] } } = {};

    reactions.forEach(reaction => {
      if (!grouped[reaction.reaction_type]) {
        grouped[reaction.reaction_type] = { count: 0, users: [] };
      }
      grouped[reaction.reaction_type].count++;
      grouped[reaction.reaction_type].users.push(reaction.user_id);
    });

    return grouped;
  };

  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor(diff / (1000 * 60));

    if (minutes < 1) return 'À l\'instant';
    if (minutes < 60) return `Il y a ${minutes} min`;
    if (hours < 24) return `Il y a ${hours}h`;

    return date.toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!channel) {
    return (
      <div className="flex items-center justify-center h-full bg-gray-50">
        <div className="text-center">
          <p className="text-gray-600">Sélectionnez un canal pour commencer</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-gray-50">
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-gray-900">#{channel.name}</h2>
            <p className="text-sm text-gray-600">{channel.description}</p>
          </div>
          <button
            onClick={() => setShowArchived(!showArchived)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg border transition-colors ${
              showArchived
                ? 'bg-gray-100 border-gray-300 text-gray-700'
                : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
            }`}
            title={showArchived ? 'Voir les posts actifs' : 'Voir les posts archivés (>30 jours)'}
          >
            {showArchived ? <ArchiveX size={18} /> : <Archive size={18} />}
            <span className="text-sm font-medium">
              {showArchived ? 'Posts archivés' : 'Voir archives'}
            </span>
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-6">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          {posts.slice(0, visibleCount).map((post) => {
            const reactions = groupReactions(post.workplace_reactions || []);
            const userReacted = (emoji: string) =>
              reactions[emoji]?.users?.includes(user?.id || '');

            return (
              <div
                key={post.id}
                className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 h-fit"
              >
                <div className="flex items-start gap-4">
                  {post.author?.avatar_url ? (
                    <img
                      src={post.author.avatar_url}
                      alt={post.author.full_name}
                      className="w-10 h-10 rounded-full object-cover"
                    />
                  ) : (
                    <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                      <span className="text-blue-600 font-semibold">
                        {post.author?.full_name?.charAt(0) || 'U'}
                      </span>
                    </div>
                  )}

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-gray-900">
                            {post.author?.full_name || 'Utilisateur'}
                          </span>
                          {post.archived && (
                            <span className="px-2 py-0.5 bg-gray-100 text-gray-600 text-xs rounded-full border border-gray-300 flex items-center gap-1">
                              <Archive size={12} />
                              Archivé
                            </span>
                          )}
                        </div>
                        <div className="text-sm text-gray-500">
                          {formatTimestamp(post.created_at)}
                          {post.archived && post.archived_at && (
                            <span className="ml-2 text-gray-400">
                              • Archivé le {formatTimestamp(post.archived_at)}
                            </span>
                          )}
                        </div>
                      </div>

                      {post.author_id === user?.id && (
                        <div className="flex gap-1">
                          <button
                            onClick={() => handleDeletePost(post.id)}
                            className="p-1 text-gray-600 hover:bg-gray-100 rounded"
                            title="Supprimer"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="text-gray-800 whitespace-pre-wrap mb-4">
                      {post.content}
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="flex gap-1">
                        {['👍', '❤️', '😊', '🎉'].map((emoji) => (
                          <button
                            key={emoji}
                            onClick={() => handleReaction(post.id, emoji)}
                            className={`px-2 py-1 rounded-lg text-sm ${
                              userReacted(emoji)
                                ? 'bg-blue-100 text-blue-600'
                                : 'hover:bg-gray-100'
                            }`}
                          >
                            {emoji}
                            {reactions[emoji] && (
                              <span className="ml-1 text-xs text-gray-600">
                                {reactions[emoji].count}
                              </span>
                            )}
                          </button>
                        ))}
                      </div>

                      <button
                        onClick={() => handleToggleComments(post.id)}
                        className="flex items-center gap-1 px-3 py-1 text-gray-600 hover:bg-gray-100 rounded-lg text-sm"
                      >
                        <MessageCircle size={16} />
                        {post.workplace_comments?.[0]?.count || 0} commentaire(s)
                      </button>
                    </div>

                    {expandedPostId === post.id && (
                      <div className="mt-4 pt-4 border-t border-gray-200">
                        <div className="space-y-3 mb-4">
                          {comments[post.id]?.map((comment) => (
                            <div key={comment.id} className="flex gap-3">
                              {comment.author?.avatar_url ? (
                                <img
                                  src={comment.author.avatar_url}
                                  alt={comment.author.full_name}
                                  className="w-8 h-8 rounded-full object-cover"
                                />
                              ) : (
                                <div className="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center flex-shrink-0">
                                  <span className="text-gray-600 text-sm font-semibold">
                                    {comment.author?.full_name?.charAt(0) || 'U'}
                                  </span>
                                </div>
                              )}
                              <div className="flex-1 bg-gray-100 rounded-lg px-3 py-2">
                                <div className="flex items-center justify-between mb-1">
                                  <span className="text-sm font-semibold text-gray-900">
                                    {comment.author?.full_name || 'Utilisateur'}
                                  </span>
                                  <div className="flex items-center gap-2">
                                    <span className="text-xs text-gray-500">
                                      {formatTimestamp(comment.created_at)}
                                    </span>
                                    {comment.author_id === user?.id && (
                                      <button
                                        onClick={() => handleDeleteComment(comment.id, post.id)}
                                        className="p-1 text-red-600 hover:bg-red-50 rounded"
                                        title="Supprimer"
                                      >
                                        <Trash2 size={12} />
                                      </button>
                                    )}
                                  </div>
                                </div>
                                <p className="text-sm text-gray-800">{comment.content}</p>
                              </div>
                            </div>
                          ))}
                          {comments[post.id]?.length === 0 && (
                            <p className="text-sm text-gray-500 text-center py-2">
                              Aucun commentaire
                            </p>
                          )}
                        </div>

                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={newComment[post.id] || ''}
                            onChange={(e) => setNewComment(prev => ({ ...prev, [post.id]: e.target.value }))}
                            onKeyPress={(e) => {
                              if (e.key === 'Enter' && !e.shiftKey) {
                                e.preventDefault();
                                handleAddComment(post.id);
                              }
                            }}
                            placeholder="Écrire un commentaire..."
                            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
                          />
                          <button
                            onClick={() => handleAddComment(post.id)}
                            disabled={!newComment[post.id]?.trim()}
                            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                          >
                            Envoyer
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
          </div>

          {posts.length > visibleCount && (
            <div className="text-center mt-6">
              <button
                onClick={() => setVisibleCount(prev => prev + 4)}
                className="px-8 py-3 bg-white border-2 border-blue-600 text-blue-600 rounded-lg hover:bg-blue-50 font-medium transition-colors shadow-sm"
              >
                Charger plus de discussions
              </button>
            </div>
          )}

          {posts.length === 0 && (
            <div className="text-center py-12 bg-white rounded-xl border border-gray-200">
              <MessageCircle size={48} className="mx-auto text-gray-400 mb-3" />
              <p className="text-gray-600">Aucune publication pour le moment</p>
              <p className="text-sm text-gray-500">Soyez le premier à publier quelque chose!</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
