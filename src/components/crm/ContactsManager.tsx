import { useState, useEffect } from 'react';
import { Plus, Search, Mail, Phone, Building2, Edit, Trash2, User, Filter, Calendar, Activity, Tag, MessageCircle, ChevronLeft, ChevronRight } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import ContactForm from './ContactForm';
import { useNavigate } from '../../hooks/useNavigate';

export default function ContactsManager() {
  const [contacts, setContacts] = useState<any[]>([]);
  const [filteredContacts, setFilteredContacts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingContact, setEditingContact] = useState<any>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStage, setFilterStage] = useState('all');
  const [filterImportance, setFilterImportance] = useState('all');
  const [filterEntityType, setFilterEntityType] = useState('all');
  const [selectedContact, setSelectedContact] = useState<any>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;
  const navigate = useNavigate();

  useEffect(() => {
    fetchContacts();
  }, []);

  useEffect(() => {
    filterContacts();
  }, [contacts, searchTerm, filterStage, filterImportance, filterEntityType]);

  useEffect(() => {
    setCurrentPage(1);
  }, [filteredContacts.length]);

  const isWhatsAppNumber = (phone: string | null, mobile: string | null) => {
    return phone || mobile;
  };

  const handleWhatsAppClick = (contact: any) => {
    sessionStorage.setItem('whatsapp_selected_contact', JSON.stringify({
      id: contact.id,
      first_name: contact.first_name,
      last_name: contact.last_name,
      phone: contact.phone,
      mobile: contact.mobile,
      organization: contact.organization
    }));

    const url = new URL(window.location.href);
    url.searchParams.set('tab', 'whatsapp');
    window.history.pushState({}, '', url);
    window.location.reload();
  };

  const fetchContacts = async () => {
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
        .from('crm_contacts')
        .select('*')
        .eq('company_id', profile.company_id)
        .neq('organization', 'Lengo360 Platform')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setContacts(data || []);
    } catch (error: any) {
      alert(error.message);
    } finally {
      setLoading(false);
    }
  };

  const filterContacts = () => {
    let filtered = contacts;

    if (searchTerm) {
      filtered = filtered.filter(contact =>
        `${contact.first_name} ${contact.last_name}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
        contact.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        contact.organization?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (filterStage !== 'all') {
      filtered = filtered.filter(contact => contact.lifecycle_stage === filterStage);
    }

    if (filterImportance !== 'all') {
      filtered = filtered.filter(contact => contact.importance === filterImportance);
    }

    if (filterEntityType !== 'all') {
      filtered = filtered.filter(contact =>
        contact.entity_types && contact.entity_types.includes(filterEntityType)
      );
    }

    setFilteredContacts(filtered);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer ce contact ?')) return;

    try {
      const { error } = await supabase
        .from('crm_contacts')
        .delete()
        .eq('id', id);

      if (error) throw error;
      await fetchContacts();
    } catch (error: any) {
      alert(error.message);
    }
  };

  const getImportanceColor = (importance: string) => {
    const colors: any = {
      low: 'bg-gray-100 text-gray-700',
      normal: 'bg-blue-100 text-blue-700',
      high: 'bg-orange-100 text-orange-700',
      critical: 'bg-red-100 text-red-700'
    };
    return colors[importance] || colors.normal;
  };

  const getStageColor = (stage: string) => {
    const colors: any = {
      lead: 'bg-yellow-100 text-yellow-700',
      prospect: 'bg-blue-100 text-blue-700',
      customer: 'bg-green-100 text-green-700',
      partner: 'bg-purple-100 text-purple-700',
      inactive: 'bg-gray-100 text-gray-700'
    };
    return colors[stage] || colors.lead;
  };

  const getEntityTypeColor = (entityType: string) => {
    const colors: any = {
      client: 'bg-emerald-100 text-emerald-700',
      fournisseur: 'bg-orange-100 text-orange-700',
      partenaire: 'bg-indigo-100 text-indigo-700',
      prospect: 'bg-cyan-100 text-cyan-700'
    };
    return colors[entityType] || 'bg-gray-100 text-gray-700';
  };

  const getEntityTypeLabel = (entityType: string) => {
    const labels: any = {
      client: 'Client',
      fournisseur: 'Fournisseur',
      partenaire: 'Partenaire',
      prospect: 'Prospect'
    };
    return labels[entityType] || entityType;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">Chargement...</div>
      </div>
    );
  }

  if (showForm) {
    return (
      <ContactForm
        contact={editingContact}
        onSave={() => {
          setShowForm(false);
          setEditingContact(null);
          fetchContacts();
        }}
        onCancel={() => {
          setShowForm(false);
          setEditingContact(null);
        }}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Gestion des Contacts</h2>
          <p className="text-gray-600 mt-1">{filteredContacts.length} contacts trouvés</p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg flex items-center gap-2 font-medium shadow-sm"
        >
          <Plus size={20} />
          Nouveau Contact
        </button>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
        <div className="flex flex-col gap-4">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
              <input
                type="text"
                placeholder="Rechercher un contact..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:border-transparent"
              />
            </div>
            <select
              value={filterStage}
              onChange={(e) => setFilterStage(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600"
            >
              <option value="all">Tous les statuts</option>
              <option value="lead">Lead</option>
              <option value="prospect">Prospect</option>
              <option value="customer">Client</option>
              <option value="partner">Partenaire</option>
              <option value="inactive">Inactif</option>
            </select>
            <select
              value={filterImportance}
              onChange={(e) => setFilterImportance(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600"
            >
              <option value="all">Toutes priorités</option>
              <option value="low">Basse</option>
              <option value="normal">Normale</option>
              <option value="high">Haute</option>
              <option value="critical">Critique</option>
            </select>
            <select
              value={filterEntityType}
              onChange={(e) => setFilterEntityType(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600"
            >
              <option value="all">Tous les types</option>
              <option value="client">Client</option>
              <option value="fournisseur">Fournisseur</option>
              <option value="partenaire">Partenaire</option>
              <option value="prospect">Prospect</option>
            </select>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="text-left py-3 px-4 text-xs font-semibold text-gray-700 uppercase tracking-wider">Contact</th>
                <th className="text-left py-3 px-4 text-xs font-semibold text-gray-700 uppercase tracking-wider">Organisation</th>
                <th className="text-left py-3 px-4 text-xs font-semibold text-gray-700 uppercase tracking-wider">Email</th>
                <th className="text-left py-3 px-4 text-xs font-semibold text-gray-700 uppercase tracking-wider">Téléphone</th>
                <th className="text-left py-3 px-4 text-xs font-semibold text-gray-700 uppercase tracking-wider">Statut</th>
                <th className="text-left py-3 px-4 text-xs font-semibold text-gray-700 uppercase tracking-wider">Type</th>
                <th className="text-center py-3 px-4 text-xs font-semibold text-gray-700 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {filteredContacts
                .slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage)
                .map((contact) => (
                <tr key={contact.id} className="hover:bg-gray-50 transition-colors">
                  <td className="py-4 px-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-blue-700 rounded-full flex items-center justify-center text-white font-semibold text-sm flex-shrink-0">
                        {contact.first_name[0]}{contact.last_name[0]}
                      </div>
                      <div>
                        <div className="font-semibold text-gray-900">
                          {contact.first_name} {contact.last_name}
                        </div>
                        {contact.title && (
                          <div className="text-xs text-gray-600">{contact.title}</div>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="py-4 px-4">
                    {contact.organization && (
                      <div className="flex items-center gap-2 text-sm text-gray-700">
                        <Building2 size={14} className="text-gray-400" />
                        <span>{contact.organization}</span>
                      </div>
                    )}
                  </td>
                  <td className="py-4 px-4">
                    {contact.email && (
                      <a href={`mailto:${contact.email}`} className="text-sm text-blue-600 hover:text-blue-800 hover:underline truncate max-w-[200px]">
                        {contact.email}
                      </a>
                    )}
                  </td>
                  <td className="py-4 px-4">
                    <div className="flex flex-col gap-1">
                      {contact.phone && (
                        <div className="text-sm text-gray-700">{contact.phone}</div>
                      )}
                      {contact.mobile && (
                        <div className="text-sm text-gray-700">{contact.mobile}</div>
                      )}
                    </div>
                  </td>
                  <td className="py-4 px-4">
                    <div className="flex flex-col gap-1">
                      <span className={`inline-flex px-2 py-1 text-xs rounded-full w-fit ${getStageColor(contact.lifecycle_stage)}`}>
                        {contact.lifecycle_stage}
                      </span>
                      <span className={`inline-flex px-2 py-1 text-xs rounded-full w-fit ${getImportanceColor(contact.importance)}`}>
                        {contact.importance}
                      </span>
                    </div>
                  </td>
                  <td className="py-4 px-4">
                    {contact.entity_types && contact.entity_types.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {contact.entity_types.map((type: string, index: number) => (
                          <span
                            key={index}
                            className={`px-2 py-1 text-xs font-medium rounded-full ${getEntityTypeColor(type)}`}
                          >
                            {getEntityTypeLabel(type)}
                          </span>
                        ))}
                      </div>
                    )}
                  </td>
                  <td className="py-4 px-4">
                    <div className="flex items-center justify-center gap-2">
                      {isWhatsAppNumber(contact.phone, contact.mobile) && (
                        <button
                          onClick={() => handleWhatsAppClick(contact)}
                          className="p-2 bg-green-50 hover:bg-green-100 text-green-600 rounded-lg transition-colors"
                          title="Contacter via WhatsApp"
                        >
                          <MessageCircle size={18} />
                        </button>
                      )}
                      <button
                        onClick={() => {
                          setEditingContact(contact);
                          setShowForm(true);
                        }}
                        className="p-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg transition-colors"
                        title="Modifier"
                      >
                        <Edit size={18} />
                      </button>
                      <button
                        onClick={() => handleDelete(contact.id)}
                        className="p-2 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg transition-colors"
                        title="Supprimer"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {filteredContacts.length > itemsPerPage && (
          <div className="px-4 py-3 bg-gray-50 border-t border-gray-200 flex items-center justify-between">
            <div className="text-sm text-gray-700">
              Affichage de {((currentPage - 1) * itemsPerPage) + 1} à {Math.min(currentPage * itemsPerPage, filteredContacts.length)} sur {filteredContacts.length} contacts
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                disabled={currentPage === 1}
                className={`px-3 py-2 rounded-lg flex items-center gap-2 ${
                  currentPage === 1
                    ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                    : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
                }`}
              >
                <ChevronLeft size={18} />
                Précédent
              </button>
              <div className="flex items-center gap-1">
                {Array.from({ length: Math.ceil(filteredContacts.length / itemsPerPage) }, (_, i) => i + 1).map(page => (
                  <button
                    key={page}
                    onClick={() => setCurrentPage(page)}
                    className={`w-10 h-10 rounded-lg font-medium ${
                      currentPage === page
                        ? 'bg-blue-600 text-white'
                        : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    {page}
                  </button>
                ))}
              </div>
              <button
                onClick={() => setCurrentPage(prev => Math.min(Math.ceil(filteredContacts.length / itemsPerPage), prev + 1))}
                disabled={currentPage === Math.ceil(filteredContacts.length / itemsPerPage)}
                className={`px-3 py-2 rounded-lg flex items-center gap-2 ${
                  currentPage === Math.ceil(filteredContacts.length / itemsPerPage)
                    ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                    : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
                }`}
              >
                Suivant
                <ChevronRight size={18} />
              </button>
            </div>
          </div>
        )}
      </div>

      {filteredContacts.length === 0 && (
        <div className="text-center py-12 bg-gray-50 rounded-xl">
          <User size={48} className="mx-auto text-gray-400 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">Aucun contact trouvé</h3>
          <p className="text-gray-600 mb-4">Commencez par ajouter votre premier contact</p>
          <button
            onClick={() => setShowForm(true)}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg inline-flex items-center gap-2"
          >
            <Plus size={20} />
            Ajouter un contact
          </button>
        </div>
      )}

    </div>
  );
}
