import { useState, useEffect, useRef } from 'react';
import { X, Send, Search, MessageCircle, Building2, User, Clock } from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface ChatRoom {
  id: string;
  company_id: string;
  company_name?: string;
  admin_id: string | null;
  admin_name?: string;
  status: 'active' | 'closed';
  created_at: string;
  updated_at: string;
  unread_count?: number;
  last_message?: string;
  last_message_at?: string;
}

interface ChatMessage {
  id: string;
  room_id: string;
  sender_id: string;
  sender_name?: string;
  sender_type: 'company' | 'admin';
  message: string;
  is_read: boolean;
  created_at: string;
}

interface PlatformAdmin {
  id: string;
  full_name?: string;
}

interface CompanyChatManagerProps {
  onClose: () => void;
}

export default function CompanyChatManager({ onClose }: CompanyChatManagerProps) {
  const [rooms, setRooms] = useState<ChatRoom[]>([]);
  const [selectedRoom, setSelectedRoom] = useState<ChatRoom | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [admins, setAdmins] = useState<PlatformAdmin[]>([]);
  const [currentAdmin, setCurrentAdmin] = useState<PlatformAdmin | null>(null);
  const [newMessage, setNewMessage] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    loadData();
    subscribeToMessages();
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    if (selectedRoom) {
      loadMessages(selectedRoom.id);
      markMessagesAsRead(selectedRoom.id);
    }
  }, [selectedRoom]);

  const loadData = async () => {
    const adminData = sessionStorage.getItem('portal_admin');
    if (!adminData) return;

    const admin = JSON.parse(adminData);
    await loadAdmins();
    await loadCurrentAdmin(admin.id);
    await loadRooms();
  };

  const loadAdmins = async () => {
    try {
      const { data, error } = await supabase
        .from('platform_admins')
        .select('id, full_name')
        .eq('is_active', true);

      if (error) throw error;

      setAdmins(data || []);
    } catch (error) {
    }
  };

  const loadCurrentAdmin = async (adminId: string) => {
    try {
      const { data, error } = await supabase
        .from('platform_admins')
        .select('id, full_name')
        .eq('id', adminId)
        .eq('is_active', true)
        .maybeSingle();

      if (error) throw error;

      if (data) {
        setCurrentAdmin(data);
      }
    } catch (error) {
    }
  };

  const loadRooms = async () => {
    try {
      const { data, error } = await supabase
        .from('company_chat_rooms')
        .select(`
          *,
          companies!company_chat_rooms_company_id_fkey (name),
          admin:platform_admins!company_chat_rooms_admin_id_fkey (
            profiles (full_name)
          )
        `)
        .order('updated_at', { ascending: false });

      if (error) throw error;

      const roomIds = (data || []).map(room => room.id);

      if (roomIds.length > 0) {
        const { data: messagesData } = await supabase
          .from('company_chat_messages')
          .select('room_id, message, created_at, is_read, sender_type')
          .in('room_id', roomIds)
          .order('created_at', { ascending: false });

        const lastMessages: any = {};
        const unreadCounts: any = {};

        messagesData?.forEach((msg: any) => {
          if (!lastMessages[msg.room_id]) {
            lastMessages[msg.room_id] = {
              message: msg.message,
              created_at: msg.created_at
            };
          }
          if (!msg.is_read && msg.sender_type === 'company') {
            unreadCounts[msg.room_id] = (unreadCounts[msg.room_id] || 0) + 1;
          }
        });

        const mappedRooms = (data || []).map(room => ({
          ...room,
          company_name: room.companies?.name || 'Entreprise',
          admin_name: room.admin?.profiles?.full_name || null,
          last_message: lastMessages[room.id]?.message,
          last_message_at: lastMessages[room.id]?.created_at,
          unread_count: unreadCounts[room.id] || 0
        }));

        setRooms(mappedRooms);
      }
    } catch (error) {
    }
  };

  const loadMessages = async (roomId: string) => {
    try {
      const { data, error } = await supabase
        .from('company_chat_messages')
        .select('*')
        .eq('room_id', roomId)
        .order('created_at', { ascending: true });

      if (error) throw error;

      const mapped = (data || []).map(msg => ({
        ...msg,
        sender_name: msg.sender_type === 'admin' ? 'Admin' : 'Entreprise'
      }));

      setMessages(mapped);
    } catch (error) {
    }
  };

  const subscribeToMessages = () => {
    const channel = supabase
      .channel('company_chat_messages_changes')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'company_chat_messages'
        },
        (payload) => {
          if (selectedRoom && payload.new.room_id === selectedRoom.id) {
            loadMessages(selectedRoom.id);
          }
          loadRooms();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  };

  const markMessagesAsRead = async (roomId: string) => {
    try {
      await supabase
        .from('company_chat_messages')
        .update({ is_read: true })
        .eq('room_id', roomId)
        .eq('sender_type', 'company')
        .eq('is_read', false);

      await loadRooms();
    } catch (error) {
    }
  };

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !selectedRoom || !currentAdmin) return;

    try {
      const { error } = await supabase
        .from('company_chat_messages')
        .insert([{
          room_id: selectedRoom.id,
          sender_id: currentAdmin.id,
          sender_type: 'admin',
          message: newMessage,
          is_read: false
        }]);

      if (error) throw error;

      await supabase
        .from('company_chat_rooms')
        .update({ updated_at: new Date().toISOString() })
        .eq('id', selectedRoom.id);

      setNewMessage('');
      await loadMessages(selectedRoom.id);
      await loadRooms();
    } catch (error) {
      alert('Erreur lors de l\'envoi du message');
    }
  };

  const handleAssignAdmin = async (roomId: string, adminId: string | null) => {
    try {
      const { error } = await supabase
        .from('company_chat_rooms')
        .update({ admin_id: adminId })
        .eq('id', roomId);

      if (error) throw error;

      await loadRooms();
      if (selectedRoom?.id === roomId) {
        const admin = admins.find(a => a.id === adminId);
        setSelectedRoom({
          ...selectedRoom,
          admin_id: adminId,
          admin_name: admin?.full_name || null
        });
      }
    } catch (error) {
      alert('Erreur lors de l\'assignation');
    }
  };

  const handleCloseChat = async (roomId: string) => {
    if (!confirm('Confirmer la fermeture de ce chat?')) return;

    try {
      const { error } = await supabase
        .from('company_chat_rooms')
        .update({ status: 'closed' })
        .eq('id', roomId);

      if (error) throw error;

      await loadRooms();
      if (selectedRoom?.id === roomId) {
        setSelectedRoom(null);
      }
    } catch (error) {
      alert('Erreur lors de la fermeture');
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const filteredRooms = rooms.filter(room => {
    const matchesSearch = room.company_name?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = filterStatus === 'all' || room.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50" onClick={onClose}>
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-6xl h-[80vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
        <div className="p-6 border-b border-gray-200 bg-gradient-to-r from-blue-50 to-purple-50">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <MessageCircle size={28} className="text-blue-600" />
              <div>
                <h3 className="text-2xl font-bold text-gray-900">Chat avec les Entreprises</h3>
                <p className="text-gray-600 text-sm">Communication directe avec vos clients</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <X size={24} className="text-gray-500" />
            </button>
          </div>
        </div>

        <div className="flex-1 flex overflow-hidden">
          <div className="w-80 border-r border-gray-200 flex flex-col bg-gray-50">
            <div className="p-4 border-b border-gray-200 space-y-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Rechercher une entreprise..."
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="all">Tous les chats</option>
                <option value="active">Actifs</option>
                <option value="closed">Fermés</option>
              </select>
            </div>

            <div className="flex-1 overflow-y-auto">
              {filteredRooms.length > 0 ? (
                filteredRooms.map((room) => (
                  <button
                    key={room.id}
                    onClick={() => setSelectedRoom(room)}
                    className={`w-full p-4 border-b border-gray-200 hover:bg-white transition-colors text-left ${
                      selectedRoom?.id === room.id ? 'bg-white border-l-4 border-l-blue-600' : ''
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className="p-2 rounded-lg bg-blue-100">
                        <Building2 size={20} className="text-blue-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <h4 className="font-semibold text-gray-900 truncate">{room.company_name}</h4>
                          {room.unread_count > 0 && (
                            <span className="bg-red-500 text-white text-xs font-bold px-2 py-1 rounded-full">
                              {room.unread_count}
                            </span>
                          )}
                        </div>
                        {room.admin_name && (
                          <p className="text-xs text-gray-500">Assigné à {room.admin_name}</p>
                        )}
                        {room.last_message && (
                          <p className="text-sm text-gray-600 truncate mt-1">{room.last_message}</p>
                        )}
                        {room.last_message_at && (
                          <p className="text-xs text-gray-500 mt-1">
                            {new Date(room.last_message_at).toLocaleTimeString('fr-FR', {
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </p>
                        )}
                        {room.status === 'closed' && (
                          <span className="inline-block mt-2 px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded">
                            Fermé
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                ))
              ) : (
                <div className="p-8 text-center text-gray-500">
                  <MessageCircle className="mx-auto mb-3 text-gray-400" size={48} />
                  <p>Aucun chat trouvé</p>
                </div>
              )}
            </div>
          </div>

          <div className="flex-1 flex flex-col">
            {selectedRoom ? (
              <>
                <div className="p-4 border-b border-gray-200 bg-white">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-lg font-bold text-gray-900">{selectedRoom.company_name}</h3>
                      <p className="text-sm text-gray-600">
                        {selectedRoom.admin_name ? `Assigné à ${selectedRoom.admin_name}` : 'Non assigné'}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <select
                        value={selectedRoom.admin_id || ''}
                        onChange={(e) => handleAssignAdmin(selectedRoom.id, e.target.value || null)}
                        className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                      >
                        <option value="">Non assigné</option>
                        {admins.map((admin) => (
                          <option key={admin.id} value={admin.id}>
                            {admin.full_name}
                          </option>
                        ))}
                      </select>
                      {selectedRoom.status === 'active' && (
                        <button
                          onClick={() => handleCloseChat(selectedRoom.id)}
                          className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors text-sm"
                        >
                          Fermer
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-gray-50">
                  {messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`flex ${
                        msg.sender_type === 'admin' ? 'justify-end' : 'justify-start'
                      }`}
                    >
                      <div
                        className={`max-w-lg rounded-lg p-4 ${
                          msg.sender_type === 'admin'
                            ? 'bg-blue-600 text-white'
                            : 'bg-white border border-gray-200'
                        }`}
                      >
                        <div className="flex items-center gap-2 mb-1">
                          {msg.sender_type === 'company' && (
                            <Building2 size={16} className="text-gray-500" />
                          )}
                          <span className={`font-semibold text-sm ${
                            msg.sender_type === 'admin' ? 'text-blue-100' : 'text-gray-900'
                          }`}>
                            {msg.sender_type === 'admin' ? 'Vous' : selectedRoom.company_name}
                          </span>
                        </div>
                        <p className="whitespace-pre-wrap">{msg.message}</p>
                        <div
                          className={`text-xs mt-2 ${
                            msg.sender_type === 'admin' ? 'text-blue-200' : 'text-gray-500'
                          }`}
                        >
                          {new Date(msg.created_at).toLocaleTimeString('fr-FR', {
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </div>
                      </div>
                    </div>
                  ))}
                  <div ref={messagesEndRef} />
                </div>

                {selectedRoom.status === 'active' && (
                  <div className="p-4 border-t border-gray-200 bg-white">
                    <div className="flex gap-3">
                      <input
                        type="text"
                        value={newMessage}
                        onChange={(e) => setNewMessage(e.target.value)}
                        onKeyPress={(e) => e.key === 'Enter' && !e.shiftKey && handleSendMessage()}
                        placeholder="Écrire un message..."
                        className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                      <button
                        onClick={handleSendMessage}
                        disabled={!newMessage.trim()}
                        className="flex items-center gap-2 bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                      >
                        <Send size={20} />
                      </button>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center text-gray-500">
                <div className="text-center">
                  <MessageCircle className="mx-auto mb-3 text-gray-400" size={64} />
                  <p className="text-lg font-semibold">Sélectionnez un chat</p>
                  <p className="text-sm mt-1">Choisissez une entreprise pour commencer la conversation</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
