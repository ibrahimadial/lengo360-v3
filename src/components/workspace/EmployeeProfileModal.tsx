import { useState, useEffect, useRef } from 'react';
import { X, User, Mail, Phone, MapPin, Briefcase, Send, Paperclip, MessageSquare, FileText, Facebook, Linkedin, Globe, Check, CheckCheck } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';

interface EmployeeProfileModalProps {
  employee: any;
  onClose: () => void;
}

interface DirectMessage {
  id: string;
  sender_id: string;
  receiver_id: string;
  content: string;
  attachment_url: string | null;
  attachment_name: string | null;
  is_read: boolean;
  read_at: string | null;
  created_at: string;
}

export default function EmployeeProfileModal({ employee, onClose }: EmployeeProfileModalProps) {
  const { user } = useAuth();
  const [currentEmployee, setCurrentEmployee] = useState<any>(null);
  const [messages, setMessages] = useState<DirectMessage[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [activeTab, setActiveTab] = useState<'profile' | 'chat'>('profile');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    console.log('Employee data received:', employee);
    loadCurrentEmployee();
    loadProfile();
  }, []);

  useEffect(() => {
    if (!currentEmployee) return;

    if (activeTab === 'chat') {
      loadMessages();
      markMessagesAsRead();

      // Souscrire aux nouveaux messages en temps réel
      const channel = supabase
        .channel('direct_messages')
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'workplace_direct_messages',
            filter: `sender_id=eq.${employee.id},receiver_id=eq.${currentEmployee.id}`
          },
          () => {
            loadMessages();
          }
        )
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'workplace_direct_messages',
            filter: `sender_id=eq.${currentEmployee.id},receiver_id=eq.${employee.id}`
          },
          () => {
            loadMessages();
          }
        )
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    }
  }, [activeTab, employee.id, currentEmployee]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const loadCurrentEmployee = async () => {
    if (!user) {
      console.log('No user found');
      setLoading(false);
      return;
    }

    console.log('Loading current employee for user:', user.id);

    const { data, error } = await supabase
      .from('employees')
      .select('*')
      .eq('user_id', user.id)
      .single();

    if (error) {
      console.error('Error loading current employee:', error);
      setLoading(false);
      return;
    }

    if (data) {
      console.log('Current employee loaded:', data);
      setCurrentEmployee(data);
      setLoading(false);
    }
  };

  const loadProfile = async () => {
    if (!employee.user_id) return;

    const { data } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', employee.user_id)
      .single();

    if (data) {
      setProfile(data);
    }
  };

  const loadMessages = async () => {
    if (!currentEmployee) return;

    const { data, error } = await supabase
      .from('workplace_direct_messages')
      .select('*')
      .or(`and(sender_id.eq.${currentEmployee.id},receiver_id.eq.${employee.id}),and(sender_id.eq.${employee.id},receiver_id.eq.${currentEmployee.id})`)
      .order('created_at', { ascending: true });

    if (error) {
      console.error('Error loading messages:', error);
      return;
    }

    if (data) {
      setMessages(data);
    }
  };

  const markMessagesAsRead = async () => {
    if (!currentEmployee) return;

    await supabase
      .from('workplace_direct_messages')
      .update({ is_read: true, read_at: new Date().toISOString() })
      .eq('sender_id', employee.id)
      .eq('receiver_id', currentEmployee.id)
      .eq('is_read', false);
  };

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !currentEmployee || sending) {
      console.log('Cannot send message:', {
        hasMessage: !!newMessage.trim(),
        hasCurrentEmployee: !!currentEmployee,
        sending
      });
      return;
    }

    setSending(true);

    const companyId = employee.company_id || currentEmployee.company_id;

    console.log('Sending message:', {
      company_id: companyId,
      sender_id: currentEmployee.id,
      receiver_id: employee.id,
      content: newMessage.trim()
    });

    const { data, error } = await supabase
      .from('workplace_direct_messages')
      .insert({
        company_id: companyId,
        sender_id: currentEmployee.id,
        receiver_id: employee.id,
        content: newMessage.trim()
      })
      .select();

    if (error) {
      console.error('Error sending message:', error);
      alert('Erreur lors de l\'envoi du message: ' + error.message);
    } else {
      console.log('Message sent successfully:', data);
      setNewMessage('');
      await loadMessages();
    }

    setSending(false);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            {employee.photo_url ? (
              <img
                src={employee.photo_url}
                alt={`${employee.first_name} ${employee.last_name}`}
                className="w-16 h-16 rounded-full object-cover border-4 border-white shadow-lg"
              />
            ) : (
              <div className="w-16 h-16 bg-white bg-opacity-20 rounded-full flex items-center justify-center border-4 border-white">
                <User size={32} className="text-white" />
              </div>
            )}
            <div>
              <h2 className="text-2xl font-bold">
                {employee.first_name} {employee.last_name}
              </h2>
              <p className="text-blue-100">{employee.position || 'Employé'}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-white hover:bg-opacity-20 rounded-lg transition-colors"
          >
            <X size={24} />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-gray-200 bg-gray-50">
          <button
            onClick={() => setActiveTab('profile')}
            className={`flex-1 px-6 py-3 font-medium transition-colors ${
              activeTab === 'profile'
                ? 'text-blue-600 border-b-2 border-blue-600 bg-white'
                : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
            }`}
          >
            <div className="flex items-center justify-center gap-2">
              <User size={18} />
              Profil
            </div>
          </button>
          <button
            onClick={() => setActiveTab('chat')}
            className={`flex-1 px-6 py-3 font-medium transition-colors ${
              activeTab === 'chat'
                ? 'text-blue-600 border-b-2 border-blue-600 bg-white'
                : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
            }`}
          >
            <div className="flex items-center justify-center gap-2">
              <MessageSquare size={18} />
              Chat
            </div>
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto">
          {activeTab === 'profile' ? (
            <div className="p-6 space-y-6">
              {/* Informations personnelles */}
              <div className="bg-gray-50 rounded-lg p-4 space-y-3">
                <h3 className="font-semibold text-gray-900 mb-3">Informations personnelles</h3>

                {employee.email && (
                  <div className="flex items-center gap-3">
                    <Mail size={18} className="text-gray-400" />
                    <div>
                      <div className="text-xs text-gray-500">Email</div>
                      <div className="text-sm text-gray-900">{employee.email}</div>
                    </div>
                  </div>
                )}

                {employee.phone && (
                  <div className="flex items-center gap-3">
                    <Phone size={18} className="text-gray-400" />
                    <div>
                      <div className="text-xs text-gray-500">Téléphone</div>
                      <div className="text-sm text-gray-900">{employee.phone}</div>
                    </div>
                  </div>
                )}

                {employee.address && (
                  <div className="flex items-center gap-3">
                    <MapPin size={18} className="text-gray-400" />
                    <div>
                      <div className="text-xs text-gray-500">Adresse</div>
                      <div className="text-sm text-gray-900">{employee.address}</div>
                    </div>
                  </div>
                )}

                {employee.position && (
                  <div className="flex items-center gap-3">
                    <Briefcase size={18} className="text-gray-400" />
                    <div>
                      <div className="text-xs text-gray-500">Poste</div>
                      <div className="text-sm text-gray-900">{employee.position}</div>
                    </div>
                  </div>
                )}
              </div>

              {/* Réseaux sociaux */}
              {(profile?.facebook_url || profile?.linkedin_url || profile?.website) && (
                <div className="bg-gray-50 rounded-lg p-4">
                  <h3 className="font-semibold text-gray-900 mb-3">Réseaux sociaux</h3>
                  <div className="space-y-2">
                    {profile?.facebook_url && (
                      <a
                        href={profile.facebook_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-3 p-2 hover:bg-white rounded-lg transition-colors"
                      >
                        <Facebook size={18} className="text-blue-600" />
                        <span className="text-sm text-gray-700">Facebook</span>
                      </a>
                    )}
                    {profile?.linkedin_url && (
                      <a
                        href={profile.linkedin_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-3 p-2 hover:bg-white rounded-lg transition-colors"
                      >
                        <Linkedin size={18} className="text-blue-700" />
                        <span className="text-sm text-gray-700">LinkedIn</span>
                      </a>
                    )}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-col h-full">
              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {loading ? (
                  <div className="text-center text-gray-500 py-12">
                    <MessageSquare size={48} className="mx-auto mb-4 text-gray-300 animate-pulse" />
                    <p>Chargement...</p>
                  </div>
                ) : messages.length === 0 ? (
                  <div className="text-center text-gray-500 py-12">
                    <MessageSquare size={48} className="mx-auto mb-4 text-gray-300" />
                    <p>Aucun message pour le moment</p>
                    <p className="text-sm mt-2">Commencez une conversation !</p>
                  </div>
                ) : (
                  messages.map((message) => {
                    const isMine = message.sender_id === currentEmployee?.id;
                    return (
                      <div
                        key={message.id}
                        className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`max-w-[70%] rounded-2xl px-4 py-2 ${
                            isMine
                              ? 'bg-blue-600 text-white'
                              : 'bg-gray-100 text-gray-900'
                          }`}
                        >
                          <div className="text-sm whitespace-pre-wrap break-words">
                            {message.content}
                          </div>
                          <div
                            className={`flex items-center justify-end gap-1 mt-1 text-xs ${
                              isMine ? 'text-blue-100' : 'text-gray-500'
                            }`}
                          >
                            <span>
                              {new Date(message.created_at).toLocaleTimeString('fr-FR', {
                                hour: '2-digit',
                                minute: '2-digit'
                              })}
                            </span>
                            {isMine && (
                              message.is_read ? (
                                <CheckCheck size={14} className="text-blue-200" />
                              ) : (
                                <Check size={14} className="text-blue-200" />
                              )
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Input zone */}
              <div className="border-t border-gray-200 p-4 bg-white">
                <div className="flex items-end gap-2">
                  <div className="flex-1 bg-gray-100 rounded-2xl px-4 py-2 flex items-center gap-2">
                    <textarea
                      value={newMessage}
                      onChange={(e) => setNewMessage(e.target.value)}
                      onKeyPress={handleKeyPress}
                      placeholder="Votre message..."
                      className="flex-1 bg-transparent border-none outline-none resize-none max-h-32 text-gray-900"
                      rows={1}
                      style={{
                        minHeight: '24px',
                        height: 'auto'
                      }}
                      onInput={(e) => {
                        const target = e.target as HTMLTextAreaElement;
                        target.style.height = 'auto';
                        target.style.height = target.scrollHeight + 'px';
                      }}
                    />
                  </div>
                  <button
                    onClick={handleSendMessage}
                    disabled={!newMessage.trim() || sending || loading || !currentEmployee}
                    className="p-3 bg-blue-600 text-white rounded-full hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    <Send size={20} />
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
