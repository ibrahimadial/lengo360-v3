import { useState, useEffect } from 'react';
import { MessageCircle, User, Clock, CheckCircle, AlertCircle, Search, Filter, Send } from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface VIPTicket {
  id: string;
  company_id: string;
  user_id: string;
  subject: string;
  message: string;
  status: 'open' | 'in_progress' | 'resolved' | 'closed';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  created_at: string;
  updated_at: string;
  resolved_at?: string;
  companies?: {
    name: string;
  };
  profiles?: {
    full_name: string;
  };
}

interface TicketMessage {
  id: string;
  ticket_id: string;
  sender_type: 'user' | 'admin';
  sender_id: string;
  message: string;
  created_at: string;
}

export default function VIPSupportManager() {
  const [tickets, setTickets] = useState<VIPTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [selectedTicket, setSelectedTicket] = useState<VIPTicket | null>(null);
  const [messages, setMessages] = useState<TicketMessage[]>([]);
  const [replyMessage, setReplyMessage] = useState('');

  useEffect(() => {
    loadTickets();

    const ticketsChannel = supabase
      .channel('portal-vip-tickets-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'vip_support_tickets'
        },
        () => {
          loadTickets();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(ticketsChannel);
    };
  }, []);

  useEffect(() => {
    if (selectedTicket) {
      loadMessages(selectedTicket.id);

      const messagesChannel = supabase
        .channel(`portal-vip-messages-${selectedTicket.id}`)
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'vip_ticket_messages',
            filter: `ticket_id=eq.${selectedTicket.id}`
          },
          () => {
            loadMessages(selectedTicket.id);
          }
        )
        .subscribe();

      return () => {
        supabase.removeChannel(messagesChannel);
      };
    }
  }, [selectedTicket]);

  const loadTickets = async () => {
    try {
      const { data, error } = await supabase
        .from('vip_support_tickets')
        .select(`
          *,
          companies(name),
          profiles(first_name, last_name)
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Map data to add full_name from first_name and last_name
      const mappedData = (data || []).map(ticket => ({
        ...ticket,
        profiles: ticket.profiles ? {
          ...ticket.profiles,
          full_name: `${ticket.profiles.first_name || ''} ${ticket.profiles.last_name || ''}`.trim() || 'Utilisateur'
        } : null
      }));

      setTickets(mappedData);
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  const loadMessages = async (ticketId: string) => {
    try {
      const { data, error } = await supabase
        .from('vip_ticket_messages')
        .select('*')
        .eq('ticket_id', ticketId)
        .order('created_at', { ascending: true });

      if (error) throw error;
      setMessages(data || []);

      await supabase
        .from('vip_ticket_messages')
        .update({ is_read: true })
        .eq('ticket_id', ticketId)
        .eq('is_admin_message', false)
        .eq('is_read', false);
    } catch (error) {
    }
  };

  const handleStatusChange = async (ticketId: string, newStatus: string) => {
    try {
      const updateData: any = { status: newStatus, updated_at: new Date().toISOString() };

      if (newStatus === 'resolved' || newStatus === 'closed') {
        updateData.resolved_at = new Date().toISOString();
      }

      const { error } = await supabase
        .from('vip_support_tickets')
        .update(updateData)
        .eq('id', ticketId);

      if (error) throw error;
      loadTickets();

      if (selectedTicket?.id === ticketId) {
        setSelectedTicket({ ...selectedTicket, status: newStatus as any });
      }
    } catch (error) {
      alert('Erreur lors de la mise à jour du statut');
    }
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket || !replyMessage.trim()) return;

    try {
      const adminData = sessionStorage.getItem('portal_admin');
      if (!adminData) return;

      const admin = JSON.parse(adminData);

      const { error } = await supabase
        .from('vip_ticket_messages')
        .insert([{
          ticket_id: selectedTicket.id,
          sender_type: 'admin',
          sender_id: admin.id,
          message: replyMessage
        }]);

      if (error) throw error;

      setReplyMessage('');
      loadMessages(selectedTicket.id);

      if (selectedTicket.status === 'open') {
        handleStatusChange(selectedTicket.id, 'in_progress');
      }
    } catch (error) {
      alert('Erreur lors de l\'envoi de la réponse');
    }
  };

  const filteredTickets = tickets.filter(ticket => {
    const matchesSearch =
      ticket.subject.toLowerCase().includes(searchTerm.toLowerCase()) ||
      ticket.companies?.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      ticket.profiles?.full_name.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = filterStatus === 'all' || ticket.status === filterStatus;

    return matchesSearch && matchesStatus;
  });

  const statusColors = {
    open: 'bg-blue-100 text-blue-700',
    in_progress: 'bg-yellow-100 text-yellow-700',
    resolved: 'bg-green-100 text-green-700',
    closed: 'bg-gray-100 text-gray-700'
  };

  const statusLabels = {
    open: 'Ouvert',
    in_progress: 'En cours',
    resolved: 'Résolu',
    closed: 'Fermé'
  };

  const priorityColors = {
    low: 'bg-gray-100 text-gray-700',
    medium: 'bg-blue-100 text-blue-700',
    high: 'bg-orange-100 text-orange-700',
    urgent: 'bg-red-100 text-red-700'
  };

  const priorityLabels = {
    low: 'Basse',
    medium: 'Moyenne',
    high: 'Haute',
    urgent: 'Urgente'
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Chargement...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Support VIP Lengo Network</h2>
        <p className="text-gray-600 mt-1">Gérez les demandes de support des membres Nimba Verified</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Tickets ouverts</p>
              <p className="text-2xl font-bold text-blue-600">
                {tickets.filter(t => t.status === 'open').length}
              </p>
            </div>
            <AlertCircle className="text-blue-600" size={32} />
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">En cours</p>
              <p className="text-2xl font-bold text-yellow-600">
                {tickets.filter(t => t.status === 'in_progress').length}
              </p>
            </div>
            <Clock className="text-yellow-600" size={32} />
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Résolus</p>
              <p className="text-2xl font-bold text-green-600">
                {tickets.filter(t => t.status === 'resolved').length}
              </p>
            </div>
            <CheckCircle className="text-green-600" size={32} />
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total</p>
              <p className="text-2xl font-bold text-gray-900">{tickets.length}</p>
            </div>
            <MessageCircle className="text-gray-400" size={32} />
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-4">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="Rechercher un ticket..."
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
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-4">
          <h3 className="text-lg font-bold text-gray-900">Liste des tickets</h3>

          {filteredTickets.map((ticket) => (
            <div
              key={ticket.id}
              onClick={() => setSelectedTicket(ticket)}
              className={`bg-white rounded-xl border-2 p-4 cursor-pointer transition-all ${
                selectedTicket?.id === ticket.id
                  ? 'border-blue-500 shadow-lg'
                  : 'border-gray-200 hover:border-blue-300'
              }`}
            >
              <div className="flex items-start justify-between mb-2">
                <h4 className="font-semibold text-gray-900">{ticket.subject}</h4>
                <span className={`px-2 py-1 rounded-full text-xs font-semibold ${statusColors[ticket.status]}`}>
                  {statusLabels[ticket.status]}
                </span>
              </div>

              <p className="text-sm text-gray-600 mb-3 line-clamp-2">{ticket.message}</p>

              <div className="flex items-center justify-between text-xs text-gray-500">
                <div className="flex items-center gap-2">
                  <User size={14} />
                  <span>{ticket.profiles?.full_name}</span>
                  <span>•</span>
                  <span>{ticket.companies?.name}</span>
                </div>
                <span className={`px-2 py-1 rounded-full ${priorityColors[ticket.priority]}`}>
                  {priorityLabels[ticket.priority]}
                </span>
              </div>

              <div className="mt-2 text-xs text-gray-400">
                {new Date(ticket.created_at).toLocaleString('fr-FR')}
              </div>
            </div>
          ))}

          {filteredTickets.length === 0 && (
            <div className="text-center py-12 bg-white rounded-xl border border-gray-200">
              <MessageCircle size={48} className="mx-auto text-gray-400 mb-4" />
              <p className="text-gray-600">Aucun ticket trouvé</p>
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          {selectedTicket ? (
            <div className="space-y-4">
              <div className="border-b border-gray-200 pb-4">
                <div className="flex items-start justify-between mb-2">
                  <h3 className="text-xl font-bold text-gray-900">{selectedTicket.subject}</h3>
                  <select
                    value={selectedTicket.status}
                    onChange={(e) => handleStatusChange(selectedTicket.id, e.target.value)}
                    className={`px-3 py-1 rounded-lg text-sm font-semibold ${statusColors[selectedTicket.status]}`}
                  >
                    <option value="open">Ouvert</option>
                    <option value="in_progress">En cours</option>
                    <option value="resolved">Résolu</option>
                    <option value="closed">Fermé</option>
                  </select>
                </div>

                <div className="space-y-2 text-sm text-gray-600">
                  <p><strong>Entreprise:</strong> {selectedTicket.companies?.name}</p>
                  <p><strong>Contact:</strong> {selectedTicket.profiles?.full_name}</p>
                  <p><strong>Priorité:</strong>
                    <span className={`ml-2 px-2 py-1 rounded-full text-xs font-semibold ${priorityColors[selectedTicket.priority]}`}>
                      {priorityLabels[selectedTicket.priority]}
                    </span>
                  </p>
                  <p><strong>Créé le:</strong> {new Date(selectedTicket.created_at).toLocaleString('fr-FR')}</p>
                </div>
              </div>

              <div className="space-y-4 max-h-96 overflow-y-auto">
                <div className="bg-gray-50 rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <User size={16} className="text-gray-600" />
                    <span className="text-sm font-semibold text-gray-900">{selectedTicket.profiles?.full_name}</span>
                    <span className="text-xs text-gray-500">
                      {new Date(selectedTicket.created_at).toLocaleString('fr-FR')}
                    </span>
                  </div>
                  <p className="text-gray-700">{selectedTicket.message}</p>
                </div>

                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`rounded-lg p-4 ${
                      msg.sender_type === 'admin' ? 'bg-blue-50 ml-8' : 'bg-gray-50 mr-8'
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-2">
                      <User size={16} className="text-gray-600" />
                      <span className="text-sm font-semibold text-gray-900">
                        {msg.sender_type === 'admin' ? 'Support Lengo' : selectedTicket.profiles?.full_name}
                      </span>
                      <span className="text-xs text-gray-500">
                        {new Date(msg.created_at).toLocaleString('fr-FR')}
                      </span>
                    </div>
                    <p className="text-gray-700">{msg.message}</p>
                  </div>
                ))}
              </div>

              <form onSubmit={handleSendReply} className="border-t border-gray-200 pt-4">
                <textarea
                  value={replyMessage}
                  onChange={(e) => setReplyMessage(e.target.value)}
                  placeholder="Tapez votre réponse..."
                  rows={4}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent mb-2"
                  required
                />
                <button
                  type="submit"
                  className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  <Send size={18} />
                  Envoyer la réponse
                </button>
              </form>
            </div>
          ) : (
            <div className="text-center py-12">
              <MessageCircle size={48} className="mx-auto text-gray-400 mb-4" />
              <p className="text-gray-600">Sélectionnez un ticket pour voir les détails</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
