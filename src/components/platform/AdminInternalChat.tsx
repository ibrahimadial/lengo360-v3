import { useState, useEffect, useRef } from 'react';
import { X, Send, Users, Plus, Search, MessageCircle, Hash, User } from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface ChatRoom {
  id: string;
  name: string;
  description: string | null;
  type: 'direct' | 'group';
  created_by: string | null;
  created_at: string;
  unread_count?: number;
  last_message?: string;
  last_message_at?: string;
}

interface ChatMessage {
  id: string;
  room_id: string;
  sender_id: string;
  sender_name?: string;
  message: string;
  created_at: string;
  edited_at: string | null;
}

interface PlatformAdmin {
  id: string;
  full_name?: string;
}

interface AdminInternalChatProps {
  onClose: () => void;
}

export default function AdminInternalChat({ onClose }: AdminInternalChatProps) {
  const [rooms, setRooms] = useState<ChatRoom[]>([]);
  const [selectedRoom, setSelectedRoom] = useState<ChatRoom | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [admins, setAdmins] = useState<PlatformAdmin[]>([]);
  const [currentAdmin, setCurrentAdmin] = useState<PlatformAdmin | null>(null);
  const [newMessage, setNewMessage] = useState('');
  const [showCreateRoom, setShowCreateRoom] = useState(false);
  const [roomName, setRoomName] = useState('');
  const [roomDescription, setRoomDescription] = useState('');
  const [selectedAdmins, setSelectedAdmins] = useState<string[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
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
      markAsRead(selectedRoom.id);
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
    if (!currentAdmin) return;

    try {
      const { data, error } = await supabase
        .from('admin_chat_members')
        .select(`
          room_id,
          last_read_at,
          admin_chat_rooms!inner (
            id,
            name,
            description,
            type,
            created_by,
            created_at
          )
        `)
        .eq('admin_id', currentAdmin.id);

      if (error) throw error;

      const roomIds = (data || []).map(item => item.room_id);

      if (roomIds.length > 0) {
        const { data: messagesData } = await supabase
          .from('admin_chat_messages')
          .select('room_id, message, created_at')
          .in('room_id', roomIds)
          .is('deleted_at', null)
          .order('created_at', { ascending: false });

        const lastMessages = messagesData?.reduce((acc: any, msg: any) => {
          if (!acc[msg.room_id]) {
            acc[msg.room_id] = {
              message: msg.message,
              created_at: msg.created_at
            };
          }
          return acc;
        }, {});

        const mappedRooms = (data || []).map(item => ({
          ...item.admin_chat_rooms,
          last_message: lastMessages?.[item.room_id]?.message,
          last_message_at: lastMessages?.[item.room_id]?.created_at,
          unread_count: 0
        }));

        setRooms(mappedRooms);
      }
    } catch (error) {
    }
  };

  const loadMessages = async (roomId: string) => {
    try {
      const { data, error } = await supabase
        .from('admin_chat_messages')
        .select(`
          *,
          sender:platform_admins!admin_chat_messages_sender_id_fkey (
            profiles (full_name)
          )
        `)
        .eq('room_id', roomId)
        .is('deleted_at', null)
        .order('created_at', { ascending: true });

      if (error) throw error;

      const mapped = (data || []).map(msg => ({
        ...msg,
        sender_name: msg.sender?.profiles?.full_name || 'Admin'
      }));

      setMessages(mapped);
    } catch (error) {
    }
  };

  const subscribeToMessages = () => {
    const channel = supabase
      .channel('admin_chat_messages_changes')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'admin_chat_messages'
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

  const markAsRead = async (roomId: string) => {
    if (!currentAdmin) return;

    try {
      await supabase
        .from('admin_chat_members')
        .update({ last_read_at: new Date().toISOString() })
        .eq('room_id', roomId)
        .eq('admin_id', currentAdmin.id);
    } catch (error) {
    }
  };

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !selectedRoom || !currentAdmin) return;

    try {
      const { error } = await supabase
        .from('admin_chat_messages')
        .insert([{
          room_id: selectedRoom.id,
          sender_id: currentAdmin.id,
          message: newMessage
        }]);

      if (error) throw error;

      setNewMessage('');
      await loadMessages(selectedRoom.id);
    } catch (error) {
      alert('Erreur lors de l\'envoi du message');
    }
  };

  const handleCreateRoom = async () => {
    if (!roomName.trim() || !currentAdmin) return;

    try {
      const { data: room, error: roomError } = await supabase
        .from('admin_chat_rooms')
        .insert([{
          name: roomName,
          description: roomDescription || null,
          type: 'group',
          created_by: currentAdmin.id
        }])
        .select()
        .single();

      if (roomError) throw roomError;

      const membersToAdd = [...selectedAdmins, currentAdmin.id];
      const { error: membersError } = await supabase
        .from('admin_chat_members')
        .insert(
          membersToAdd.map(adminId => ({
            room_id: room.id,
            admin_id: adminId
          }))
        );

      if (membersError) throw membersError;

      setShowCreateRoom(false);
      setRoomName('');
      setRoomDescription('');
      setSelectedAdmins([]);
      await loadRooms();
    } catch (error) {
      alert('Erreur lors de la création du salon');
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const filteredAdmins = admins.filter(admin =>
    admin.id !== currentAdmin?.id &&
    admin.full_name?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50" onClick={onClose}>
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-6xl h-[80vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
        <div className="p-6 border-b border-gray-200 bg-gradient-to-r from-purple-50 to-blue-50">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <MessageCircle size={28} className="text-purple-600" />
              <div>
                <h3 className="text-2xl font-bold text-gray-900">Chat Interne</h3>
                <p className="text-gray-600 text-sm">Communication entre administrateurs</p>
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
            <div className="p-4 border-b border-gray-200">
              <button
                onClick={() => setShowCreateRoom(true)}
                className="w-full flex items-center justify-center gap-2 bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 transition-colors"
              >
                <Plus size={20} />
                Nouveau salon
              </button>
            </div>

            <div className="flex-1 overflow-y-auto">
              {rooms.length > 0 ? (
                rooms.map((room) => (
                  <button
                    key={room.id}
                    onClick={() => setSelectedRoom(room)}
                    className={`w-full p-4 border-b border-gray-200 hover:bg-white transition-colors text-left ${
                      selectedRoom?.id === room.id ? 'bg-white border-l-4 border-l-purple-600' : ''
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className={`p-2 rounded-lg ${
                        room.type === 'group' ? 'bg-purple-100' : 'bg-blue-100'
                      }`}>
                        {room.type === 'group' ? <Hash size={20} /> : <User size={20} />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="font-semibold text-gray-900 truncate">{room.name}</h4>
                        {room.last_message && (
                          <p className="text-sm text-gray-600 truncate">{room.last_message}</p>
                        )}
                        {room.last_message_at && (
                          <p className="text-xs text-gray-500 mt-1">
                            {new Date(room.last_message_at).toLocaleTimeString('fr-FR', {
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </p>
                        )}
                      </div>
                    </div>
                  </button>
                ))
              ) : (
                <div className="p-8 text-center text-gray-500">
                  <MessageCircle className="mx-auto mb-3 text-gray-400" size={48} />
                  <p>Aucun salon de chat</p>
                  <p className="text-sm mt-1">Créez-en un pour commencer</p>
                </div>
              )}
            </div>
          </div>

          <div className="flex-1 flex flex-col">
            {selectedRoom ? (
              <>
                <div className="p-4 border-b border-gray-200 bg-white">
                  <h3 className="text-lg font-bold text-gray-900">{selectedRoom.name}</h3>
                  {selectedRoom.description && (
                    <p className="text-sm text-gray-600 mt-1">{selectedRoom.description}</p>
                  )}
                </div>

                <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-gray-50">
                  {messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`flex ${
                        msg.sender_id === currentAdmin?.id ? 'justify-end' : 'justify-start'
                      }`}
                    >
                      <div
                        className={`max-w-lg rounded-lg p-4 ${
                          msg.sender_id === currentAdmin?.id
                            ? 'bg-purple-600 text-white'
                            : 'bg-white border border-gray-200'
                        }`}
                      >
                        {msg.sender_id !== currentAdmin?.id && (
                          <div className="font-semibold text-sm mb-1">{msg.sender_name}</div>
                        )}
                        <p className="whitespace-pre-wrap">{msg.message}</p>
                        <div
                          className={`text-xs mt-2 ${
                            msg.sender_id === currentAdmin?.id ? 'text-purple-200' : 'text-gray-500'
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

                <div className="p-4 border-t border-gray-200 bg-white">
                  <div className="flex gap-3">
                    <input
                      type="text"
                      value={newMessage}
                      onChange={(e) => setNewMessage(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && !e.shiftKey && handleSendMessage()}
                      placeholder="Écrire un message..."
                      className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                    />
                    <button
                      onClick={handleSendMessage}
                      disabled={!newMessage.trim()}
                      className="flex items-center gap-2 bg-purple-600 text-white px-6 py-3 rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                      <Send size={20} />
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center text-gray-500">
                <div className="text-center">
                  <MessageCircle className="mx-auto mb-3 text-gray-400" size={64} />
                  <p className="text-lg font-semibold">Sélectionnez un salon</p>
                  <p className="text-sm mt-1">Choisissez un salon pour commencer la conversation</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {showCreateRoom && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50" onClick={() => setShowCreateRoom(false)}>
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-xl font-bold text-gray-900 mb-4">Créer un nouveau salon</h3>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Nom du salon
                </label>
                <input
                  type="text"
                  value={roomName}
                  onChange={(e) => setRoomName(e.target.value)}
                  placeholder="Ex: Support Technique"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Description (optionnelle)
                </label>
                <textarea
                  value={roomDescription}
                  onChange={(e) => setRoomDescription(e.target.value)}
                  placeholder="Description du salon..."
                  rows={3}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Ajouter des membres
                </label>
                <div className="relative mb-2">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Rechercher un admin..."
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  />
                </div>
                <div className="max-h-48 overflow-y-auto border border-gray-200 rounded-lg">
                  {filteredAdmins.map((admin) => (
                    <label
                      key={admin.id}
                      className="flex items-center gap-3 p-3 hover:bg-gray-50 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={selectedAdmins.includes(admin.id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedAdmins([...selectedAdmins, admin.id]);
                          } else {
                            setSelectedAdmins(selectedAdmins.filter(id => id !== admin.id));
                          }
                        }}
                        className="rounded border-gray-300 text-purple-600 focus:ring-purple-500"
                      />
                      <span className="text-gray-900">{admin.full_name}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setShowCreateRoom(false)}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Annuler
              </button>
              <button
                onClick={handleCreateRoom}
                disabled={!roomName.trim()}
                className="flex-1 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Créer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
