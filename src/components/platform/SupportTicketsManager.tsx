import { useState, useEffect, useRef } from 'react';
import { MessageSquare, Search, Filter, Plus, User, Clock, AlertCircle, CheckCircle, XCircle, Send, Paperclip, Eye, Edit, MessageCircle, Users } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { usePersistedState } from '../../hooks/usePersistedState';
import CompanyChatManager from './CompanyChatManager';
import AdminInternalChat from './AdminInternalChat';

interface SupportTicket {
  id: string;
  ticket_number: string;
  company_id: string | null;
  company_name?: string;
  user_id: string;
  user_name?: string;
  subject: string;
  description: string;
  status: 'open' | 'in_progress' | 'resolved' | 'closed';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  assigned_to: string | null;
  assigned_admin_name?: string;
  created_at: string;
  updated_at: string;
  resolved_at: string | null;
}

interface TicketMessage {
  id: string;
  ticket_id: string;
  sender_id: string;
  sender_name?: string;
  sender_type: 'user' | 'admin';
  message: string;
  is_internal: boolean;
  created_at: string;
}

interface PlatformAdmin {
  id: string;
  user_id: string;
  full_name?: string;
}

export default function SupportTicketsManager() {
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [filteredTickets, setFilteredTickets] = useState<SupportTicket[]>([]);
  const [selectedTicket, setSelectedTicket] = usePersistedState<SupportTicket | null>('platform_selected_ticket', null);
  const [messages, setMessages] = useState<TicketMessage[]>([]);
  const [admins, setAdmins] = useState<PlatformAdmin[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterPriority, setFilterPriority] = useState<string>('all');
  const [newMessage, setNewMessage] = useState('');
  const [isInternalNote, setIsInternalNote] = useState(false);
  const [showCompanyChatModal, setShowCompanyChatModal] = useState(false);
  const [showInternalChatModal, setShowInternalChatModal] = useState(false);
  const [currentView, setCurrentView] = usePersistedState<'list' | 'detail'>('platform_ticket_view', 'list');
  const messagesContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    loadData();
    subscribeToTicketMessages();
  }, []);

  useEffect(() => {
    filterTickets();
  }, [tickets, searchTerm, filterStatus, filterPriority]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const loadData = async () => {
    await Promise.all([
      loadTickets(),
      loadAdmins()
    ]);
    setLoading(false);
  };

  const loadTickets = async () => {
    try {
      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/portal-admin-stats`;

      const response = await fetch(apiUrl, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
          'Content-Type': 'application/json',
        },
      });

      const data = await response.json();

      if (response.ok && data.tickets) {
        const mappedTickets = data.tickets.map((ticket: any) => ({
          ...ticket,
          company_name: ticket.companies?.name || 'N/A',
          user_name: ticket.profiles?.full_name || 'Utilisateur',
          assigned_admin_name: ticket.platform_admins?.profiles?.full_name || null
        }));
        setTickets(mappedTickets);
      } else {
      }
    } catch (error) {
    }
  };

  const loadAdmins = async () => {
    try {
      // Load portal admins from credentials table
      const { data, error } = await supabase
        .from('platform_admin_credentials')
        .select('id, full_name')
        .eq('is_active', true);

      if (error) throw error;

      const mapped = (data || []).map((admin: any) => ({
        id: admin.id,
        user_id: admin.id,
        full_name: admin.full_name || 'Admin'
      }));

      setAdmins(mapped);
    } catch (error) {
    }
  };

  const loadTicketMessages = async (ticketId: string) => {
    try {
      const { data, error } = await supabase
        .from('ticket_messages')
        .select('*')
        .eq('ticket_id', ticketId)
        .order('created_at', { ascending: true });

      if (error) throw error;

      setMessages(data || []);
    } catch (error) {
    }
  };

  const subscribeToTicketMessages = () => {
    const channel = supabase
      .channel('ticket_messages_changes')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'ticket_messages'
        },
        (payload) => {
          if (selectedTicket && payload.new.ticket_id === selectedTicket.id) {
            loadTicketMessages(selectedTicket.id);
          }
          loadTickets();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  };

  const filterTickets = () => {
    let filtered = tickets;

    if (searchTerm) {
      filtered = filtered.filter(
        ticket =>
          ticket.ticket_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
          ticket.subject.toLowerCase().includes(searchTerm.toLowerCase()) ||
          ticket.company_name?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (filterStatus !== 'all') {
      filtered = filtered.filter(ticket => ticket.status === filterStatus);
    }

    if (filterPriority !== 'all') {
      filtered = filtered.filter(ticket => ticket.priority === filterPriority);
    }

    setFilteredTickets(filtered);
  };

  const scrollToBottom = () => {
    if (messagesContainerRef.current) {
      messagesContainerRef.current.scrollTop = messagesContainerRef.current.scrollHeight;
    }
  };

  const handleSelectTicket = async (ticket: SupportTicket) => {
    setSelectedTicket(ticket);
    setCurrentView('detail');
    await loadTicketMessages(ticket.id);
  };

  const handleUpdateTicketStatus = async (ticketId: string, status: string) => {
    try {
      const adminData = sessionStorage.getItem('portal_admin');
      if (!adminData) {
        alert('Session expirée. Veuillez vous reconnecter.');
        return;
      }

      const admin = JSON.parse(adminData);
      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/portal-admin-tickets/${ticketId}`;

      const response = await fetch(apiUrl, {
        method: 'PATCH',
        headers: {
          'X-Admin-ID': admin.id,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          status,
          resolved_at: status === 'resolved' ? new Date().toISOString() : null
        })
      });

      if (!response.ok) {
        throw new Error('Failed to update ticket status');
      }

      await loadTickets();
      if (selectedTicket?.id === ticketId) {
        setSelectedTicket({ ...selectedTicket, status: status as any });
      }
    } catch (error) {
      alert('Erreur lors de la mise à jour du statut');
    }
  };

  const handleAssignTicket = async (ticketId: string, adminId: string | null) => {
    try {
      const adminData = sessionStorage.getItem('portal_admin');
      if (!adminData) {
        alert('Session expirée. Veuillez vous reconnecter.');
        return;
      }

      const admin = JSON.parse(adminData);
      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/portal-admin-tickets/${ticketId}`;

      const response = await fetch(apiUrl, {
        method: 'PATCH',
        headers: {
          'X-Admin-ID': admin.id,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          assigned_to: adminId,
          status: adminId ? 'in_progress' : 'open'
        })
      });

      if (!response.ok) {
        throw new Error('Failed to assign ticket');
      }

      await loadTickets();
      if (selectedTicket?.id === ticketId) {
        const assignedAdmin = admins.find(a => a.id === adminId);
        setSelectedTicket({
          ...selectedTicket,
          assigned_to: adminId,
          assigned_admin_name: assignedAdmin?.full_name || null,
          status: adminId ? 'in_progress' : 'open'
        });
      }
    } catch (error) {
      alert('Erreur lors de l\'assignation');
    }
  };

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !selectedTicket) return;

    try {
      const adminData = sessionStorage.getItem('portal_admin');
      if (!adminData) {
        alert('Session expirée. Veuillez vous reconnecter.');
        return;
      }

      const admin = JSON.parse(adminData);

      const { error } = await supabase
        .from('ticket_messages')
        .insert([{
          ticket_id: selectedTicket.id,
          sender_id: admin.id,
          sender_name: admin.full_name || 'Administrateur',
          sender_type: 'admin',
          message: newMessage,
          is_internal: isInternalNote
        }]);

      if (error) throw error;

      setNewMessage('');
      setIsInternalNote(false);
      await loadTicketMessages(selectedTicket.id);
    } catch (error) {
      alert('Erreur lors de l\'envoi du message');
    }
  };

  const getStatusBadge = (status: string) => {
    const styles = {
      open: 'bg-blue-100 text-blue-800',
      in_progress: 'bg-yellow-100 text-yellow-800',
      resolved: 'bg-green-100 text-green-800',
      closed: 'bg-gray-100 text-gray-800'
    };
    const labels = {
      open: 'Ouvert',
      in_progress: 'En cours',
      resolved: 'Résolu',
      closed: 'Fermé'
    };
    return (
      <span className={`px-3 py-1 rounded-full text-xs font-semibold ${styles[status as keyof typeof styles]}`}>
        {labels[status as keyof typeof labels]}
      </span>
    );
  };

  const getPriorityBadge = (priority: string) => {
    const styles = {
      low: 'bg-gray-100 text-gray-800',
      medium: 'bg-blue-100 text-blue-800',
      high: 'bg-orange-100 text-orange-800',
      urgent: 'bg-red-100 text-red-800'
    };
    const labels = {
      low: 'Basse',
      medium: 'Moyenne',
      high: 'Haute',
      urgent: 'Urgente'
    };
    return (
      <span className={`px-3 py-1 rounded-full text-xs font-semibold ${styles[priority as keyof typeof styles]}`}>
        {labels[priority as keyof typeof labels]}
      </span>
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Chargement...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Gestion du Support</h2>
          <p className="text-gray-600 mt-1">Gérez les tickets de support et communiquez avec votre équipe</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => setShowCompanyChatModal(true)}
            className="flex items-center gap-2 bg-gradient-to-r from-blue-600 to-cyan-600 text-white px-4 py-2 rounded-lg hover:from-blue-700 hover:to-cyan-700 transition-all shadow-md"
          >
            <MessageCircle size={20} />
            Chat Entreprises
          </button>
          <button
            onClick={() => setShowInternalChatModal(true)}
            className="flex items-center gap-2 bg-gradient-to-r from-purple-600 to-pink-600 text-white px-4 py-2 rounded-lg hover:from-purple-700 hover:to-pink-700 transition-all shadow-md"
          >
            <Users size={20} />
            Chat Équipe
          </button>
        </div>
      </div>

      {currentView === 'list' ? (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200">
          <div className="p-6 border-b border-gray-200">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                <input
                  type="text"
                  placeholder="Rechercher par numéro, sujet ou entreprise..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="all">Tous les statuts</option>
                <option value="open">Ouvert</option>
                <option value="in_progress">En cours</option>
                <option value="resolved">Résolu</option>
                <option value="closed">Fermé</option>
              </select>
              <select
                value={filterPriority}
                onChange={(e) => setFilterPriority(e.target.value)}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="all">Toutes les priorités</option>
                <option value="low">Basse</option>
                <option value="medium">Moyenne</option>
                <option value="high">Haute</option>
                <option value="urgent">Urgente</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">N° Ticket</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Entreprise</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Sujet</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Statut</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Priorité</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Assigné à</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredTickets.length > 0 ? (
                  filteredTickets.map((ticket) => (
                    <tr key={ticket.id} className="hover:bg-gray-50 cursor-pointer" onClick={() => handleSelectTicket(ticket)}>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="text-sm font-mono font-semibold text-blue-600">{ticket.ticket_number}</span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="text-sm text-gray-900">{ticket.company_name}</span>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-sm text-gray-900">{ticket.subject}</span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {getStatusBadge(ticket.status)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {getPriorityBadge(ticket.priority)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="text-sm text-gray-600">
                          {ticket.assigned_admin_name || 'Non assigné'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="text-sm text-gray-600">
                          {new Date(ticket.created_at).toLocaleDateString('fr-FR')}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSelectTicket(ticket);
                          }}
                          className="text-blue-600 hover:text-blue-800"
                        >
                          <Eye size={18} />
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={8} className="px-6 py-12 text-center text-gray-500">
                      Aucun ticket trouvé
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : selectedTicket && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <button
                onClick={() => setCurrentView('list')}
                className="text-blue-600 hover:text-blue-800 mb-4 flex items-center gap-2"
              >
                ← Retour à la liste
              </button>

              <div className="flex items-start justify-between mb-6">
                <div>
                  <h3 className="text-2xl font-bold text-gray-900 mb-2">{selectedTicket.subject}</h3>
                  <div className="flex items-center gap-4 text-sm text-gray-600">
                    <span className="font-mono font-semibold text-blue-600">{selectedTicket.ticket_number}</span>
                    <span>•</span>
                    <span>{selectedTicket.company_name}</span>
                    <span>•</span>
                    <span>{selectedTicket.user_name}</span>
                  </div>
                </div>
                <div className="flex flex-col gap-2">
                  {getStatusBadge(selectedTicket.status)}
                  {getPriorityBadge(selectedTicket.priority)}
                </div>
              </div>

              <div>
                <h4 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                  <MessageSquare size={20} />
                  Conversation
                </h4>

                <div className="bg-gray-50 rounded-lg border border-gray-200 overflow-hidden flex flex-col" style={{ height: 'calc(100vh - 400px)', minHeight: '500px', maxHeight: '700px' }}>
                  <div ref={messagesContainerRef} className="flex-1 overflow-y-auto p-4 space-y-3 scroll-smooth">
                    {messages.length === 0 ? (
                      <div className="flex items-center justify-center h-full text-gray-400">
                        <div className="text-center">
                          <MessageSquare size={48} className="mx-auto mb-2 opacity-50" />
                          <p>Aucun message pour le moment</p>
                        </div>
                      </div>
                    ) : (
                      messages.map((msg) => (
                        <div
                          key={msg.id}
                          className={`flex ${msg.sender_type === 'admin' ? 'justify-end' : 'justify-start'} mb-2`}
                        >
                          <div
                            className={`max-w-[70%] rounded-2xl px-4 py-3 shadow-sm ${
                              msg.is_internal
                                ? 'bg-amber-50 border border-amber-200'
                                : msg.sender_type === 'admin'
                                ? 'bg-blue-600 text-white'
                                : 'bg-white border border-gray-200'
                            }`}
                          >
                            {msg.is_internal && (
                              <div className="flex items-center gap-1 text-amber-700 text-xs font-medium mb-1.5 pb-1.5 border-b border-amber-200">
                                <AlertCircle size={12} />
                                Note interne
                              </div>
                            )}
                            <div className="flex items-center gap-2 mb-1">
                              <span className={`text-xs font-medium ${
                                msg.is_internal ? 'text-amber-900' : msg.sender_type === 'admin' ? 'text-blue-100' : 'text-gray-900'
                              }`}>
                                {msg.sender_name}
                              </span>
                              <span className={`text-[10px] ${
                                msg.is_internal ? 'text-amber-600' : msg.sender_type === 'admin' ? 'text-blue-200' : 'text-gray-400'
                              }`}>
                                {new Date(msg.created_at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                              </span>
                            </div>
                            <p className={`text-sm leading-relaxed whitespace-pre-wrap ${
                              msg.is_internal ? 'text-amber-900' : msg.sender_type === 'admin' ? 'text-white' : 'text-gray-700'
                            }`}>
                              {msg.message}
                            </p>
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  <div className="border-t border-gray-200 bg-white p-4 flex-shrink-0">
                    <div className="space-y-3">
                      <textarea
                        value={newMessage}
                        onChange={(e) => setNewMessage(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && !e.shiftKey) {
                            e.preventDefault();
                            if (newMessage.trim()) {
                              handleSendMessage();
                            }
                          }
                        }}
                        placeholder="Écrire une réponse... (Entrée pour envoyer, Shift+Entrée pour nouvelle ligne)"
                        rows={4}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-y text-sm min-h-[100px] max-h-[200px]"
                      />
                      <div className="flex items-center justify-between">
                        <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer hover:text-gray-800 transition-colors">
                          <input
                            type="checkbox"
                            checked={isInternalNote}
                            onChange={(e) => setIsInternalNote(e.target.checked)}
                            className="rounded border-gray-300 text-amber-500 focus:ring-amber-500"
                          />
                          <span className="flex items-center gap-1.5">
                            <AlertCircle size={14} />
                            Note interne
                          </span>
                        </label>
                        <button
                          onClick={handleSendMessage}
                          disabled={!newMessage.trim()}
                          className="flex items-center gap-2 bg-blue-600 text-white px-5 py-2.5 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all font-medium text-sm shadow-sm hover:shadow"
                        >
                          <Send size={16} />
                          Envoyer
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <h4 className="font-semibold text-gray-900 mb-4">Détails du ticket</h4>

              <div className="bg-gray-50 rounded-lg p-4 mb-4">
                <h5 className="text-xs font-semibold text-gray-600 uppercase mb-2">Description</h5>
                <p className="text-sm text-gray-700 whitespace-pre-wrap">{selectedTicket.description}</p>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Statut</label>
                  <select
                    value={selectedTicket.status}
                    onChange={(e) => handleUpdateTicketStatus(selectedTicket.id, e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="open">Ouvert</option>
                    <option value="in_progress">En cours</option>
                    <option value="resolved">Résolu</option>
                    <option value="closed">Fermé</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Assigner à</label>
                  <select
                    value={selectedTicket.assigned_to || ''}
                    onChange={(e) => handleAssignTicket(selectedTicket.id, e.target.value || null)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="">Non assigné</option>
                    {admins.map((admin) => (
                      <option key={admin.id} value={admin.id}>
                        {admin.full_name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="pt-4 border-t border-gray-200">
                  <div className="flex items-center gap-2 text-sm text-gray-600 mb-2">
                    <Clock size={16} />
                    <span>Créé le</span>
                  </div>
                  <p className="text-sm font-medium text-gray-900">
                    {new Date(selectedTicket.created_at).toLocaleString('fr-FR')}
                  </p>
                </div>

                {selectedTicket.resolved_at && (
                  <div className="pt-4 border-t border-gray-200">
                    <div className="flex items-center gap-2 text-sm text-gray-600 mb-2">
                      <CheckCircle size={16} />
                      <span>Résolu le</span>
                    </div>
                    <p className="text-sm font-medium text-gray-900">
                      {new Date(selectedTicket.resolved_at).toLocaleString('fr-FR')}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {showCompanyChatModal && (
        <CompanyChatManager onClose={() => setShowCompanyChatModal(false)} />
      )}

      {showInternalChatModal && (
        <AdminInternalChat onClose={() => setShowInternalChatModal(false)} />
      )}
    </div>
  );
}
