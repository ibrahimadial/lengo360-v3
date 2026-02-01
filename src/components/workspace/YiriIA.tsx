import { useState, useEffect, useRef } from 'react';
import { Sparkles, Send, Loader, User, Bot, BarChart3, Calendar, FileText, CheckCircle, TrendingUp, X } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { sanitizeHtml } from '../../utils/sanitize';

interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: Date;
}

interface Suggestion {
  id: string;
  icon: any;
  title: string;
  description: string;
  action: string;
}

interface YiriIAProps {
  onClose?: () => void;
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

export default function YiriIA({ onClose }: YiriIAProps = {}) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [companyName, setCompanyName] = useState('');
  const [employeeName, setEmployeeName] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { user } = useAuth();

  const suggestions: Suggestion[] = [
    {
      id: '2',
      icon: CheckCircle,
      title: 'Validation en attente',
      description: 'Tu n\'as pas encore validé le rapport de Fatou',
      action: 'Veux-tu le faire maintenant ?'
    },
    {
      id: '3',
      icon: BarChart3,
      title: 'Rapport d\'activité',
      description: 'L\'équipe vente a traité 42 tickets clients',
      action: 'Voir le rapport complet'
    },
    {
      id: '4',
      icon: TrendingUp,
      title: 'Performance',
      description: '3 nouveaux contrats enregistrés aujourd\'hui',
      action: 'Voir les détails'
    },
    {
      id: '5',
      icon: Calendar,
      title: 'Réunions',
      description: 'Tu as 3 réunions prévues demain',
      action: 'Préparer l\'agenda'
    },
    {
      id: '6',
      icon: FileText,
      title: 'Documents',
      description: '5 documents en attente de signature',
      action: 'Consulter les documents'
    }
  ];

  useEffect(() => {
    const initializeYiriIA = async () => {
      await fetchEmployeeData();
    };
    initializeYiriIA();
  }, []);

