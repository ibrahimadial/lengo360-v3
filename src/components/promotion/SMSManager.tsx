import { useState, useEffect } from 'react';
import { MessageSquare, Send, Users, Settings, Plus, Trash2, Edit2, Copy, Zap, History, Clock, CheckCircle, XCircle } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';

interface SMSCampaign {
  id: string;
  company_id: string;
  name: string;
  type: string;
  subject: string | null;
  content: string;
  target_audience: string | null;
  status: string;
  scheduled_at: string | null;
  sent_at: string | null;
  total_recipients: number;
  successful_sends: number;
  failed_sends: number;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

interface SMSTemplate {
  id: string;
  name: string;
  content: string;
}

interface LengoApiCredentials {
  api_key?: string;
  sender_id?: string;
}

interface Customer {
  id: string;
  name: string;
  mobile: string;
  email: string;
}

interface QuickSMSHistory {
  id: string;
  recipient_name: string | null;
  recipient_phone: string;
  message: string;
  character_count: number;
  sms_count: number;
  status: string;
  error_message: string | null;
  sent_at: string;
  sent_by: string;
}

export default function SMSManager() {
  const [campaigns, setCampaigns] = useState<SMSCampaign[]>([]);
  const [templates, setTemplates] = useState<SMSTemplate[]>([]);
  const [showCampaignForm, setShowCampaignForm] = useState(false);
  const [showTemplateForm, setShowTemplateForm] = useState(false);
  const [showApiSettings, setShowApiSettings] = useState(false);
  const [showSendModal, setShowSendModal] = useState(false);
  const [selectedCampaign, setSelectedCampaign] = useState<SMSCampaign | null>(null);
  const [editingCampaign, setEditingCampaign] = useState<SMSCampaign | null>(null);
  const [editingTemplate, setEditingTemplate] = useState<SMSTemplate | null>(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [companyId, setCompanyId] = useState<string>('');
  const [apiCredentials, setApiCredentials] = useState<LengoApiCredentials>({});
  const [recipients, setRecipients] = useState<string>('');
  const [showQuickSMSModal, setShowQuickSMSModal] = useState(false);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [quickSMSData, setQuickSMSData] = useState({
    selectedCustomerId: '',
    phoneNumber: '',
    message: '',
  });
  const [sendingQuickSMS, setSendingQuickSMS] = useState(false);
  const [countryCode, setCountryCode] = useState('+224');
  const [quickSMSHistory, setQuickSMSHistory] = useState<QuickSMSHistory[]>([]);
  const [showQuickSMSHistory, setShowQuickSMSHistory] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;
  const { user } = useAuth();

  const [formData, setFormData] = useState({
    name: '',
    content: '',
    target_audience: '',
    scheduled_at: '',
  });

  const [templateFormData, setTemplateFormData] = useState({
    name: '',
    content: '',
  });

  useEffect(() => {
    loadData();
  }, [user]);

  const loadData = async () => {
    if (!user) return;

    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (!profile?.company_id) return;
      setCompanyId(profile.company_id);

      await Promise.all([
        loadCampaigns(profile.company_id),
        loadTemplates(profile.company_id),
        loadApiCredentials(profile.company_id),
        loadCustomers(profile.company_id),
        loadCountryCode(profile.company_id),
        loadQuickSMSHistory(profile.company_id),
      ]);

      setLoading(false);
    } catch (error) {
      setLoading(false);
    }
  };

  const loadCampaigns = async (companyId: string) => {
    const { data, error } = await supabase
      .from('promotion_campaigns')
      .select('*')
      .eq('company_id', companyId)
      .eq('type', 'sms')
      .order('created_at', { ascending: false });

    if (error) {
      return;
    }

    setCampaigns(data || []);
  };

  const loadTemplates = async (companyId: string) => {
    const { data, error } = await supabase
      .from('sms_templates')
      .select('*')
      .eq('company_id', companyId)
      .order('created_at', { ascending: false });

    if (error) {
      return;
    }

    setTemplates(data || []);
  };

  const loadApiCredentials = async (companyId: string) => {
    const { data, error } = await supabase
      .from('api_credentials')
      .select('*')
      .eq('company_id', companyId)
      .eq('service', 'lengo_sms')
      .maybeSingle();

    if (error) {
      return;
    }

    if (data && data.credentials) {
      setApiCredentials(data.credentials);
    }
  };

  const loadCustomers = async (companyId: string) => {
    const { data, error } = await supabase
      .from('customers')
      .select('id, name, mobile, email')
      .eq('company_id', companyId)
      .order('name', { ascending: true });

    if (error) {
      return;
    }

    setCustomers(data || []);
  };

  const loadCountryCode = async (companyId: string) => {
    const { data: company } = await supabase
      .from('companies')
      .select('country')
      .eq('id', companyId)
      .maybeSingle();

    if (company?.country) {
      const { data: countryData } = await supabase
        .from('active_countries')
        .select('phone_prefix')
        .eq('name', company.country)
        .eq('is_active', true)
        .maybeSingle();

      if (countryData?.phone_prefix) {
        setCountryCode(countryData.phone_prefix);
      }
    }
  };

  const loadQuickSMSHistory = async (companyId: string) => {
    const { data, error } = await supabase
      .from('quick_sms_history')
      .select('*')
      .eq('company_id', companyId)
      .order('sent_at', { ascending: false })
      .limit(50);

    if (error) {
      return;
    }

    setQuickSMSHistory(data || []);
  };

  const handleSubmitCampaign = async (e: React.FormEvent) => {
    e.preventDefault();

    const campaignData = {
      company_id: companyId,
      name: formData.name,
      content: formData.content,
      type: 'sms',
      target_audience: formData.target_audience,
      scheduled_at: formData.scheduled_at || null,
      status: formData.scheduled_at ? 'scheduled' : 'draft',
      created_by: user?.id,
    };

    if (editingCampaign) {
      const { error } = await supabase
        .from('promotion_campaigns')
        .update(campaignData)
        .eq('id', editingCampaign.id);

      if (error) {
        alert('Erreur lors de la mise à jour de la campagne');
        return;
      }
    } else {
      const { error } = await supabase
        .from('promotion_campaigns')
        .insert([campaignData]);

      if (error) {
        alert('Erreur lors de la création de la campagne');
        return;
      }
    }

    setFormData({
      name: '',
      content: '',
      target_audience: '',
      scheduled_at: '',
    });
    setEditingCampaign(null);
    setShowCampaignForm(false);
    loadCampaigns(companyId);
  };

  const handleSubmitTemplate = async (e: React.FormEvent) => {
    e.preventDefault();

    const templateData = {
      company_id: companyId,
      name: templateFormData.name,
      content: templateFormData.content,
      created_by: user?.id,
    };

    if (editingTemplate) {
      const { error } = await supabase
        .from('sms_templates')
        .update(templateData)
        .eq('id', editingTemplate.id);

      if (error) {
        alert('Erreur lors de la mise à jour du modèle');
        return;
      }
    } else {
      const { error } = await supabase
        .from('sms_templates')
        .insert([templateData]);

      if (error) {
        alert('Erreur lors de la création du modèle');
        return;
      }
    }

    setTemplateFormData({
      name: '',
      content: '',
    });
    setEditingTemplate(null);
    setShowTemplateForm(false);
    loadTemplates(companyId);
  };

  const handleSaveApiCredentials = async () => {
    try {
      const { data: existing, error: checkError } = await supabase
        .from('api_credentials')
        .select('id')
        .eq('company_id', companyId)
        .eq('service', 'lengo_sms')
        .maybeSingle();

      if (checkError) {
        alert(`Erreur lors de la vérification: ${checkError.message}`);
        return;
      }

      let error;
      if (existing) {
        const { error: updateError } = await supabase
          .from('api_credentials')
          .update({
            credentials: {
              api_key: apiCredentials.api_key,
              sender_id: apiCredentials.sender_id,
            },
            is_active: true,
            updated_at: new Date().toISOString(),
          })
          .eq('id', existing.id);
        error = updateError;
      } else {
        const { error: insertError } = await supabase
          .from('api_credentials')
          .insert({
            company_id: companyId,
            service: 'lengo_sms',
            credentials: {
              api_key: apiCredentials.api_key,
              sender_id: apiCredentials.sender_id,
            },
            is_active: true,
            created_by: user?.id,
          });
        error = insertError;
      }

      if (error) {
        alert(`Erreur lors de la sauvegarde des identifiants API: ${error.message}`);
        return;
      }

      alert('Identifiants API Lengo SMS sauvegardés avec succès');
      setShowApiSettings(false);
      await loadApiCredentials(companyId);
    } catch (error) {
      alert('Erreur inattendue lors de la sauvegarde');
    }
  };

  const handleDeleteCampaign = async (id: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer cette campagne ?')) return;

    const { error } = await supabase
      .from('promotion_campaigns')
      .delete()
      .eq('id', id);

    if (error) {
      alert('Erreur lors de la suppression de la campagne');
      return;
    }

    loadCampaigns(companyId);
  };

  const handleDeleteTemplate = async (id: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer ce modèle ?')) return;

    const { error } = await supabase
      .from('sms_templates')
      .delete()
      .eq('id', id);

    if (error) {
      alert('Erreur lors de la suppression du modèle');
      return;
    }

    loadTemplates(companyId);
  };

  const handleUseTemplate = (template: SMSTemplate) => {
    setFormData({
      ...formData,
      content: template.content,
    });
    setShowCampaignForm(true);
  };

  const handleSendSMS = async () => {
    if (!selectedCampaign || !recipients.trim()) {
      alert('Veuillez saisir au moins un numéro de téléphone');
      return;
    }

    setSending(true);

    try {
      const phoneNumbers = recipients
        .split(/[,\n]/)
        .map(phone => phone.trim())
        .filter(phone => phone);

      const recipientList = phoneNumbers.map(phone => ({
        phone: phone.startsWith('+') ? phone : `+${phone}`,
      }));

      const { data: { session } } = await supabase.auth.getSession();

      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/send-lengo-sms`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${session?.access_token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            campaign_id: selectedCampaign.id,
            recipients: recipientList,
          }),
        }
      );

      const result = await response.json();

      if (result.status === 'success') {
        alert(
          `SMS envoyés avec succès!\n\nTotal: ${result.data.total}\nRéussis: ${result.data.success}\nÉchecs: ${result.data.failed}`
        );
        setShowSendModal(false);
        setSelectedCampaign(null);
        setRecipients('');
        loadCampaigns(companyId);
      } else {
        alert(`Erreur: ${result.message}`);
      }
    } catch (error) {
      alert('Erreur lors de l\'envoi des SMS');
    } finally {
      setSending(false);
    }
  };

  const getCharacterCount = (text: string) => {
    return text.length;
  };

  const getSMSCount = (text: string) => {
    const length = text.length;
    if (length === 0) return 0;
    if (length <= 160) return 1;
    return Math.ceil(length / 153);
  };

  const handleSendQuickSMS = async () => {
    let phoneNumber = quickSMSData.phoneNumber;

    if (quickSMSData.selectedCustomerId) {
      const customer = customers.find(c => c.id === quickSMSData.selectedCustomerId);
      if (customer?.mobile) {
        phoneNumber = customer.mobile;
      }
    }

    if (!phoneNumber.trim() || !quickSMSData.message.trim()) {
      alert('Veuillez renseigner un numéro de téléphone et un message');
      return;
    }

    if (!apiCredentials.api_key) {
      alert('Veuillez configurer vos identifiants API Lengo SMS dans les paramètres');
      return;
    }

    setSendingQuickSMS(true);

    try {
      const formattedPhone = phoneNumber.startsWith('+')
        ? phoneNumber
        : `${countryCode}${phoneNumber.replace(/^0+/, '')}`;

      const { data: { session } } = await supabase.auth.getSession();

      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/send-quick-sms`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${session?.access_token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            phone: formattedPhone,
            message: quickSMSData.message,
            company_id: companyId,
          }),
        }
      );

