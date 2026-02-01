import { useState, useEffect } from 'react';
import { Send, Award, Clock, CheckCircle, User, Phone, Mail, MessageCircle, X, ChevronLeft, ChevronRight } from 'lucide-react';
import { supabase } from '../../lib/supabase';

export default function VIPSupport() {
  const [hasNimbaVerified, setHasNimbaVerified] = useState(false);
  const [loading, setLoading] = useState(true);
  const [subject, setSubject] = useState('');
  const [customSubject, setCustomSubject] = useState('');
  const [priority, setPriority] = useState('high');
  const [message, setMessage] = useState('');
  const [tickets, setTickets] = useState<any[]>([]);
  const [selectedTicket, setSelectedTicket] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [replyMessage, setReplyMessage] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const ticketsPerPage = 5;

  const predefinedSubjects = [
    'Problème technique',
    'Question sur une fonctionnalité',
    'Demande de formation',
    'Problème de facturation',
    'Demande d\'amélioration',
    'Problème de connexion',
    'Gestion des utilisateurs',
    'Configuration des paramètres',
    'Intégration et API',
    'Autre'
  ];
  const [accountManager, setAccountManager] = useState({
    name: 'Gestionnaire de Compte VIP',
    title: 'Support VIP',
    photo: '',
    email: 'support@lengo360.com',
    phone: '+225 07 00 00 00 00',
    availability: 'Disponible'
  });

  useEffect(() => {
    checkNimbaVerified();
    loadTickets();
    loadAccountManager();

    const ticketsChannel = supabase
      .channel('vip-tickets-changes')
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
        .channel(`vip-messages-${selectedTicket.id}`)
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

  const loadAccountManager = async () => {
    try {
      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/portal-admin-companies`;

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
        },
        body: JSON.stringify({
          action: 'get_active_account_manager'
        }),
      });

      const data = await response.json();

      if (response.ok && data.account_manager) {
        setAccountManager({
          name: data.account_manager.full_name,
          title: 'Gestionnaire de Compte VIP',
          photo: data.account_manager.photo_url || '',
          email: data.account_manager.email,
          phone: data.account_manager.phone,
          availability: data.account_manager.availability
        });
      }
    } catch (error) {
    }
  };

  const checkNimbaVerified = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (!profile?.company_id) return;

      const { data: packData } = await supabase
        .from('company_network_packs')
        .select(`
          *,
          network_packs!inner(slug, name)
        `)
        .eq('company_id', profile.company_id)
        .in('status', ['active', 'cancelled'])
        .gte('expires_at', new Date().toISOString())
        .maybeSingle();

      setHasNimbaVerified(packData?.network_packs?.slug === 'nimba-verified');
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  const loadTickets = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (!profile?.company_id) return;

      const { data, error } = await supabase
        .from('vip_support_tickets')
        .select('*')
        .eq('company_id', profile.company_id)
        .order('created_at', { ascending: false });

      if (error) throw error;

      const formattedTickets = (data || []).map(ticket => ({
        id: ticket.id,
        subject: ticket.subject,
        message: ticket.message,
        status: ticket.status,
        priority: ticket.priority,
        created_at: ticket.created_at,
        response_time: ticket.status === 'open' ? 'En attente' : '15 minutes',
        resolved_at: ticket.resolved_at
      }));

      setTickets(formattedTickets);
    } catch (error) {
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
        .eq('is_admin_message', true)
        .eq('is_read', false);
    } catch (error) {
    }
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket || !replyMessage.trim()) return;

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { error } = await supabase
        .from('vip_ticket_messages')
        .insert([{
          ticket_id: selectedTicket.id,
          sender_type: 'user',
          sender_id: user.id,
          message: replyMessage
        }]);

      if (error) throw error;

      setReplyMessage('');
      loadMessages(selectedTicket.id);
    } catch (error) {
      alert('Erreur lors de l\'envoi de la réponse');
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim() || !subject) return;

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (!profile?.company_id) return;

      const finalSubject = subject === 'Autre' && customSubject.trim()
        ? customSubject
        : subject;

      const { error } = await supabase
        .from('vip_support_tickets')
        .insert([{
          company_id: profile.company_id,
          user_id: user.id,
          subject: finalSubject,
          message: message,
          status: 'open',
          priority: priority
        }]);

      if (error) throw error;

      setSubject('');
      setCustomSubject('');
      setPriority('high');
      setMessage('');
      loadTickets();

      const responseTime = priority === 'high' ? '15-30 minutes' : priority === 'medium' ? '1-2 heures' : '2-4 heures';
      alert(`Votre message a été envoyé. Temps de réponse estimé : ${responseTime}`);
    } catch (error) {
      alert('Erreur lors de l\'envoi du message');
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'resolved':
        return <span className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-xs font-semibold">Résolu</span>;
      case 'in_progress':
        return <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-xs font-semibold">En cours</span>;
      case 'new':
        return <span className="px-3 py-1 bg-yellow-100 text-yellow-800 rounded-full text-xs font-semibold">Nouveau</span>;
      default:
        return <span className="px-3 py-1 bg-gray-100 text-gray-800 rounded-full text-xs font-semibold">{status}</span>;
    }
  };

  const getPriorityBadge = (priority: string) => {
    switch (priority) {
      case 'high':
        return <span className="px-2 py-1 bg-red-100 text-red-800 rounded text-xs font-semibold">Haute</span>;
      case 'medium':
        return <span className="px-2 py-1 bg-orange-100 text-orange-800 rounded text-xs font-semibold">Moyenne</span>;
      case 'low':
        return <span className="px-2 py-1 bg-gray-100 text-gray-800 rounded text-xs font-semibold">Basse</span>;
      default:
        return null;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-12 h-12 border-4 border-amber-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!hasNimbaVerified) {
    return (
      <div className="bg-gradient-to-br from-amber-50 to-yellow-50 rounded-xl p-8 text-center">
        <div className="w-16 h-16 bg-amber-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <Award className="text-amber-600" size={32} />
        </div>
        <h3 className="text-xl font-bold text-gray-900 mb-2">Support VIP avec Gestionnaire Dédié</h3>
        <p className="text-gray-600 mb-6">
          Bénéficiez d'un support prioritaire avec un gestionnaire de compte personnel disponible pour vous
        </p>
        <div className="bg-white rounded-lg p-6 mb-6 text-left">
          <h4 className="font-semibold text-gray-900 mb-4">Avantages Support VIP :</h4>
          <ul className="space-y-2 text-gray-700">
            <li className="flex items-start gap-2">
              <User className="text-amber-600 flex-shrink-0 mt-1" size={18} />
              <span>Gestionnaire de compte dédié personnel</span>
            </li>
            <li className="flex items-start gap-2">
              <Clock className="text-amber-600 flex-shrink-0 mt-1" size={18} />
              <span>Temps de réponse prioritaire garanti (15-30 min)</span>
            </li>
            <li className="flex items-start gap-2">
              <Phone className="text-amber-600 flex-shrink-0 mt-1" size={18} />
              <span>Ligne directe et contact privilégié</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle className="text-amber-600 flex-shrink-0 mt-1" size={18} />
              <span>Accès anticipé aux nouvelles fonctionnalités</span>
            </li>
          </ul>
        </div>
        <button className="bg-amber-600 hover:bg-amber-700 text-white px-6 py-3 rounded-lg font-medium transition">
          Passer à Nimba Verified
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="rounded-xl p-6 text-white" style={{ background: '#2362B0' }}>
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold mb-2 flex items-center gap-2">
              Support VIP
              <Award size={28} />
            </h2>
            <p className="opacity-90">Assistance prioritaire avec gestionnaire dédié</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <div className="text-center mb-4">
              <div className="w-24 h-24 bg-gradient-to-br from-amber-100 to-yellow-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <User className="text-amber-600" size={40} />
              </div>
              <h3 className="text-xl font-bold text-gray-900">{accountManager.name}</h3>
              <p className="text-sm text-gray-600 mb-2">{accountManager.title}</p>
              <span className="inline-block px-3 py-1 bg-green-100 text-green-800 rounded-full text-xs font-semibold">
                {accountManager.availability}
              </span>
            </div>

            <div className="space-y-3 mt-6">
              <a
                href={`mailto:${accountManager.email}`}
                className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition"
              >
                <Mail className="text-amber-600" size={20} />
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-gray-600">Email</p>
                  <p className="text-sm font-medium text-gray-900 truncate">{accountManager.email}</p>
                </div>
              </a>

              <a
                href={`tel:${accountManager.phone}`}
                className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition"
              >
                <Phone className="text-amber-600" size={20} />
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-gray-600">Téléphone</p>
                  <p className="text-sm font-medium text-gray-900">{accountManager.phone}</p>
                </div>
              </a>
            </div>
          </div>

          <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-xl p-6 border border-green-200">
            <div className="flex items-center gap-3 mb-4">
              <Clock className="text-green-600" size={24} />
              <h3 className="font-bold text-gray-900">Temps de Réponse Garanti</h3>
            </div>
            <div className="space-y-2 text-gray-700">
              <div className="flex items-center justify-between">
                <span>Support prioritaire</span>
                <span className="font-bold text-green-600">15-30 min</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Questions complexes</span>
                <span className="font-bold text-green-600">&lt; 2h</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Disponibilité</span>
                <span className="font-bold text-green-600">7j/7</span>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h3 className="text-lg font-bold text-gray-900 mb-4">Nouvelle Demande de Support</h3>
            <form onSubmit={handleSendMessage} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Sujet de la demande <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                    required
                  >
                    <option value="">Sélectionnez un sujet</option>
                    {predefinedSubjects.map((subj) => (
                      <option key={subj} value={subj}>
                        {subj}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Priorité <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                    required
                  >
                    <option value="high">Haute</option>
                    <option value="medium">Moyenne</option>
                    <option value="low">Basse</option>
                  </select>
                </div>
              </div>

              {subject === 'Autre' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Précisez le sujet <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={customSubject}
                    onChange={(e) => setCustomSubject(e.target.value)}
                    placeholder="Ex: Demande de personnalisation..."
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                    required
                  />
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Votre message <span className="text-red-500">*</span>
                </label>
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  rows={6}
                  placeholder="Décrivez votre question ou problème en détail..."
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                  required
                />
              </div>
              <button
                type="submit"
                className="w-full px-6 py-3 text-white rounded-lg font-medium transition flex items-center justify-center gap-2"
                style={{ background: '#2362B0' }}
                onMouseEnter={(e) => e.currentTarget.style.background = '#1a4d8f'}
                onMouseLeave={(e) => e.currentTarget.style.background = '#2362B0'}
              >
                <Send size={20} />
                Envoyer (Réponse prioritaire garantie)
              </button>
            </form>
          </div>

          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h3 className="text-lg font-bold text-gray-900 mb-4">Historique de Support</h3>

            {tickets.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                <MessageCircle size={48} className="mx-auto mb-3 text-gray-400" />
                <p>Aucun ticket de support pour le moment</p>
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-gray-200">
                        <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Sujet</th>
                        <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Statut</th>
                        <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Priorité</th>
                        <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Créé le</th>
                        <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {tickets
                        .slice((currentPage - 1) * ticketsPerPage, currentPage * ticketsPerPage)
                        .map((ticket) => (
                          <tr key={ticket.id} className="border-b border-gray-100 hover:bg-amber-50 transition">
                            <td className="py-3 px-4">
                              <div className="font-medium text-gray-900">{ticket.subject}</div>
                              {ticket.resolved_at && (
                                <div className="flex items-center gap-1 text-xs text-green-600 mt-1">
                                  <CheckCircle size={12} />
                                  <span>Résolu le {new Date(ticket.resolved_at).toLocaleDateString('fr-FR')}</span>
                                </div>
                              )}
                            </td>
                            <td className="py-3 px-4">
                              {getStatusBadge(ticket.status)}
                            </td>
                            <td className="py-3 px-4">
                              {getPriorityBadge(ticket.priority)}
                            </td>
                            <td className="py-3 px-4 text-sm text-gray-600">
                              {new Date(ticket.created_at).toLocaleDateString('fr-FR')}
                            </td>
                            <td className="py-3 px-4">
                              <button
                                onClick={() => setSelectedTicket(ticket)}
                                className="flex items-center gap-2 px-3 py-1.5 text-white rounded-lg transition text-sm font-medium"
                                style={{ background: '#2362B0' }}
                                onMouseEnter={(e) => e.currentTarget.style.background = '#1a4d8f'}
                                onMouseLeave={(e) => e.currentTarget.style.background = '#2362B0'}
                              >
                                <MessageCircle size={14} />
                                Voir
                              </button>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>

                {tickets.length > ticketsPerPage && (
                  <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-200">
                    <div className="text-sm text-gray-600">
                      Affichage de {((currentPage - 1) * ticketsPerPage) + 1} à {Math.min(currentPage * ticketsPerPage, tickets.length)} sur {tickets.length} tickets
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                        disabled={currentPage === 1}
                        className="flex items-center gap-1 px-3 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition"
                      >
                        <ChevronLeft size={16} />
                        Précédent
                      </button>
                      <button
                        onClick={() => setCurrentPage(prev => Math.min(Math.ceil(tickets.length / ticketsPerPage), prev + 1))}
                        disabled={currentPage >= Math.ceil(tickets.length / ticketsPerPage)}
                        className="flex items-center gap-1 px-3 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition"
                      >
                        Suivant
                        <ChevronRight size={16} />
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {selectedTicket && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-hidden flex flex-col">
            <div className="p-6 text-white flex items-center justify-between" style={{ background: '#2362B0' }}>
              <div>
                <h3 className="text-xl font-bold mb-1">{selectedTicket.subject}</h3>
                <div className="flex items-center gap-2">
                  {getStatusBadge(selectedTicket.status)}
                  {getPriorityBadge(selectedTicket.priority)}
                </div>
              </div>
              <button
                onClick={() => setSelectedTicket(null)}
                className="p-2 hover:bg-white hover:bg-opacity-20 rounded-lg transition"
              >
                <X size={24} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              <div className="bg-gray-50 rounded-lg p-4 border-l-4 border-amber-500">
                <div className="flex items-center gap-2 mb-2">
                  <User size={16} className="text-gray-600" />
                  <span className="text-sm font-semibold text-gray-900">Vous</span>
                  <span className="text-xs text-gray-500">
                    {new Date(selectedTicket.created_at).toLocaleString('fr-FR')}
                  </span>
                </div>
                <p className="text-gray-700">{selectedTicket.message}</p>
              </div>

              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`rounded-lg p-4 border-l-4 ${
                    msg.sender_type === 'admin'
                      ? 'bg-blue-50 border-blue-500'
                      : 'bg-gray-50 border-amber-500'
                  }`}
                >
                  <div className="flex items-center gap-2 mb-2">
                    <User size={16} className="text-gray-600" />
                    <span className="text-sm font-semibold text-gray-900">
                      {msg.sender_type === 'admin' ? accountManager.name : 'Vous'}
                    </span>
                    <span className="text-xs text-gray-500">
                      {new Date(msg.created_at).toLocaleString('fr-FR')}
                    </span>
                  </div>
                  <p className="text-gray-700 whitespace-pre-wrap">{msg.message}</p>
                </div>
              ))}

              {messages.length === 0 && (
                <div className="text-center py-8 text-gray-500">
                  <MessageCircle size={48} className="mx-auto mb-3 text-gray-400" />
                  <p>En attente de réponse du support...</p>
                </div>
              )}
            </div>

            {selectedTicket.status !== 'resolved' && selectedTicket.status !== 'closed' && (
              <form onSubmit={handleSendReply} className="border-t border-gray-200 p-6">
                <div className="space-y-3">
                  <textarea
                    value={replyMessage}
                    onChange={(e) => setReplyMessage(e.target.value)}
                    placeholder="Tapez votre réponse..."
                    rows={3}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                    required
                  />
                  <button
                    type="submit"
                    className="w-full px-6 py-3 text-white rounded-lg font-medium transition flex items-center justify-center gap-2"
                    style={{ background: '#2362B0' }}
                    onMouseEnter={(e) => e.currentTarget.style.background = '#1a4d8f'}
                    onMouseLeave={(e) => e.currentTarget.style.background = '#2362B0'}
                  >
                    <Send size={18} />
                    Envoyer
                  </button>
                </div>
              </form>
            )}

            {(selectedTicket.status === 'resolved' || selectedTicket.status === 'closed') && (
              <div className="border-t border-gray-200 p-6 bg-green-50">
                <div className="flex items-center gap-2 text-green-700">
                  <CheckCircle size={20} />
                  <span className="font-medium">Ce ticket a été résolu</span>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