  useEffect(() => {
    if (employeeName && messages.length === 0) {
      const welcomeMessage: Message = {
        id: Date.now().toString(),
        role: 'assistant',
        content: `Bonjour ! Je suis YIRI IA, ton collègue invisible. Je suis là pour t'aider à gérer ton activité quotidienne, analyser tes performances et te suggérer des actions pertinentes. Comment puis-je t'aider aujourd'hui ${employeeName} ?`,
        timestamp: new Date()
      };
      setMessages([welcomeMessage]);
    }
  }, [employeeName]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const fetchEmployeeData = async () => {
    if (!user) return;

    const { data: profileData } = await supabase
      .from('profiles')
      .select('first_name, last_name, company_id')
      .eq('id', user.id)
      .maybeSingle();

    if (profileData) {
      const fullName = `${profileData.first_name || ''} ${profileData.last_name || ''}`.trim() || 'cher utilisateur';
      setEmployeeName(fullName);

      if (profileData.company_id) {
        const { data: companyData } = await supabase
          .from('companies')
          .select('name')
          .eq('id', profileData.company_id)
          .maybeSingle();

        if (companyData?.name) {
          setCompanyName(companyData.name);
        }
      }
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const sendMessageToAI = async (messageContent: string, additionalContext: string = '') => {
    try {
      const { data: profileData } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (!profileData?.company_id) {
        throw new Error('Company ID not found');
      }

      const context = `Entreprise: ${companyName}\nUtilisateur: ${employeeName}${additionalContext ? '\n' + additionalContext : ''}`;

      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/yiri-ai-chat`;

      const { data: { session } } = await supabase.auth.getSession();

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session?.access_token || import.meta.env.VITE_SUPABASE_ANON_KEY}`,
        },
        body: JSON.stringify({
          messages: messages
            .filter(m => m.role !== 'system')
            .map(m => ({ role: m.role, content: m.content }))
            .concat([{ role: 'user', content: messageContent }]),
          company_id: profileData.company_id,
          user_id: user.id,
          assistance_type: 'decision',
          context: context,
          enableWebSearch: false,
        }),
      });

      const data = await response.json();

      if (!response.ok || data.error) {
        throw new Error(data.error || 'Erreur lors de la communication avec l\'AI');
      }

      const aiResponse: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: data.message,
        timestamp: new Date()
      };

      setMessages(prev => [...prev, aiResponse]);
    } catch (error) {
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: `Désolé, une erreur s'est produite. ${error instanceof Error ? error.message : 'Veuillez réessayer.'}`,
        timestamp: new Date()
      };
      setMessages(prev => [...prev, errorMessage]);
    }
  };

  const handleSendMessage = async () => {
    if (!inputMessage.trim() || loading || !user) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: inputMessage,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    const messageContent = inputMessage;
    setInputMessage('');
    setLoading(true);

    await sendMessageToAI(messageContent);
    setLoading(false);
  };

  const handleSuggestionClick = async (suggestion: Suggestion) => {
    if (loading || !user) return;

    const message: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: suggestion.action,
      timestamp: new Date()
    };
    setMessages(prev => [...prev, message]);
    setLoading(true);

    const additionalContext = `Suggestion: ${suggestion.title} - ${suggestion.description}`;
    await sendMessageToAI(suggestion.action, additionalContext);
    setLoading(false);
  };

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="flex-1 flex flex-col bg-gray-50 h-[calc(100vh-8rem)] overflow-hidden">
      <div className="bg-gradient-to-r from-purple-600 to-blue-600 text-white px-6 py-4 shadow-lg flex items-center justify-between flex-shrink-0">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center shadow-lg">
            <img
              src="/yiri-logo.svg"
              alt="Yiri AI"
              className="w-10 h-10 object-contain"
            />
          </div>
          <div>
            <h1 className="text-2xl font-bold">YIRI IA</h1>
            <p className="text-sm text-purple-100">Ton collègue invisible</p>
          </div>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            className="p-2 hover:bg-white/10 rounded-lg transition-colors"
            title="Fermer"
          >
            <X size={24} />
          </button>
        )}
      </div>

      <div className="flex-1 overflow-hidden flex min-h-0">
        <div className="flex-1 flex flex-col min-h-0">
          <div className="flex-1 overflow-y-auto p-6 space-y-4 min-h-0">
            {messages.map((message) => (
              <div
                key={message.id}
                className={`flex gap-3 ${message.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}
              >
                <div
                  className={`flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center ${
                    message.role === 'user'
                      ? 'bg-blue-600'
                      : ''
                  }`}
                >
                  {message.role === 'user' ? (
                    <User size={20} className="text-white" />
                  ) : (
                    <img
                      src="/yiri-logo.svg"
                      alt="Yiri AI"
                      className="w-10 h-10 object-contain"
                    />
                  )}
                </div>
                <div
                  className={`flex-1 max-w-2xl ${
                    message.role === 'user' ? 'text-right' : 'text-left'
                  }`}
                >
                  <div
                    className={`inline-block px-4 py-3 rounded-2xl ${
                      message.role === 'user'
                        ? 'bg-blue-600 text-white'
                        : 'bg-white text-gray-800 shadow-sm border border-gray-200'
                    }`}
                  >
                    <div
                      className="text-sm leading-relaxed"
                      dangerouslySetInnerHTML={{ __html: formatMessageContent(message.content) }}
                    />
                  </div>
                  <p className="text-xs text-gray-500 mt-1 px-2">
                    {formatTime(message.timestamp)}
                  </p>
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex gap-3">
                <div className="flex-shrink-0 w-10 h-10 flex items-center justify-center">
                  <img
                    src="/yiri-logo.svg"
                    alt="Yiri AI"
                    className="w-10 h-10 object-contain"
                  />
                </div>
                <div className="bg-white px-4 py-3 rounded-2xl shadow-sm border border-gray-200">
                  <div className="flex items-center gap-2">
                    <Loader size={16} className="text-purple-600 animate-spin" />
                    <span className="text-sm text-gray-600">YIRI réfléchit...</span>
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          <div className="border-t border-gray-200 bg-white p-4">
            <div className="max-w-4xl mx-auto">
              <div className="flex gap-3">
                <input
                  type="text"
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                  placeholder="Demande quelque chose à YIRI..."
                  className="flex-1 px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  disabled={loading}
                />
                <button
                  onClick={handleSendMessage}
                  disabled={!inputMessage.trim() || loading}
                  className="px-6 py-3 bg-gradient-to-r from-purple-600 to-blue-600 text-white rounded-xl hover:from-purple-700 hover:to-blue-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 font-medium"
                >
                  <Send size={20} />
                  <span>Envoyer</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="w-80 bg-white border-l border-gray-200 p-4 overflow-y-auto">
          <h3 className="text-sm font-bold text-gray-900 mb-4">Suggestions intelligentes</h3>
          <div className="space-y-3">
            {suggestions.map((suggestion) => (
              <button
                key={suggestion.id}
                onClick={() => handleSuggestionClick(suggestion)}
                className="w-full text-left p-3 bg-gradient-to-br from-gray-50 to-gray-100 hover:from-purple-50 hover:to-blue-50 rounded-lg border border-gray-200 hover:border-purple-300 transition-all group"
              >
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 bg-white rounded-lg flex items-center justify-center flex-shrink-0 group-hover:bg-gradient-to-br group-hover:from-purple-100 group-hover:to-blue-100 transition-all">
                    <suggestion.icon size={16} className="text-purple-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-gray-900 mb-1">{suggestion.title}</p>
                    <p className="text-xs text-gray-600 mb-2 line-clamp-2">{suggestion.description}</p>
                    <p className="text-xs text-purple-600 font-medium">{suggestion.action}</p>
                  </div>
                </div>
              </button>
            ))}
          </div>

          <div className="mt-6 p-4 bg-gradient-to-br from-purple-50 to-blue-50 rounded-lg border border-purple-200">
            <div className="flex items-center gap-2 mb-2">
              <TrendingUp size={16} className="text-purple-600" />
              <h4 className="text-xs font-bold text-gray-900">Objectif</h4>
            </div>
            <p className="text-xs text-gray-700 leading-relaxed">
              Gain de temps et vision synthétique de la performance quotidienne de ton équipe.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
