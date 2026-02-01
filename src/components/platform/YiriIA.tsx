import { useState, useEffect, useRef } from 'react';
import { Bot, Send, Trash2, Download, RefreshCw, Sparkles } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { sanitizeHtml } from '../../utils/sanitize';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

interface Conversation {
  id: string;
  title: string;
  messages: Message[];
  created_at: Date;
}

const formatMessageContent = (content: string) => {
  let formatted = content;

  // Nettoyer les astérisques isolés en début de ligne
  formatted = formatted.replace(/^\*\s+(.+)$/gm, '- $1');

  // Convertir **texte** en gras
  formatted = formatted.replace(/\*\*([^*]+)\*\*/g, '<strong class="font-bold">$1</strong>');

  // Convertir les listes avec - en début de ligne
  formatted = formatted.replace(/^-\s+(.+)$/gm, '<div class="pl-6 my-1 flex items-start"><span class="mr-2">•</span><span>$1</span></div>');

  // Convertir les numéros de liste
  formatted = formatted.replace(/^(\d+)\.\s+(.+)$/gm, '<div class="pl-6 my-1 flex items-start"><span class="mr-2 font-medium">$1.</span><span>$2</span></div>');

  // Ajouter des espacements entre les paragraphes
  formatted = formatted.replace(/\n\n/g, '<div class="my-3"></div>');

  // Convertir les sauts de ligne simples
  formatted = formatted.replace(/\n/g, '<br />');

  // ✅ SÉCURITÉ: Sanitiser le HTML pour prévenir les XSS
  return sanitizeHtml(formatted, {
    ALLOWED_TAGS: ['strong', 'br', 'div', 'span', 'code', 'pre'],
    ALLOWED_ATTR: ['class']
  });
};

