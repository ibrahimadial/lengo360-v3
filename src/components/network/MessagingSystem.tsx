import { useState, useEffect } from 'react';
import { Send, MessageCircle, Check, Bot, Plus, X, Search } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useSubscription } from '../../hooks/useSubscription';
import { navigateToPage } from '../../utils/navigation';
import PaywallCard from './PaywallCard';
import SubscriptionBadge from './SubscriptionBadge';
import YiriAIAssistant from './YiriAIAssistant';

interface MessagingSystemProps {
  initialTab?: 'messages' | 'yiri-ai';
}

export default function MessagingSystem({ initialTab = 'messages' }: MessagingSystemProps) {
  const [activeTab, setActiveTab] = useState<'messages' | 'yiri-ai'>(initialTab);
  const [conversations, setConversations] = useState<any[]>([]);
  const [selectedConversation, setSelectedConversation] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [currentCompanyId, setCurrentCompanyId] = useState('');
  const [loading, setLoading] = useState(true);
  const [hasNetworkPack, setHasNetworkPack] = useState(false);
  const { subscription, startSubscription } = useSubscription();
  const [showNewConversationModal, setShowNewConversationModal] = useState(false);
  const [availableCompanies, setAvailableCompanies] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    checkNetworkPack();
    fetchConversations();
  }, []);

  const checkNetworkPack = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (!profile?.company_id) return;

      const { data: packData, error: packError } = await supabase
        .from('company_network_packs')
        .select(`
          *,
          network_packs!inner(slug, name)
        `)
        .eq('company_id', profile.company_id)
        .in('status', ['active', 'cancelled'])
        .gte('expires_at', new Date().toISOString())
        .maybeSingle();

      if (packError) {
        return;
      }

      const packSlug = packData?.network_packs?.slug;
      setHasNetworkPack(packSlug === 'bate' || packSlug === 'nimba-verified');
    } catch (error) {
    }
  };

  useEffect(() => {
    if (selectedConversation) {
      fetchMessages(selectedConversation.id);
    }
  }, [selectedConversation]);

  const fetchConversations = async () => {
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

      const { data, error } = await supabase
        .from('conversations')
        .select(`
          *,
          company1:companies!conversations_company1_id_fkey(id, name, logo_url),
          company2:companies!conversations_company2_id_fkey(id, name, logo_url)
        `)
        .or(`company1_id.eq.${profile.company_id},company2_id.eq.${profile.company_id}`)
        .order('last_message_at', { ascending: false });

      if (error) throw error;
      setConversations(data || []);
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  const fetchMessages = async (conversationId: string) => {
    try {
      const { data, error } = await supabase
        .from('messages')
        .select('*')
        .eq('conversation_id', conversationId)
        .order('created_at', { ascending: true });

      if (error) throw error;
      setMessages(data || []);

      await supabase
        .from('messages')
        .update({ read: true, read_at: new Date().toISOString() })
        .eq('conversation_id', conversationId)
        .neq('sender_company_id', currentCompanyId)
        .eq('read', false);
    } catch (error) {
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedConversation) return;

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { error } = await supabase
        .from('messages')
        .insert([{
          conversation_id: selectedConversation.id,
          sender_company_id: currentCompanyId,
          sender_user_id: user.id,
          content: newMessage
        }]);

      if (error) throw error;

      await supabase
        .from('conversations')
        .update({ last_message_at: new Date().toISOString() })
        .eq('id', selectedConversation.id);

      setNewMessage('');
      await fetchMessages(selectedConversation.id);
      await fetchConversations();
    } catch (error: any) {
      alert(error.message || 'Erreur lors de l\'envoi du message');
    }
  };

  const getOtherCompany = (conversation: any) => {
    return conversation.company1_id === currentCompanyId
      ? conversation.company2
      : conversation.company1;
  };

  const fetchAvailableCompanies = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (!profile?.company_id) return;

      const { data: connections } = await supabase
        .from('network_connections')
        .select(`
          *,
          company1:companies!network_connections_company1_id_fkey(id, name, logo_url),
          company2:companies!network_connections_company2_id_fkey(id, name, logo_url)
        `)
        .or(`company1_id.eq.${profile.company_id},company2_id.eq.${profile.company_id}`)
        .eq('status', 'connected');

      if (connections) {
        const companies = connections.map(conn =>
          conn.company1_id === profile.company_id ? conn.company2 : conn.company1
        );

        const existingConversationIds = conversations.map(conv => {
          const other = conv.company1_id === profile.company_id ? conv.company2_id : conv.company1_id;
          return other;
        });

        const filtered = companies.filter(company => !existingConversationIds.includes(company.id));
        setAvailableCompanies(filtered);
      }
    } catch (error) {
    }
  };

  const startNewConversation = async (companyId: string) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const company1Id = currentCompanyId < companyId ? currentCompanyId : companyId;
      const company2Id = currentCompanyId < companyId ? companyId : currentCompanyId;

      const { data: existingConv } = await supabase
        .from('conversations')
        .select('*')
        .eq('company1_id', company1Id)
        .eq('company2_id', company2Id)
        .maybeSingle();

      if (existingConv) {
        setSelectedConversation(existingConv);
        setShowNewConversationModal(false);
        return;
      }

      const { data: newConv, error } = await supabase
        .from('conversations')
        .insert([{
          company1_id: company1Id,
          company2_id: company2Id,
          last_message_at: new Date().toISOString()
        }])
        .select(`
          *,
          company1:companies!conversations_company1_id_fkey(id, name, logo_url),
          company2:companies!conversations_company2_id_fkey(id, name, logo_url)
        `)
        .single();

      if (error) throw error;

      await fetchConversations();
      setSelectedConversation(newConv);
      setShowNewConversationModal(false);
      setSearchQuery('');
    } catch (error: any) {
      alert(error.message || 'Erreur lors de la création de la conversation');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">Chargement...</div>
      </div>
    );
  }

  if (!hasNetworkPack) {
    return (
      <div className="space-y-6">
        <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-2xl p-12 text-center border border-green-100">
          <div className="max-w-2xl mx-auto">
            <div className="w-20 h-20 bg-gradient-to-br from-green-500 to-emerald-600 rounded-full flex items-center justify-center mx-auto mb-6">
              <MessageCircle className="text-white" size={40} />
            </div>
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              Messagerie Professionnelle
            </h2>
            <p className="text-lg text-gray-600 mb-8">
              Communiquez directement avec votre réseau d'entreprises grâce à notre messagerie sécurisée et professionnelle.
            </p>
            <div className="bg-white rounded-xl p-6 mb-8 text-left">
              <h3 className="font-semibold text-gray-900 mb-4 text-center">Avec le Pack Batè, bénéficiez de :</h3>
              <ul className="space-y-3">
                <li className="flex items-start gap-3">
                  <Check className="text-green-500 flex-shrink-0 mt-1" size={20} />
                  <span className="text-gray-700">Messagerie directe et sécurisée avec vos connexions</span>
                </li>
                <li className="flex items-start gap-3">
                  <Check className="text-green-500 flex-shrink-0 mt-1" size={20} />
                  <span className="text-gray-700">Conversations illimitées en temps réel</span>
                </li>
                <li className="flex items-start gap-3">
                  <Check className="text-green-500 flex-shrink-0 mt-1" size={20} />
                  <span className="text-gray-700">Partage de fichiers et documents</span>
                </li>
                <li className="flex items-start gap-3">
                  <Check className="text-green-500 flex-shrink-0 mt-1" size={20} />
                  <span className="text-gray-700">Historique complet des échanges</span>
                </li>
              </ul>
            </div>
            <button
              onClick={() => {
                console.log('Bouton cliqué - Navigation vers Pack Network');
                navigateToPage('Pack Network');
              }}
              className="px-8 py-4 bg-gradient-to-r from-green-600 to-emerald-600 text-white rounded-xl font-semibold hover:from-green-700 hover:to-emerald-700 transition-all transform hover:scale-105 shadow-lg"
            >
              Découvrir les packs réseau
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-start">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Messagerie</h2>
          <p className="text-gray-600 mt-1">Communiquez avec votre réseau</p>
        </div>
        <SubscriptionBadge active={subscription.active} plan={subscription.plan} />
      </div>

      <div className="border-b border-gray-200">
        <nav className="flex gap-4">
          <button
            onClick={() => setActiveTab('messages')}
            className={`px-4 py-3 border-b-2 font-medium transition-colors flex items-center gap-2 ${
              activeTab === 'messages'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-gray-600 hover:text-gray-900'
            }`}
          >
            <MessageCircle size={20} />
            Messages
          </button>
          <button
            onClick={() => setActiveTab('yiri-ai')}
            className={`px-4 py-3 border-b-2 font-medium transition-colors flex items-center gap-2 ${
              activeTab === 'yiri-ai'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-gray-600 hover:text-gray-900'
            }`}
          >
            <Bot size={20} />
            Yiri AI
          </button>
        </nav>
      </div>

      {activeTab === 'yiri-ai' ? (
        <YiriAIAssistant />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[600px]">
        <div className="lg:col-span-1 bg-white rounded-xl border border-gray-200 overflow-y-auto">
          <div className="p-4 border-b border-gray-200 flex items-center justify-between">
            <h3 className="font-semibold text-gray-900">Conversations</h3>
            <button
              onClick={() => {
                fetchAvailableCompanies();
                setShowNewConversationModal(true);
              }}
              className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
              title="Nouvelle conversation"
            >
              <Plus size={20} />
            </button>
          </div>
          <div className="divide-y divide-gray-200">
            {conversations.map((conv) => {
              const otherCompany = getOtherCompany(conv);
              return (
                <button
                  key={conv.id}
                  onClick={() => setSelectedConversation(conv)}
                  className={`w-full p-4 text-left hover:bg-gray-50 transition-colors ${
                    selectedConversation?.id === conv.id ? 'bg-blue-50' : ''
                  }`}
                >
                  <div className="flex items-center gap-3">
                    {otherCompany?.logo_url ? (
                      <img src={otherCompany.logo_url} alt={otherCompany.name} className="w-12 h-12 rounded-lg object-cover" />
                    ) : (
                      <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                        <MessageCircle className="text-blue-600" size={24} />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-gray-900 truncate">{otherCompany?.name}</p>
                      <p className="text-xs text-gray-500">
                        {new Date(conv.last_message_at).toLocaleDateString('fr-FR')}
                      </p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
          {conversations.length === 0 && (
            <div className="p-8 text-center text-gray-500">
              <MessageCircle className="mx-auto mb-3" size={40} />
              <p className="font-medium text-gray-700 mb-2">Aucune conversation</p>
              <p className="text-sm text-gray-500 mb-4">Cliquez sur le bouton + pour démarrer une nouvelle conversation</p>
            </div>
          )}
        </div>

        <div className="lg:col-span-2 bg-white rounded-xl border border-gray-200 flex flex-col">
          {selectedConversation ? (
            <>
              <div className="p-4 border-b border-gray-200">
                <div className="flex items-center gap-3">
                  {getOtherCompany(selectedConversation)?.logo_url ? (
                    <img
                      src={getOtherCompany(selectedConversation).logo_url}
                      alt={getOtherCompany(selectedConversation).name}
                      className="w-10 h-10 rounded-lg object-cover"
                    />
                  ) : (
                    <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                      <MessageCircle className="text-blue-600" size={20} />
                    </div>
                  )}
                  <h3 className="font-semibold text-gray-900">
                    {getOtherCompany(selectedConversation)?.name}
                  </h3>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {messages.map((message) => {
                  const isMine = message.sender_company_id === currentCompanyId;
                  return (
                    <div key={message.id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
                        isMine ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-900'
                      }`}>
                        <p className="text-sm">{message.content}</p>
                        <p className={`text-xs mt-1 ${isMine ? 'text-blue-100' : 'text-gray-500'}`}>
                          {new Date(message.created_at).toLocaleTimeString('fr-FR', {
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              <form onSubmit={handleSendMessage} className="p-4 border-t border-gray-200">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    placeholder="Écrivez votre message..."
                    className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
                  >
                    <Send size={20} />
                  </button>
                </div>
              </form>
            </>
          ) : (
            <div className="flex items-center justify-center h-full text-gray-500">
              <div className="text-center">
                <MessageCircle className="mx-auto mb-2" size={48} />
                <p>Sélectionnez une conversation</p>
              </div>
            </div>
          )}
        </div>
      </div>
      )}

      {showNewConversationModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[80vh] overflow-hidden flex flex-col">
            <div className="p-6 border-b border-gray-200 flex items-center justify-between">
              <h3 className="text-xl font-bold text-gray-900">Nouvelle conversation</h3>
              <button
                onClick={() => {
                  setShowNewConversationModal(false);
                  setSearchQuery('');
                }}
                className="text-gray-500 hover:text-gray-700 p-1 rounded-lg hover:bg-gray-100"
              >
                <X size={24} />
              </button>
            </div>

            <div className="p-6 border-b border-gray-200">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Rechercher une entreprise..."
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              {availableCompanies.length === 0 ? (
                <div className="text-center py-12">
                  <MessageCircle className="mx-auto text-gray-400 mb-4" size={48} />
                  <p className="text-gray-600 font-medium mb-2">Aucune entreprise disponible</p>
                  <p className="text-sm text-gray-500">
                    Vous avez déjà une conversation avec toutes vos connexions ou vous n'avez pas encore de connexions.
                  </p>
                </div>
              ) : (
                <div className="grid gap-3">
                  {availableCompanies
                    .filter(company =>
                      company.name.toLowerCase().includes(searchQuery.toLowerCase())
                    )
                    .map((company) => (
                      <button
                        key={company.id}
                        onClick={() => startNewConversation(company.id)}
                        className="flex items-center gap-4 p-4 border border-gray-200 rounded-xl hover:border-blue-500 hover:bg-blue-50 transition-all text-left"
                      >
                        {company.logo_url ? (
                          <img
                            src={company.logo_url}
                            alt={company.name}
                            className="w-12 h-12 rounded-lg object-cover"
                          />
                        ) : (
                          <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                            <MessageCircle className="text-blue-600" size={24} />
                          </div>
                        )}
                        <div className="flex-1">
                          <h4 className="font-semibold text-gray-900">{company.name}</h4>
                          <p className="text-sm text-gray-500">Cliquez pour démarrer une conversation</p>
                        </div>
                      </button>
                    ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
