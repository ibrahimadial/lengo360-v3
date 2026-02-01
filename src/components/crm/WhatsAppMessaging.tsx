import { useState, useEffect, useRef } from 'react';
import { MessageSquare, Send, User, Clock, CheckCheck, X, Search, FileText, Loader } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';

interface Contact {
  id: string;
  name: string;
  phone: string;
  company?: string;
  lastMessage?: string;
  lastMessageTime?: string;
  unreadCount?: number;
}

interface Message {
  id: string;
  content: string;
  direction: 'inbound' | 'outbound';
  status: string;
  created_at: string;
  sent_at?: string;
  delivered_at?: string;
  read_at?: string;
}

interface Template {
  id: string;
  name: string;
  content: string;
  variables: string[];
  category: string;
}

export default function WhatsAppMessaging() {
  const { user } = useAuth();
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [companyId, setCompanyId] = useState<string>('');
  const [showTemplates, setShowTemplates] = useState(false);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [isWhatsAppActive, setIsWhatsAppActive] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    loadCompanyAndCheck();

    const storedContact = sessionStorage.getItem('whatsapp_selected_contact');
    if (storedContact) {
      try {
        const crmContact = JSON.parse(storedContact);
        const whatsappContact: Contact = {
          id: crmContact.id,
          name: `${crmContact.first_name} ${crmContact.last_name}`,
          phone: crmContact.mobile || crmContact.phone || '',
          company: crmContact.organization
        };
        setSelectedContact(whatsappContact);
        sessionStorage.removeItem('whatsapp_selected_contact');
      } catch (error) {
      }
    }
  }, [user]);

  useEffect(() => {
    if (companyId && isWhatsAppActive) {
      loadContacts();
      loadTemplates();
    }
  }, [companyId, isWhatsAppActive]);

  useEffect(() => {
    if (selectedContact) {
      loadMessages(selectedContact.id);
    }
  }, [selectedContact]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const loadCompanyAndCheck = async () => {
    if (!user) return;

    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .single();

      if (!profile?.company_id) return;

      setCompanyId(profile.company_id);

      const { data: integration } = await supabase
        .from('crm_integration_settings')
        .select('is_active')
        .eq('company_id', profile.company_id)
        .eq('integration_type', 'whatsapp')
        .maybeSingle();

      setIsWhatsAppActive(integration?.is_active || false);
    } catch (error) {
    }
  };

  const loadContacts = async () => {
    try {
      const { data: crmContacts } = await supabase
        .from('crm_contacts')
        .select('id, first_name, last_name, phone, company_name')
        .eq('company_id', companyId)
        .not('phone', 'is', null)
        .order('first_name');

      if (crmContacts) {
        const contactsWithMessages = await Promise.all(
          crmContacts.map(async (contact) => {
            const { data: lastMsg } = await supabase
              .from('whatsapp_messages')
              .select('content, created_at')
              .eq('contact_id', contact.id)
              .order('created_at', { ascending: false })
              .limit(1)
              .maybeSingle();

            return {
              id: contact.id,
              name: `${contact.first_name} ${contact.last_name}`,
              phone: contact.phone || '',
              company: contact.company_name,
              lastMessage: lastMsg?.content,
              lastMessageTime: lastMsg?.created_at,
              unreadCount: 0
            };
          })
        );

        setContacts(contactsWithMessages);
      }
    } catch (error) {
    }
  };

  const loadMessages = async (contactId: string) => {
    setLoading(true);
    try {
      const { data } = await supabase
        .from('whatsapp_messages')
        .select('*')
        .eq('contact_id', contactId)
        .order('created_at', { ascending: true });

      if (data) {
        setMessages(data);
      }
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  const loadTemplates = async () => {
    try {
      const { data } = await supabase
        .from('whatsapp_templates')
        .select('*')
        .eq('is_active', true)
        .or(`company_id.eq.${companyId},is_global.eq.true`)
        .order('name');

      if (data) {
        setTemplates(data);
      }
    } catch (error) {
    }
  };

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !selectedContact || !companyId) return;

    setSending(true);
    try {
      const { data, error } = await supabase.functions.invoke('send-whatsapp-message', {
        body: {
          companyId,
          contactId: selectedContact.id,
          phoneNumber: selectedContact.phone,
          message: newMessage.trim()
        }
      });

      if (error) throw error;

      if (data.success) {
        setNewMessage('');
        await loadMessages(selectedContact.id);
        await loadContacts();
      }
    } catch (error: any) {
      alert('Erreur lors de l\'envoi du message: ' + (error.message || 'Erreur inconnue'));
    } finally {
      setSending(false);
    }
  };

  const handleUseTemplate = (template: Template) => {
    setNewMessage(template.content);
    setShowTemplates(false);
  };

  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const hours = Math.floor(diff / (1000 * 60 * 60));

    if (hours < 24) {
      return date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
    } else {
      return date.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' });
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'sent':
        return <CheckCheck size={14} className="text-gray-400" />;
      case 'delivered':
        return <CheckCheck size={14} className="text-blue-500" />;
      case 'read':
        return <CheckCheck size={14} className="text-green-500" />;
      default:
        return <Clock size={14} className="text-gray-400" />;
    }
  };

  const filteredContacts = contacts.filter(contact =>
    contact.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    contact.phone.includes(searchQuery)
  );

  if (!isWhatsAppActive) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <MessageSquare size={64} className="text-gray-300 mx-auto mb-4" />
          <h3 className="text-xl font-bold text-gray-900 mb-2">WhatsApp non configuré</h3>
          <p className="text-gray-600 mb-4">
            Activez l'intégration WhatsApp dans les paramètres pour commencer à envoyer des messages.
          </p>
          <button
            onClick={() => window.location.href = '#integrations'}
            className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
          >
            Configurer WhatsApp
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-[calc(100vh-12rem)] bg-white rounded-xl border border-gray-200 overflow-hidden">
      <div className="w-80 border-r border-gray-200 flex flex-col">
        <div className="p-4 border-b border-gray-200">
          <div className="relative">
            <Search size={20} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Rechercher un contact..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {filteredContacts.length === 0 ? (
            <div className="p-4 text-center text-gray-500">
              <User size={48} className="mx-auto mb-2 text-gray-300" />
              <p>Aucun contact trouvé</p>
            </div>
          ) : (
            filteredContacts.map(contact => (
              <div
                key={contact.id}
                onClick={() => setSelectedContact(contact)}
                className={`p-4 border-b border-gray-100 cursor-pointer hover:bg-gray-50 transition-colors ${
                  selectedContact?.id === contact.id ? 'bg-green-50 hover:bg-green-50' : ''
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0">
                    <User size={20} className="text-green-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <p className="font-medium text-gray-900 truncate">{contact.name}</p>
                      {contact.lastMessageTime && (
                        <span className="text-xs text-gray-500">
                          {formatTime(contact.lastMessageTime)}
                        </span>
                      )}
                    </div>
                    {contact.company && (
                      <p className="text-xs text-gray-500 mb-1">{contact.company}</p>
                    )}
                    {contact.lastMessage && (
                      <p className="text-sm text-gray-600 truncate">{contact.lastMessage}</p>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="flex-1 flex flex-col">
        {selectedContact ? (
          <>
            <div className="p-4 border-b border-gray-200 bg-white">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                    <User size={20} className="text-green-600" />
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">{selectedContact.name}</p>
                    <p className="text-sm text-gray-500">{selectedContact.phone}</p>
                  </div>
                </div>
                <button
                  onClick={() => setShowTemplates(!showTemplates)}
                  className="px-4 py-2 text-sm text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors flex items-center gap-2"
                >
                  <FileText size={16} />
                  Templates
                </button>
              </div>
            </div>

            {showTemplates && (
              <div className="p-4 bg-blue-50 border-b border-blue-200">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-medium text-gray-900">Templates disponibles</h3>
                  <button
                    onClick={() => setShowTemplates(false)}
                    className="text-gray-500 hover:text-gray-700"
                  >
                    <X size={20} />
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2 max-h-40 overflow-y-auto">
                  {templates.map(template => (
                    <button
                      key={template.id}
                      onClick={() => handleUseTemplate(template)}
                      className="p-3 bg-white border border-gray-200 rounded-lg hover:border-green-500 hover:bg-green-50 transition-all text-left"
                    >
                      <p className="font-medium text-sm text-gray-900 mb-1">{template.name}</p>
                      <p className="text-xs text-gray-600 line-clamp-2">{template.content}</p>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="flex-1 overflow-y-auto p-4 bg-gray-50">
              {loading ? (
                <div className="flex items-center justify-center h-full">
                  <Loader size={32} className="animate-spin text-gray-400" />
                </div>
              ) : messages.length === 0 ? (
                <div className="flex items-center justify-center h-full text-gray-500">
                  <div className="text-center">
                    <MessageSquare size={48} className="mx-auto mb-2 text-gray-300" />
                    <p>Aucun message pour le moment</p>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {messages.map(message => (
                    <div
                      key={message.id}
                      className={`flex ${message.direction === 'outbound' ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-[70%] rounded-lg px-4 py-2 ${
                          message.direction === 'outbound'
                            ? 'bg-green-600 text-white'
                            : 'bg-white text-gray-900 border border-gray-200'
                        }`}
                      >
                        <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                        <div className="flex items-center gap-2 mt-1">
                          <span
                            className={`text-xs ${
                              message.direction === 'outbound' ? 'text-green-100' : 'text-gray-500'
                            }`}
                          >
                            {formatTime(message.created_at)}
                          </span>
                          {message.direction === 'outbound' && getStatusIcon(message.status)}
                        </div>
                      </div>
                    </div>
                  ))}
                  <div ref={messagesEndRef} />
                </div>
              )}
            </div>

            <div className="p-4 bg-white border-t border-gray-200">
              <div className="flex items-end gap-3">
                <textarea
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSendMessage();
                    }
                  }}
                  placeholder="Écrivez votre message..."
                  rows={3}
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent resize-none"
                />
                <button
                  onClick={handleSendMessage}
                  disabled={sending || !newMessage.trim()}
                  className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 h-[88px]"
                >
                  {sending ? (
                    <Loader size={20} className="animate-spin" />
                  ) : (
                    <Send size={20} />
                  )}
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-gray-500">
            <div className="text-center">
              <MessageSquare size={64} className="mx-auto mb-4 text-gray-300" />
              <p className="text-lg font-medium text-gray-900 mb-2">Sélectionnez un contact</p>
              <p className="text-gray-600">Choisissez un contact pour voir l'historique et envoyer un message</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