export default function YiriIA() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [adminId, setAdminId] = useState<string>('');
  const [adminName, setAdminName] = useState<string>('');

  useEffect(() => {
    const adminData = sessionStorage.getItem('portal_admin');
    if (adminData) {
      const admin = JSON.parse(adminData);
      setAdminId(admin.id);
      setAdminName(admin.full_name || admin.username || 'Administrateur');
    }

    const savedConversations = localStorage.getItem('yiri_conversations');
    if (savedConversations) {
      const parsed = JSON.parse(savedConversations);
      const mapped = parsed.map((conv: any) => ({
        ...conv,
        created_at: new Date(conv.created_at),
        messages: conv.messages.map((msg: any) => ({
          ...msg,
          timestamp: new Date(msg.timestamp)
        }))
      }));
      setConversations(mapped);
    }
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    if (conversations.length > 0) {
      localStorage.setItem('yiri_conversations', JSON.stringify(conversations));
    }
  }, [conversations]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };


  const createNewConversation = async () => {
    const welcomeMessage: Message = {
      id: Date.now().toString(),
      role: 'assistant',
      content: `Bonjour ${adminName} ! Je suis Yiri AI, votre assistant intelligent pour les entreprises africaines. Je suis conçu pour vous aider à gérer vos activités, répondre à vos questions et optimiser vos processus métier.

Dans mon rôle d'administrateur pour la plateforme LENGO360, je peux également analyser des données, gérer les entreprises et les utilisateurs, et vous fournir des recommandations stratégiques.

Comment puis-je vous être utile aujourd'hui ?`,
      timestamp: new Date()
    };

    const newConv: Conversation = {
      id: Date.now().toString(),
      title: 'Nouvelle conversation',
      messages: [welcomeMessage],
      created_at: new Date()
    };
    setConversations([newConv, ...conversations]);
    setSelectedConversation(newConv);
    setMessages([welcomeMessage]);
  };

  const deleteConversation = (id: string) => {
    const filtered = conversations.filter(c => c.id !== id);
    setConversations(filtered);
    if (selectedConversation?.id === id) {
      setSelectedConversation(null);
      setMessages([]);
    }
  };

  const sendMessage = async () => {
    if (!input.trim()) return;

    if (!adminId) {
      const errorMessage: Message = {
        id: Date.now().toString(),
        role: 'assistant',
        content: 'Erreur: Impossible de récupérer l\'identifiant administrateur. Veuillez vous reconnecter.',
        timestamp: new Date()
      };
      setMessages([...messages, errorMessage]);
      return;
    }

    if (!selectedConversation) {
      await createNewConversation();
      setTimeout(() => {
        sendMessage();
      }, 500);
      return;
    }

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input,
      timestamp: new Date()
    };

    const updatedMessages = [...messages, userMessage];
    setMessages(updatedMessages);
    const messageContent = input;
    setInput('');
    setLoading(true);

    try {
      const context = 'Administrateur de la plateforme LENGO360';
      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/yiri-ai-chat`;

      const payload = {
        messages: updatedMessages.map(msg => ({ role: msg.role, content: msg.content })),
        company_id: '00000000-0000-0000-0000-000000000000',
        user_id: adminId,
        context: `${context}\n\nContexte admin: Tu es YIRI IA, assistant pour les administrateurs de LENGO360. Tu aides à analyser les données, gérer les entreprises/utilisateurs, optimiser les performances et fournir des recommandations stratégiques.`,
        enableWebSearch: false,
      };


      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok || data.error) {
        throw new Error(data.error || 'Erreur lors de la communication avec l\'AI');
      }

      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: data.message,
        timestamp: new Date()
      };

      const finalMessages = [...updatedMessages, assistantMessage];
      setMessages(finalMessages);

      const updatedConv = {
        ...selectedConversation,
        messages: finalMessages,
        title: finalMessages.length === 2 ? finalMessages[0].content.slice(0, 50) : selectedConversation.title
      };

      setConversations(conversations.map(c =>
        c.id === selectedConversation.id ? updatedConv : c
      ));
      setSelectedConversation(updatedConv);

    } catch (error) {
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: `Désolé, une erreur s'est produite. ${error instanceof Error ? error.message : 'Veuillez réessayer.'}`,
        timestamp: new Date()
      };
      setMessages([...updatedMessages, errorMessage]);
    } finally {
      setLoading(false);
    }
  };

  const exportConversation = () => {
    if (!selectedConversation) return;

    const text = selectedConversation.messages
      .map(msg => `${msg.role === 'user' ? 'Vous' : 'YIRI IA'}: ${msg.content}`)
      .join('\n\n');

    const blob = new Blob([text], { type: 'text/plain' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `conversation_${selectedConversation.id}.txt`;
    link.click();
  };

  const suggestedPrompts = [
    "Analyse les performances de la plateforme ce mois-ci",
    "Quelles sont les entreprises les plus actives ?",
    "Comment améliorer le taux de rétention ?",
    "Génère un rapport mensuel des revenus",
    "Quels sont les indicateurs clés à surveiller ?"
  ];

  return (
    <div className="h-[calc(100vh-12rem)] flex gap-6">
      <div className="w-80 bg-white rounded-xl shadow-sm border border-gray-200 flex flex-col h-full">
        <div className="p-4 border-b border-gray-200">
          <button
            onClick={createNewConversation}
            className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-blue-600 to-purple-600 text-white px-4 py-3 rounded-lg hover:from-blue-700 hover:to-purple-700 transition-all shadow-md"
          >
            <img
              src="/yiri-logo.svg"
              alt="Yiri AI"
              className="w-5 h-5 object-contain"
            />
            Nouvelle conversation
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {conversations.map((conv) => (
            <div
              key={conv.id}
              onClick={() => {
                setSelectedConversation(conv);
                setMessages(conv.messages);
              }}
              className={`p-3 rounded-lg cursor-pointer transition-colors ${
                selectedConversation?.id === conv.id
                  ? 'bg-blue-50 border border-blue-200'
                  : 'hover:bg-gray-50 border border-transparent'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">{conv.title}</p>
                  <p className="text-xs text-gray-500 mt-1">
                    {conv.messages.length} messages
                  </p>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteConversation(conv.id);
                  }}
                  className="text-red-500 hover:text-red-700"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>

      </div>

      <div className="flex-1 bg-white rounded-xl shadow-sm border border-gray-200 flex flex-col h-full">
        <div className="p-6 border-b border-gray-200 bg-gradient-to-r from-blue-50 to-purple-50">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-xl shadow-lg">
                <img
                  src="/yiri-logo.svg"
                  alt="Yiri AI"
                  className="w-10 h-10 object-contain"
                />
              </div>
              <div>
                <h3 className="text-2xl font-bold text-gray-900">YIRI IA</h3>
                <p className="text-gray-600 text-sm">Assistant intelligent pour administrateurs</p>
              </div>
            </div>
            {selectedConversation && (
              <button
                onClick={exportConversation}
                className="flex items-center gap-2 bg-white text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-50 transition-colors border border-gray-200"
              >
                <Download size={20} />
                Exporter
              </button>
            )}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6 min-h-0">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center">
              <div className="mb-4">
                <img
                  src="/yiri-logo.svg"
                  alt="Yiri AI"
                  className="w-20 h-20 object-contain"
                />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">Bienvenue sur YIRI IA</h3>
              <p className="text-gray-600 mb-6 max-w-md">
                Je suis votre assistant intelligent. Posez-moi des questions sur la plateforme, demandez des analyses ou des recommandations.
              </p>
              <div className="space-y-2 w-full max-w-md">
                <p className="text-sm font-semibold text-gray-700 mb-3">Questions suggérées :</p>
                {suggestedPrompts.map((prompt, index) => (
                  <button
                    key={index}
                    onClick={() => {
                      if (!selectedConversation) {
                        createNewConversation();
                      }
                      setInput(prompt);
                    }}
                    className="w-full text-left p-3 bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors border border-gray-200 text-sm text-gray-700"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-3xl rounded-2xl p-4 ${
                      message.role === 'user'
                        ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white'
                        : 'bg-gray-100 text-gray-900 border border-gray-200'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      {message.role === 'assistant' && (
                        <div className="shrink-0">
                          <img
                            src="/yiri-logo.svg"
                            alt="Yiri AI"
                            className="w-8 h-8 object-contain"
                          />
                        </div>
                      )}
                      <div className="flex-1">
                        <div
                          className="whitespace-pre-wrap"
                          dangerouslySetInnerHTML={{ __html: formatMessageContent(message.content) }}
                        />
                        <p className={`text-xs mt-2 ${
                          message.role === 'user' ? 'text-blue-100' : 'text-gray-500'
                        }`}>
                          {message.timestamp.toLocaleTimeString('fr-FR', {
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
              {loading && (
                <div className="flex justify-start">
                  <div className="bg-gray-100 rounded-2xl p-4 border border-gray-200">
                    <div className="flex items-center gap-3">
                      <img
                        src="/yiri-logo.svg"
                        alt="Yiri AI"
                        className="w-8 h-8 object-contain"
                      />
                      <div className="flex gap-1">
                        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        <div className="p-6 border-t border-gray-200 bg-gray-50">
          <div className="flex gap-3">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && !e.shiftKey && sendMessage()}
              placeholder="Posez votre question à YIRI IA..."
              disabled={loading}
              className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:opacity-50"
            />
            <button
              onClick={sendMessage}
              disabled={!input.trim() || loading}
              className="flex items-center gap-2 bg-gradient-to-r from-blue-600 to-purple-600 text-white px-6 py-3 rounded-lg hover:from-blue-700 hover:to-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-md"
            >
              <Send size={20} />
            </button>
          </div>
        </div>
      </div>

    </div>
  );
}