      const result = await response.json();

      const recipientName = quickSMSData.selectedCustomerId
        ? customers.find(c => c.id === quickSMSData.selectedCustomerId)?.name || null
        : null;

      const historyData = {
        company_id: companyId,
        sent_by: user?.id,
        recipient_name: recipientName,
        recipient_phone: formattedPhone,
        message: quickSMSData.message,
        character_count: getCharacterCount(quickSMSData.message),
        sms_count: getSMSCount(quickSMSData.message),
        status: (result.success || result.status === 'success') ? 'success' : 'failed',
        error_message: (result.success || result.status === 'success') ? null : (result.message || result.error || 'Erreur inconnue'),
        sent_at: new Date().toISOString(),
      };

      await supabase.from('quick_sms_history').insert([historyData]);

      if (result.success || result.status === 'success') {
        alert('SMS envoyé avec succès!');
        setShowQuickSMSModal(false);
        setQuickSMSData({
          selectedCustomerId: '',
          phoneNumber: '',
          message: '',
        });
        loadQuickSMSHistory(companyId);
      } else {
        alert(`Erreur: ${result.message || result.error || 'Erreur inconnue'}`);
      }
    } catch (error) {

      const recipientName = quickSMSData.selectedCustomerId
        ? customers.find(c => c.id === quickSMSData.selectedCustomerId)?.name || null
        : null;

      const formattedPhone = quickSMSData.phoneNumber.startsWith('+')
        ? quickSMSData.phoneNumber
        : `${countryCode}${quickSMSData.phoneNumber.replace(/^0+/, '')}`;

      await supabase.from('quick_sms_history').insert([{
        company_id: companyId,
        sent_by: user?.id,
        recipient_name: recipientName,
        recipient_phone: formattedPhone,
        message: quickSMSData.message,
        character_count: getCharacterCount(quickSMSData.message),
        sms_count: getSMSCount(quickSMSData.message),
        status: 'failed',
        error_message: error instanceof Error ? error.message : 'Erreur inconnue',
        sent_at: new Date().toISOString(),
      }]);

      alert('Erreur lors de l\'envoi du SMS');
      loadQuickSMSHistory(companyId);
    } finally {
      setSendingQuickSMS(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">Chargement...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
            <MessageSquare className="text-green-600" size={20} />
          </div>
          <div>
            <h2 className="text-xl font-bold text-gray-900">SMS Marketing</h2>
            <p className="text-sm text-gray-600">Gestion des campagnes SMS via Lengo SMS</p>
          </div>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setShowApiSettings(true)}
            className="px-4 py-2 text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 flex items-center gap-2"
          >
            <Settings size={16} />
            API Lengo
          </button>
          <button
            onClick={() => {
              setQuickSMSData({
                selectedCustomerId: '',
                phoneNumber: '',
                message: '',
              });
              setShowQuickSMSModal(true);
            }}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
          >
            <Zap size={16} />
            SMS Rapide
          </button>
          <button
            onClick={() => setShowQuickSMSHistory(true)}
            className="px-4 py-2 text-blue-700 border border-blue-300 bg-blue-50 rounded-lg hover:bg-blue-100 flex items-center gap-2"
          >
            <History size={16} />
            Historique ({quickSMSHistory.length})
          </button>
          <button
            onClick={() => {
              setEditingCampaign(null);
              setFormData({
                name: '',
                content: '',
                target_audience: '',
                scheduled_at: '',
              });
              setShowCampaignForm(true);
            }}
            className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center gap-2"
          >
            <Plus size={16} />
            Nouvelle campagne
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-lg border border-gray-200">
          <div className="flex items-center gap-3 mb-2">
            <Send className="text-green-600" size={20} />
            <span className="text-sm text-gray-600">Campagnes actives</span>
          </div>
          <div className="text-2xl font-bold text-gray-900">
            {campaigns.filter(c => c.status === 'sent' || c.status === 'scheduled').length}
          </div>
        </div>

        <div className="bg-white p-4 rounded-lg border border-gray-200">
          <div className="flex items-center gap-3 mb-2">
            <Users className="text-blue-600" size={20} />
            <span className="text-sm text-gray-600">SMS envoyés</span>
          </div>
          <div className="text-2xl font-bold text-gray-900">
            {campaigns.reduce((sum, c) => sum + (c.successful_sends || 0), 0)}
          </div>
        </div>

        <div className="bg-white p-4 rounded-lg border border-gray-200">
          <div className="flex items-center gap-3 mb-2">
            <MessageSquare className="text-purple-600" size={20} />
            <span className="text-sm text-gray-600">Modèles</span>
          </div>
          <div className="text-2xl font-bold text-gray-900">{templates.length}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-lg border border-gray-200">
          <div className="p-4 border-b border-gray-200 flex items-center justify-between">
            <h3 className="font-semibold text-gray-900">Campagnes SMS</h3>
          </div>
          <div className="p-4 space-y-3 max-h-96 overflow-y-auto">
            {campaigns.length === 0 ? (
              <p className="text-center text-gray-500 py-8">Aucune campagne</p>
            ) : (
              campaigns.map((campaign) => (
                <div key={campaign.id} className="border border-gray-200 rounded-lg p-4 hover:border-green-300 transition-colors">
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex-1">
                      <h4 className="font-semibold text-gray-900">{campaign.name}</h4>
                      <p className="text-sm text-gray-600 mt-1 line-clamp-2">{campaign.content}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      {campaign.status === 'draft' && (
                        <button
                          onClick={() => {
                            setSelectedCampaign(campaign);
                            setShowSendModal(true);
                          }}
                          className="p-1 text-green-600 hover:bg-green-50 rounded"
                          title="Envoyer les SMS"
                        >
                          <Send size={16} />
                        </button>
                      )}
                      <button
                        onClick={() => {
                          setEditingCampaign(campaign);
                          setFormData({
                            name: campaign.name,
                            content: campaign.content,
                            target_audience: campaign.target_audience || '',
                            scheduled_at: campaign.scheduled_at || '',
                          });
                          setShowCampaignForm(true);
                        }}
                        className="p-1 text-blue-600 hover:bg-blue-50 rounded"
                      >
                        <Edit2 size={16} />
                      </button>
                      <button
                        onClick={() => handleDeleteCampaign(campaign.id)}
                        className="p-1 text-red-600 hover:bg-red-50 rounded"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 text-xs text-gray-500">
                    <span className={`px-2 py-1 rounded ${
                      campaign.status === 'sent' ? 'bg-green-100 text-green-700' :
                      campaign.status === 'scheduled' ? 'bg-blue-100 text-blue-700' :
                      'bg-gray-100 text-gray-700'
                    }`}>
                      {campaign.status === 'sent' ? 'Envoyée' :
                       campaign.status === 'scheduled' ? 'Programmée' :
                       campaign.status === 'draft' ? 'Brouillon' : campaign.status}
                    </span>
                    {campaign.total_recipients > 0 && (
                      <span>{campaign.successful_sends}/{campaign.total_recipients} envoyés</span>
                    )}
                    <span>{getSMSCount(campaign.content)} SMS</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="bg-white rounded-lg border border-gray-200">
          <div className="p-4 border-b border-gray-200 flex items-center justify-between">
            <h3 className="font-semibold text-gray-900">Modèles SMS</h3>
            <button
              onClick={() => {
                setEditingTemplate(null);
                setTemplateFormData({
                  name: '',
                  content: '',
                });
                setShowTemplateForm(true);
              }}
              className="text-sm text-green-600 hover:text-green-700 flex items-center gap-1"
            >
              <Plus size={14} />
              Ajouter
            </button>
          </div>
          <div className="p-4 space-y-3 max-h-96 overflow-y-auto">
            {templates.length === 0 ? (
              <p className="text-center text-gray-500 py-8">Aucun modèle</p>
            ) : (
              templates.map((template) => (
                <div key={template.id} className="border border-gray-200 rounded-lg p-4 hover:border-green-300 transition-colors">
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex-1">
                      <h4 className="font-semibold text-gray-900">{template.name}</h4>
                      <p className="text-sm text-gray-600 mt-1 line-clamp-2">{template.content}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleUseTemplate(template)}
                        className="p-1 text-green-600 hover:bg-green-50 rounded"
                        title="Utiliser ce modèle"
                      >
                        <Copy size={16} />
                      </button>
                      <button
                        onClick={() => {
                          setEditingTemplate(template);
                          setTemplateFormData({
                            name: template.name,
                            content: template.content,
                          });
                          setShowTemplateForm(true);
                        }}
                        className="p-1 text-blue-600 hover:bg-blue-50 rounded"
                      >
                        <Edit2 size={16} />
                      </button>
                      <button
                        onClick={() => handleDeleteTemplate(template.id)}
                        className="p-1 text-red-600 hover:bg-red-50 rounded"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                  <div className="text-xs text-gray-500">
                    {getCharacterCount(template.content)} caractères • {getSMSCount(template.content)} SMS
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {showCampaignForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200" style={{ backgroundColor: '#2362B0' }}>
              <h3 className="text-lg font-semibold text-white">
                {editingCampaign ? 'Modifier la campagne' : 'Nouvelle campagne SMS'}
              </h3>
            </div>
            <form onSubmit={handleSubmitCampaign} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Nom de la campagne *
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Message SMS *
                </label>
                <textarea
                  value={formData.content}
                  onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                  rows={6}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  placeholder="Votre message SMS..."
                  required
                />
                <div className="flex justify-between text-xs text-gray-500 mt-1">
                  <span>{getCharacterCount(formData.content)} caractères</span>
                  <span>{getSMSCount(formData.content)} SMS</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Audience cible *
                  </label>
                  <select
                    value={formData.target_audience}
                    onChange={(e) => setFormData({ ...formData, target_audience: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                    required
                  >
                    <option value="">Sélectionnez une audience</option>
                    <option value="all">Toutes les entreprises</option>
                    <option value="unpaid">Entreprises avec impayés</option>
                    <option value="partial_payment">Entreprises avec paiements partiels</option>
                    <option value="expired_quotes">Entreprises avec devis expirés</option>
                    <option value="up_to_date">Entreprises à jour</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Programmer l'envoi
                  </label>
                  <input
                    type="datetime-local"
                    value={formData.scheduled_at}
                    onChange={(e) => setFormData({ ...formData, scheduled_at: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                <p className="text-xs font-medium text-blue-900 mb-1">Variables disponibles :</p>
                <div className="flex flex-wrap gap-2 text-xs">
                  <span className="px-2 py-1 bg-white border border-blue-300 rounded text-blue-700 font-mono">
                    {'{nom_entreprise}'}
                  </span>
                  <span className="px-2 py-1 bg-white border border-blue-300 rounded text-blue-700 font-mono">
                    {'{depuis}'}
                  </span>
                </div>
                <p className="text-xs text-blue-700 mt-1">
                  Utilisez ces variables dans votre message pour le personnaliser automatiquement
                </p>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="submit"
                  className="flex-1 bg-green-600 text-white py-2 rounded-lg hover:bg-green-700"
                >
                  {editingCampaign ? 'Mettre à jour' : 'Créer la campagne'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowCampaignForm(false);
                    setEditingCampaign(null);
                  }}
                  className="flex-1 bg-gray-100 text-gray-700 py-2 rounded-lg hover:bg-gray-200"
                >
                  Annuler
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showTemplateForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900">
                {editingTemplate ? 'Modifier le modèle' : 'Nouveau modèle SMS'}
              </h3>
            </div>
            <form onSubmit={handleSubmitTemplate} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Nom du modèle *
                </label>
                <input
                  type="text"
                  value={templateFormData.name}
                  onChange={(e) => setTemplateFormData({ ...templateFormData, name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Message *
                </label>
                <textarea
                  value={templateFormData.content}
                  onChange={(e) => setTemplateFormData({ ...templateFormData, content: e.target.value })}
                  rows={6}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  required
                />
                <div className="flex justify-between text-xs text-gray-500 mt-1">
                  <span>{getCharacterCount(templateFormData.content)} caractères</span>
                  <span>{getSMSCount(templateFormData.content)} SMS</span>
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="submit"
                  className="flex-1 bg-green-600 text-white py-2 rounded-lg hover:bg-green-700"
                >
                  {editingTemplate ? 'Mettre à jour' : 'Créer le modèle'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowTemplateForm(false);
                    setEditingTemplate(null);
                  }}
                  className="flex-1 bg-gray-100 text-gray-700 py-2 rounded-lg hover:bg-gray-200"
                >
                  Annuler
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showApiSettings && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-lg w-full">
            <div className="p-6 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900">Configuration API Lengo SMS</h3>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  API Key Lengo SMS
                </label>
                <input
                  type="password"
                  value={apiCredentials.api_key || ''}
                  onChange={(e) => setApiCredentials({ ...apiCredentials, api_key: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  placeholder="Votre clé API Lengo SMS"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Sender ID (optionnel)
                </label>
                <input
                  type="text"
                  value={apiCredentials.sender_id || ''}
                  onChange={(e) => setApiCredentials({ ...apiCredentials, sender_id: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  placeholder="Ex: MonEntreprise"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Le nom qui apparaîtra comme expéditeur du SMS (max 11 caractères)
                </p>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  onClick={handleSaveApiCredentials}
                  className="flex-1 bg-green-600 text-white py-2 rounded-lg hover:bg-green-700"
                >
                  Sauvegarder
                </button>
                <button
                  onClick={() => setShowApiSettings(false)}
                  className="flex-1 bg-gray-100 text-gray-700 py-2 rounded-lg hover:bg-gray-200"
                >
                  Annuler
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showSendModal && selectedCampaign && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-2xl w-full">
            <div className="p-6 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900">
                Envoyer la campagne: {selectedCampaign.name}
              </h3>
            </div>
            <div className="p-6 space-y-4">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <h4 className="font-medium text-blue-900 mb-2">Message à envoyer:</h4>
                <p className="text-sm text-blue-800 whitespace-pre-wrap">{selectedCampaign.content}</p>
                <div className="mt-2 text-xs text-blue-600">
                  {getCharacterCount(selectedCampaign.content)} caractères • {getSMSCount(selectedCampaign.content)} SMS par destinataire
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Numéros de téléphone (un par ligne ou séparés par des virgules) *
                </label>
                <textarea
                  value={recipients}
                  onChange={(e) => setRecipients(e.target.value)}
                  rows={8}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg font-mono text-sm"
                  placeholder="+22500000000&#10;+22500000001&#10;ou&#10;+22500000000,+22500000001"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Format international recommandé (avec le code pays, ex: +225 pour la Côte d'Ivoire)
                </p>
                {recipients && (
                  <div className="mt-2 text-sm text-gray-600">
                    {recipients.split(/[,\n]/).filter(p => p.trim()).length} destinataire(s)
                  </div>
                )}
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  onClick={handleSendSMS}
                  disabled={sending || !recipients.trim()}
                  className="flex-1 bg-green-600 text-white py-2 rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {sending ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      Envoi en cours...
                    </>
                  ) : (
                    <>
                      <Send size={16} />
                      Envoyer les SMS
                    </>
                  )}
                </button>
                <button
                  onClick={() => {
                    setShowSendModal(false);
                    setSelectedCampaign(null);
                    setRecipients('');
                  }}
                  disabled={sending}
                  className="flex-1 bg-gray-100 text-gray-700 py-2 rounded-lg hover:bg-gray-200 disabled:opacity-50"
                >
                  Annuler
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showQuickSMSHistory && (() => {
        const totalPages = Math.ceil(quickSMSHistory.length / itemsPerPage);
        const startIndex = (currentPage - 1) * itemsPerPage;
        const endIndex = startIndex + itemsPerPage;
        const currentSMS = quickSMSHistory.slice(startIndex, endIndex);

        return (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-lg max-w-3xl w-full max-h-[90vh] flex flex-col">
              <div className="p-6 border-b border-gray-200 rounded-t-lg" style={{ backgroundColor: '#2362B0' }}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-white bg-opacity-20 rounded-lg flex items-center justify-center">
                      <History className="text-white" size={20} />
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-white">Historique SMS Rapides</h3>
                      <p className="text-sm text-white text-opacity-90">{quickSMSHistory.length} SMS envoyé(s)</p>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      setShowQuickSMSHistory(false);
                      setCurrentPage(1);
                    }}
                    className="text-white hover:text-opacity-80"
                  >
                    <XCircle size={24} />
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-auto p-6">
                {quickSMSHistory.length === 0 ? (
                  <div className="text-center py-12">
                    <History className="mx-auto text-gray-300 mb-4" size={48} />
                    <p className="text-gray-500">Aucun SMS rapide envoyé</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="bg-gray-50 border-b border-gray-200">
                          <th className="text-left px-4 py-3 text-sm font-semibold text-gray-700">ID</th>
                          <th className="text-left px-4 py-3 text-sm font-semibold text-gray-700">Date</th>
                          <th className="text-left px-4 py-3 text-sm font-semibold text-gray-700">De</th>
                          <th className="text-left px-1 py-3 text-sm font-semibold text-gray-700">À</th>
                          <th className="text-center px-1 py-3 text-sm font-semibold text-gray-700">Nombre de SMS</th>
                          <th className="text-center px-4 py-3 text-sm font-semibold text-gray-700">Statut</th>
                        </tr>
                      </thead>
                      <tbody>
                        {currentSMS.map((sms, index) => (
                          <tr
                            key={sms.id}
                            className={`border-b border-gray-200 hover:bg-gray-50 transition-colors ${
                              sms.status === 'failed' ? 'bg-red-50' : ''
                            }`}
                          >
                            <td className="px-4 py-3 text-sm text-gray-600">
                              #{startIndex + index + 1}
                            </td>
                            <td className="px-4 py-3 text-sm text-gray-700 whitespace-nowrap">
                              {new Date(sms.sent_at).toLocaleString('fr-FR', {
                                day: '2-digit',
                                month: '2-digit',
                                year: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </td>
                            <td className="px-4 py-3 text-sm text-gray-700">
                              <div className="flex items-center gap-2">
                                <div className="w-7 h-7 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
                                  <Send className="text-blue-600" size={12} />
                                </div>
                                <span className="font-medium">{apiCredentials.sender_id || 'SMS'}</span>
                              </div>
                            </td>
                            <td className="px-1 py-3 text-sm text-gray-700">
                              <div>
                                {sms.recipient_name && (
                                  <div className="font-medium text-gray-900">{sms.recipient_name}</div>
                                )}
                                <div className={sms.recipient_name ? 'text-gray-600 text-xs' : 'text-gray-900'}>
                                  {sms.recipient_phone}
                                </div>
                              </div>
                            </td>
                            <td className="px-1 py-3 text-sm text-center">
                              <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                                {sms.sms_count}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-center">
                              {sms.status === 'success' ? (
                                <div className="flex items-center justify-center gap-1.5">
                                  <CheckCircle className="text-green-600" size={16} />
                                  <span className="text-xs font-medium text-green-700">Envoyé</span>
                                </div>
                              ) : (
                                <div className="flex items-center justify-center gap-1.5">
                                  <XCircle className="text-red-600" size={16} />
                                  <span className="text-xs font-medium text-red-700">Échec</span>
                                </div>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {quickSMSHistory.length > 0 && (
                <div className="p-6 border-t border-gray-200 bg-gray-50">
                  <div className="flex items-center justify-between">
                    <div className="text-sm text-gray-600">
                      Affichage de {startIndex + 1} à {Math.min(endIndex, quickSMSHistory.length)} sur {quickSMSHistory.length} SMS
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                        disabled={currentPage === 1}
                        className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-white disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                      >
                        Précédent
                      </button>
                      <div className="flex items-center gap-1">
                        {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                          <button
                            key={page}
                            onClick={() => setCurrentPage(page)}
                            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                              currentPage === page
                                ? 'bg-blue-600 text-white'
                                : 'text-gray-700 hover:bg-white border border-gray-300'
                            }`}
                          >
                            {page}
                          </button>
                        ))}
                      </div>
                      <button
                        onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                        disabled={currentPage === totalPages}
                        className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-white disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                      >
                        Suivant
                      </button>
                    </div>
                  </div>
                  <div className="mt-4">
                    <button
                      onClick={() => {
                        setShowQuickSMSHistory(false);
                        setCurrentPage(1);
                      }}
                      className="w-full bg-gray-200 text-gray-700 py-2.5 rounded-lg hover:bg-gray-300 font-medium"
                    >
                      Fermer
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {showQuickSMSModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                  <Zap className="text-blue-600" size={20} />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">SMS Rapide</h3>
                  <p className="text-sm text-gray-600">Envoyer un SMS unique à un client ou un numéro</p>
                </div>
              </div>
            </div>

            <div className="p-6 space-y-4">
              <div className="bg-gradient-to-r from-blue-50 to-blue-100 border border-blue-200 rounded-lg p-4">
                <h4 className="font-medium text-blue-900 mb-3 flex items-center gap-2">
                  <Users size={16} />
                  Destinataire
                </h4>
                <div className="space-y-3">
                  <div>
                    <label className="block text-sm font-medium text-blue-900 mb-2">
                      Sélectionner un client existant
                    </label>
                    <select
                      value={quickSMSData.selectedCustomerId}
                      onChange={(e) => {
                        const customerId = e.target.value;
                        const customer = customers.find(c => c.id === customerId);
                        let localNumber = customer?.mobile || '';

                        if (localNumber.startsWith(countryCode)) {
                          localNumber = localNumber.substring(countryCode.length);
                        } else if (localNumber.startsWith('+')) {
                          const codeLength = countryCode.length;
                          localNumber = localNumber.substring(codeLength);
                        } else if (localNumber.startsWith('0')) {
                          localNumber = localNumber.substring(1);
                        }

                        setQuickSMSData({
                          ...quickSMSData,
                          selectedCustomerId: customerId,
                          phoneNumber: localNumber,
                        });
                      }}
                      className="w-full px-3 py-2 border border-blue-300 rounded-lg bg-white"
                    >
                      <option value="">-- Sélectionner un client --</option>
                      {customers.map((customer) => (
                        <option key={customer.id} value={customer.id}>
                          {customer.name} {customer.mobile ? `(${customer.mobile})` : ''}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="flex-1 border-t border-blue-300"></div>
                    <span className="text-xs text-blue-700 font-medium">OU</span>
                    <div className="flex-1 border-t border-blue-300"></div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-blue-900 mb-2">
                      Saisir un numéro de téléphone
                    </label>
                    <div className="flex gap-2">
                      <div className="bg-gray-100 border border-blue-300 rounded-lg px-3 py-2 flex items-center font-mono font-semibold text-gray-700">
                        {countryCode}
                      </div>
                      <input
                        type="tel"
                        value={quickSMSData.phoneNumber}
                        onChange={(e) => {
                          const value = e.target.value.replace(/[^\d]/g, '');
                          setQuickSMSData({
                            ...quickSMSData,
                            phoneNumber: value,
                            selectedCustomerId: '',
                          });
                        }}
                        className="flex-1 px-3 py-2 border border-blue-300 rounded-lg"
                        placeholder="620000000"
                        disabled={!!quickSMSData.selectedCustomerId}
                      />
                    </div>
                    <p className="text-xs text-blue-700 mt-1">
                      Saisissez le numéro local sans le 0 initial (ex: 620000000)
                    </p>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Message SMS *
                </label>
                <textarea
                  value={quickSMSData.message}
                  onChange={(e) => setQuickSMSData({ ...quickSMSData, message: e.target.value })}
                  rows={6}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Tapez votre message ici..."
                  required
                />
                <div className="flex justify-between text-xs text-gray-500 mt-1">
                  <span>{getCharacterCount(quickSMSData.message)} caractères</span>
                  <span>{getSMSCount(quickSMSData.message)} SMS</span>
                </div>
              </div>

              {quickSMSData.selectedCustomerId && (
                <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                  <p className="text-sm text-green-800">
                    <strong>Destinataire:</strong>{' '}
                    {customers.find(c => c.id === quickSMSData.selectedCustomerId)?.name}
                  </p>
                  <p className="text-sm text-green-700 mt-1">
                    <strong>Numéro:</strong> {countryCode}{quickSMSData.phoneNumber.replace(/^0+/, '')}
                  </p>
                </div>
              )}

              <div className="flex gap-3 pt-4">
                <button
                  onClick={handleSendQuickSMS}
                  disabled={sendingQuickSMS || !quickSMSData.message.trim() || !quickSMSData.phoneNumber.trim()}
                  className="flex-1 bg-blue-600 text-white py-2.5 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 font-medium"
                >
                  {sendingQuickSMS ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      Envoi en cours...
                    </>
                  ) : (
                    <>
                      <Send size={16} />
                      Envoyer le SMS
                    </>
                  )}
                </button>
                <button
                  onClick={() => {
                    setShowQuickSMSModal(false);
                    setQuickSMSData({
                      selectedCustomerId: '',
                      phoneNumber: '',
                      message: '',
                    });
                  }}
                  disabled={sendingQuickSMS}
                  className="flex-1 bg-gray-100 text-gray-700 py-2.5 rounded-lg hover:bg-gray-200 disabled:opacity-50 font-medium"
                >
                  Annuler
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
