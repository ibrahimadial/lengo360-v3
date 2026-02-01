import { useState, useEffect, useCallback } from 'react';
import { Mail, MessageSquare, Send, Users, Filter, CheckCircle, XCircle, Clock, Plus, Search, Building2, Target, ChevronLeft, ChevronRight, Eye, Trash2, X, Download, History, Info } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import FlashInfoManager from './FlashInfoManager';

interface Company {
  id: string;
  name: string;
  email: string;
  phone: string;
  business_type: string;
  business_sector?: string;
  manager_name?: string;
  manager_title?: string;
  segmentation?: {
    company_size?: string;
    region?: string;
    region_guinea?: string;
    country?: string;
    industry_category?: string;
    business_sector?: string;
    civilite?: string;
  };
}

interface Campaign {
  id: string;
  campaign_name: string;
  campaign_type: 'sms' | 'email';
  subject?: string;
  message: string;
  recipient_count: number;
  sent_count: number;
  failed_count: number;
  status: string;
  created_at: string;
  sent_at?: string;
}

interface QuickSmsHistory {
  id: string;
  recipient_phone: string;
  message: string;
  character_count: number;
  sms_count: number;
  status: string;
  error_message?: string;
  sent_at: string;
  created_at: string;
}

interface SegmentationFilters {
  companySize: string[];
  regionGuinea: string[];
  country: string[];
  businessType: string[];
  businessSector: string[];
  civilite: string[];
  specificCompanies: string[];
}

interface ActiveCountry {
  id: string;
  name: string;
  code: string;
  currency: string;
  phone_prefix: string;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

const getCountryFlag = (countryCode: string): string => {
  const codePoints = countryCode
    .toUpperCase()
    .split('')
    .map(char => 127397 + char.charCodeAt(0));
  return String.fromCodePoint(...codePoints);
};

export default function CommunicationManager() {
  const [activeTab, setActiveTab] = useState<'new-campaign' | 'segmentation' | 'quick-sms' | 'history' | 'flash-info'>('new-campaign');
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [filteredCompanies, setFilteredCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  const [campaignType, setCampaignType] = useState<'sms' | 'email'>('email');
  const [campaignName, setCampaignName] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');

  const [activeCountries, setActiveCountries] = useState<ActiveCountry[]>([]);
  const [selectedCountryCode, setSelectedCountryCode] = useState('+224');
  const [quickSmsPhone, setQuickSmsPhone] = useState('');
  const [quickSmsMessage, setQuickSmsMessage] = useState('');
  const [sendingQuickSms, setSendingQuickSms] = useState(false);

  const [quickSmsHistory, setQuickSmsHistory] = useState<QuickSmsHistory[]>([]);
  const [historySearchTerm, setHistorySearchTerm] = useState('');
  const [smsPage, setSmsPage] = useState(1);
  const [campaignsHistoryPage, setCampaignsHistoryPage] = useState(1);
  const itemsPerPage = 10;

  const [filters, setFilters] = useState<SegmentationFilters>({
    companySize: [],
    regionGuinea: [],
    country: [],
    businessType: [],
    businessSector: [],
    civilite: [],
    specificCompanies: []
  });

  const [selectedCompanies, setSelectedCompanies] = useState<Set<string>>(new Set());
  const [currentPage, setCurrentPage] = useState(1);
  const [campaignsPerPage] = useState(10);
  const [selectAll, setSelectAll] = useState(false);
  const [viewCampaign, setViewCampaign] = useState<Campaign | null>(null);
  const [viewSms, setViewSms] = useState<QuickSmsHistory | null>(null);
  const [showExportMenu, setShowExportMenu] = useState(false);

  const companySizes = ['micro', 'small', 'medium', 'large', 'enterprise'];
  const guineaRegions = ['Boké', 'Conakry', 'Faranah', 'Kankan', 'Kindia', 'Labé', 'Mamou', 'N\'Zérékoré'];
  const countries = ['Guinée', 'Sénégal', 'Mali', 'Côte d\'Ivoire', 'Burkina Faso', 'Niger', 'Bénin', 'Togo', 'Ghana', 'Nigeria'];
  const businessSectors = [
    'Agriculture et Agroalimentaire',
    'Commerce et Distribution',
    'Construction et BTP',
    'Éducation et Formation',
    'Santé et Pharmacie',
    'Technologies et Informatique',
    'Transport et Logistique',
    'Hôtellerie et Restauration',
    'Services Financiers',
    'Industrie et Manufacture',
    'Énergie et Mines',
    'Télécommunications',
    'Immobilier',
    'Consulting et Services professionnels',
    'Arts et Divertissement',
    'Autre'
  ];
  const civilites = ['M.', 'Mme', 'Mlle'];

  const applyFilters = useCallback(() => {
    if (!companies || companies.length === 0) {
      setFilteredCompanies([]);
      return;
    }

    let filtered = [...companies];

    if (searchTerm) {
      filtered = filtered.filter(c =>
        c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.email?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (filters?.companySize?.length > 0) {
      filtered = filtered.filter(c =>
        filters.companySize.includes(c.segmentation?.company_size || '')
      );
    }

    if (filters?.regionGuinea?.length > 0) {
      filtered = filtered.filter(c =>
        filters.regionGuinea.includes(c.segmentation?.region || '')
      );
    }

    if (filters?.country?.length > 0) {
      filtered = filtered.filter(c =>
        filters.country.includes(c.segmentation?.country || '')
      );
    }

    if (filters?.businessType?.length > 0) {
      filtered = filtered.filter(c =>
        filters.businessType.includes(c.business_type)
      );
    }

    if (filters?.businessSector?.length > 0) {
      filtered = filtered.filter(c =>
        filters.businessSector.includes(c.business_sector || '')
      );
    }

    if (filters?.civilite?.length > 0) {
      filtered = filtered.filter(c =>
        filters.civilite.includes(c.segmentation?.civilite || '')
      );
    }

    if (filters?.specificCompanies?.length > 0) {
      filtered = filtered.filter(c =>
        filters.specificCompanies.includes(c.id)
      );
    }

    if (companies) {
    }
    setFilteredCompanies(filtered);
  }, [companies, searchTerm, filters]);

  useEffect(() => {
    const loadData = async () => {
      await Promise.all([loadCampaigns(), loadCompanies(), loadQuickSmsHistory(), loadActiveCountries()]);
    };
    loadData();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [applyFilters]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (showExportMenu && !target.closest('.export-menu-container')) {
        setShowExportMenu(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showExportMenu]);

  useEffect(() => {
    setSmsPage(1);
    setCampaignsHistoryPage(1);
  }, [historySearchTerm]);

  const loadActiveCountries = async () => {
    try {
      const { data, error } = await supabase
        .from('active_countries')
        .select('*')
        .eq('is_active', true)
        .order('name', { ascending: true });

      if (error) throw error;
      setActiveCountries(data || []);
    } catch (error) {
    }
  };

  const loadCampaigns = async () => {
    try {
      const { data, error } = await supabase
        .from('platform_communication_campaigns')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setCampaigns(data || []);
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  const loadQuickSmsHistory = async () => {
    try {
      const { data, error } = await supabase
        .from('platform_quick_sms_history')
        .select('*')
        .order('sent_at', { ascending: false });

      if (error) throw error;
      setQuickSmsHistory(data || []);
    } catch (error) {
    }
  };

  const deleteCampaign = async (campaignId: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer cette campagne ?')) {
      return;
    }

    try {
      const { error } = await supabase
        .from('platform_communication_campaigns')
        .delete()
        .eq('id', campaignId);

      if (error) throw error;

      setCampaigns(campaigns.filter(c => c.id !== campaignId));

      const newSelected = new Set(selectedCompanies);
      newSelected.delete(campaignId);
      setSelectedCompanies(newSelected);

      alert('Campagne supprimée avec succès');
    } catch (error: any) {
      alert(`Erreur lors de la suppression: ${error.message}`);
    }
  };

  const deleteSms = async (smsId: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer ce SMS de l\'historique ?')) {
      return;
    }

    try {
      const { error } = await supabase
        .from('platform_quick_sms_history')
        .delete()
        .eq('id', smsId);

      if (error) throw error;

      setQuickSmsHistory(quickSmsHistory.filter(s => s.id !== smsId));
      alert('SMS supprimé avec succès');
    } catch (error: any) {
      alert(`Erreur lors de la suppression: ${error.message}`);
    }
  };

  const deleteSelectedCampaigns = async () => {
    const count = selectedCompanies.size;
    if (count === 0) return;

    if (!confirm(`Êtes-vous sûr de vouloir supprimer ${count} campagne${count > 1 ? 's' : ''} ?`)) {
      return;
    }

    setLoading(true);
    try {
      const campaignIds = Array.from(selectedCompanies);

      const { error } = await supabase
        .from('platform_communication_campaigns')
        .delete()
        .in('id', campaignIds);

      if (error) throw error;

      setCampaigns(campaigns.filter(c => !selectedCompanies.has(c.id)));
      setSelectedCompanies(new Set());
      setSelectAll(false);

      alert(`${count} campagne${count > 1 ? 's supprimées' : ' supprimée'} avec succès`);
    } catch (error: any) {
      alert(`Erreur lors de la suppression: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const exportToCSV = () => {
    if (filteredCompanies.length === 0) {
      alert('Aucune entreprise à exporter');
      return;
    }

    const headers = ['Nom de l\'entreprise', 'Email', 'Téléphone', 'Responsable', 'Titre', 'Type d\'entreprise', 'Secteur'];
    const csvRows = [headers.join(',')];

    filteredCompanies.forEach(company => {
      const row = [
        `"${company.name || ''}"`,
        `"${company.email || ''}"`,
        `"${company.phone || ''}"`,
        `"${company.manager_name || ''}"`,
        `"${company.manager_title || ''}"`,
        `"${company.business_type || ''}"`,
        `"${company.business_sector || ''}"`
      ];
      csvRows.push(row.join(','));
    });

    const csvContent = csvRows.join('\n');
    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `entreprises_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const exportToExcel = () => {
    if (filteredCompanies.length === 0) {
      alert('Aucune entreprise à exporter');
      return;
    }

    const headers = ['Nom de l\'entreprise', 'Email', 'Téléphone', 'Responsable', 'Titre', 'Type d\'entreprise', 'Secteur'];
    let excelContent = '<table><thead><tr>';

    headers.forEach(header => {
      excelContent += `<th>${header}</th>`;
    });
    excelContent += '</tr></thead><tbody>';

    filteredCompanies.forEach(company => {
      excelContent += '<tr>';
      excelContent += `<td>${company.name || ''}</td>`;
      excelContent += `<td>${company.email || ''}</td>`;
      excelContent += `<td>${company.phone || ''}</td>`;
      excelContent += `<td>${company.manager_name || ''}</td>`;
      excelContent += `<td>${company.manager_title || ''}</td>`;
      excelContent += `<td>${company.business_type || ''}</td>`;
      excelContent += `<td>${company.business_sector || ''}</td>`;
      excelContent += '</tr>';
    });

    excelContent += '</tbody></table>';

    const blob = new Blob([excelContent], { type: 'application/vnd.ms-excel' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `entreprises_${new Date().toISOString().split('T')[0]}.xls`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const loadCompanies = async () => {
    try {
      const adminData = sessionStorage.getItem('portal_admin');
      if (!adminData) {
        return;
      }

      const admin = JSON.parse(adminData);
      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/portal-admin-companies`;

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
        },
        body: JSON.stringify({
          admin_id: admin.id,
          action: 'list'
        }),
      });

      const data = await response.json();

      if (!response.ok || data.error) {
        return;
      }


      const formattedCompanies = (data.companies || []).map((company: any) => {
        return {
          id: company.id,
          name: company.name,
          email: company.email,
          phone: company.phone,
          business_type: company.business_type,
          business_sector: company.business_sector,
          manager_name: company.manager_name,
          manager_title: company.manager_title,
          segmentation: {
            business_sector: company.business_sector,
            region: company.region,
            country: company.country,
            company_size: company.company_size
          }
        };
      });

      setCompanies(formattedCompanies);
      setFilteredCompanies(formattedCompanies);
    } catch (error) {
    }
  };

  const toggleFilter = (category: keyof SegmentationFilters, value: string) => {
    setFilters(prev => {
      const current = prev[category] as string[];
      const updated = current.includes(value)
        ? current.filter(v => v !== value)
        : [...current, value];
      return { ...prev, [category]: updated };
    });
  };

  const toggleCompanySelection = (companyId: string) => {
    setSelectedCompanies(prev => {
      const newSet = new Set(prev);
      if (newSet.has(companyId)) {
        newSet.delete(companyId);
      } else {
        newSet.add(companyId);
      }
      return newSet;
    });
  };

  const selectAllFiltered = () => {
    const allIds = new Set(filteredCompanies.map(c => c.id));
    setSelectedCompanies(allIds);
  };

  const deselectAll = () => {
    setSelectedCompanies(new Set());
  };

  const sendCampaign = async () => {
    if (!campaignName || !message) {
      alert('Veuillez remplir tous les champs obligatoires');
      return;
    }

    if (selectedCompanies.size === 0) {
      alert('Veuillez sélectionner au moins un destinataire');
      return;
    }

    if (campaignType === 'email' && !subject) {
      alert('Veuillez ajouter un objet pour l\'email');
      return;
    }

    if (!confirm(`Êtes-vous sûr de vouloir envoyer cette campagne à ${selectedCompanies.size} entreprise(s) ?`)) {
      return;
    }

    try {
      setLoading(true);

      const adminData = sessionStorage.getItem('portal_admin');
      if (!adminData) {
        alert('Session administrateur non trouvée');
        return;
      }

      const admin = JSON.parse(adminData);

      const finalFilters = {
        ...filters,
        specificCompanies: Array.from(selectedCompanies)
      };

      const { data: campaign, error: campaignError } = await supabase
        .from('platform_communication_campaigns')
        .insert({
          admin_id: admin.user_id,
          campaign_name: campaignName,
          campaign_type: campaignType,
          subject: campaignType === 'email' ? subject : null,
          message: message,
          segmentation_filters: finalFilters,
          recipient_count: selectedCompanies.size,
          status: 'sending'
        })
        .select()
        .single();

      if (campaignError) throw campaignError;

      const recipients = Array.from(selectedCompanies).map(companyId => {
        const company = companies.find(c => c.id === companyId);
        return {
          company_id: companyId,
          phone: company?.phone,
          email: company?.email
        };
      });

      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/send-platform-campaign`;

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          campaign_id: campaign.id,
          campaign_type: campaignType,
          recipients: recipients
        })
      });

      const result = await response.json();

      if (result.status === 'success') {
        let message = `Campagne "${campaignName}" envoyée avec succès !\n\n` +
              `Total: ${result.data.total}\n` +
              `Envoyés: ${result.data.success}\n` +
              `Échecs: ${result.data.failed}`;

        if (result.data.failed > 0 && result.data.results) {
          const errors = result.data.results
            .filter((r: any) => r.status === 'error')
            .map((r: any) => `- ${r.phone || r.email || 'N/A'}: ${r.message}`)
            .join('\n');

          if (errors) {
            message += '\n\nDétails des échecs:\n' + errors;
          }
        }

        alert(message);
      } else {
        throw new Error(result.message || 'Erreur lors de l\'envoi');
      }

      setCampaignName('');
      setSubject('');
      setMessage('');
      setSelectedCompanies(new Set());
      setFilters({
        companySize: [],
        regionGuinea: [],
        country: [],
        businessType: [],
        specificCompanies: []
      });

      setActiveTab('history');
      loadCampaigns();
    } catch (error: any) {
      alert(`Erreur lors de l'envoi de la campagne:\n${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const sendQuickSMS = async () => {
    if (!quickSmsPhone || !quickSmsMessage) {
      alert('Veuillez remplir tous les champs');
      return;
    }

    if (!quickSmsPhone.match(/^\d{8,15}$/)) {
      alert('Veuillez entrer un numéro de téléphone valide');
      return;
    }

    const fullPhone = selectedCountryCode + quickSmsPhone;

    if (!confirm(`Envoyer ce SMS au numéro ${fullPhone} ?`)) {
      return;
    }

    setSendingQuickSms(true);
    try {
      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/send-platform-quick-sms`;

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
        },
        body: JSON.stringify({
          phone: fullPhone,
          message: quickSmsMessage
        })
      });

      const result = await response.json();
      
      const adminData = sessionStorage.getItem('portal_admin');
      const admin = adminData ? JSON.parse(adminData) : null;

      const smsCount = Math.ceil(quickSmsMessage.length / 160);

      if (result.status === 'success') {
        await supabase
          .from('platform_quick_sms_history')
          .insert({
            admin_id: admin?.user_id,
            recipient_phone: fullPhone,
            message: quickSmsMessage,
            character_count: quickSmsMessage.length,
            sms_count: smsCount,
            status: 'success',
            sent_at: new Date().toISOString()
          });

        await loadQuickSmsHistory();
        alert('SMS envoyé avec succès !');
        setQuickSmsPhone('');
        setQuickSmsMessage('');
      } else {
        const errorMessage = result.error || result.message || 'Erreur inconnue';
        const errorDetails = result.details ? `\n\nDétails API:\n${JSON.stringify(result.details, null, 2)}` : '';

        await supabase
          .from('platform_quick_sms_history')
          .insert({
            admin_id: admin?.user_id,
            recipient_phone: fullPhone,
            message: quickSmsMessage,
            character_count: quickSmsMessage.length,
            sms_count: smsCount,
            status: 'failed',
            error_message: errorMessage + (result.details ? `\n${JSON.stringify(result.details)}` : ''),
            sent_at: new Date().toISOString()
          });

        alert(`Erreur lors de l'envoi du SMS:\n${errorMessage}${errorDetails}`);
      }
    } catch (error: any) {
            alert(`Erreur lors de l'envoi du SMS:\n${error.message}`);
    } finally {
      setSendingQuickSms(false);
    }
  };

  if (loading && campaigns.length === 0) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {viewCampaign && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-auto">
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <div>
                <h3 className="text-xl font-bold text-gray-900">{viewCampaign.campaign_name}</h3>
                <div className="flex items-center gap-2 mt-2">
                  {viewCampaign.campaign_type === 'email' ? (
                    <>
                      <Mail size={16} className="text-blue-600" />
                      <span className="text-sm text-gray-600">Email</span>
                    </>
                  ) : (
                    <>
                      <MessageSquare size={16} className="text-green-600" />
                      <span className="text-sm text-gray-600">SMS</span>
                    </>
                  )}
                </div>
              </div>
              <button
                onClick={() => setViewCampaign(null)}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <X size={20} />
              </button>
            </div>
            <div className="p-6 space-y-4">
              {viewCampaign.subject && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Sujet</label>
                  <p className="text-gray-900">{viewCampaign.subject}</p>
                </div>
              )}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Message</label>
                <div className="bg-gray-50 p-4 rounded-lg whitespace-pre-wrap text-gray-900">
                  {viewCampaign.message}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4 pt-4 border-t border-gray-200">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Destinataires</label>
                  <p className="text-gray-900">{viewCampaign.recipient_count}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Envoyés</label>
                  <p className="text-green-600 font-medium">{viewCampaign.sent_count}</p>
                </div>
                {viewCampaign.failed_count > 0 && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Échecs</label>
                    <p className="text-red-600 font-medium">{viewCampaign.failed_count}</p>
                  </div>
                )}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Date d'envoi</label>
                  <p className="text-gray-900">
                    {viewCampaign.sent_at
                      ? new Date(viewCampaign.sent_at).toLocaleDateString('fr-FR', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })
                      : '-'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {viewSms && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-lg w-full">
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <div>
                <h3 className="text-xl font-bold text-gray-900">Détails du SMS</h3>
                <div className="flex items-center gap-2 mt-2">
                  <MessageSquare size={16} className="text-green-600" />
                  <span className="text-sm text-gray-600">{viewSms.recipient_phone}</span>
                </div>
              </div>
              <button
                onClick={() => setViewSms(null)}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <X size={20} />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Message</label>
                <div className="bg-gray-50 p-4 rounded-lg whitespace-pre-wrap text-gray-900">
                  {viewSms.message}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4 pt-4 border-t border-gray-200">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Caractères</label>
                  <p className="text-gray-900">{viewSms.character_count}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Nombre de SMS</label>
                  <p className="text-gray-900">{viewSms.sms_count}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Statut</label>
                  <span
                    className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${
                      viewSms.status === 'success'
                        ? 'bg-green-100 text-green-800'
                        : 'bg-red-100 text-red-800'
                    }`}
                  >
                    {viewSms.status === 'success' ? 'Envoyé' : 'Échoué'}
                  </span>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Date d'envoi</label>
                  <p className="text-gray-900">
                    {new Date(viewSms.sent_at).toLocaleDateString('fr-FR', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </p>
                </div>
              </div>
              {viewSms.error_message && (
                <div className="pt-4 border-t border-gray-200">
                  <label className="block text-sm font-medium text-red-700 mb-1">Message d'erreur</label>
                  <p className="text-sm text-red-600 bg-red-50 p-3 rounded-lg">{viewSms.error_message}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Communication</h2>
          <p className="text-gray-600 mt-1">Gérez vos campagnes SMS et Email</p>
        </div>
        <div className="flex items-center gap-3">
          {selectedCompanies.size > 0 && (
            <button
              onClick={deleteSelectedCampaigns}
              className="flex items-center gap-2 bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition-colors"
            >
              <Trash2 size={20} />
              Supprimer ({selectedCompanies.size})
            </button>
          )}
          <button
            onClick={() => setActiveTab('new-campaign')}
            className="flex items-center gap-2 bg-primary text-white px-4 py-2 rounded-lg hover:bg-primary/90 transition-colors"
          >
            <Plus size={20} />
            Nouvelle campagne
          </button>
        </div>
      </div>

      <div className="border-b border-gray-200">
        <nav className="flex gap-6">
          <button
            onClick={() => setActiveTab('new-campaign')}
            className={`pb-3 px-1 border-b-2 transition-colors ${
              activeTab === 'new-campaign'
                ? 'border-primary text-primary font-medium'
                : 'border-transparent text-gray-600 hover:text-gray-900'
            }`}
          >
            <div className="flex items-center gap-2">
              <Plus size={18} />
              Nouvelle campagne
            </div>
          </button>
          <button
            onClick={() => setActiveTab('segmentation')}
            className={`pb-3 px-1 border-b-2 transition-colors ${
              activeTab === 'segmentation'
                ? 'border-primary text-primary font-medium'
                : 'border-transparent text-gray-600 hover:text-gray-900'
            }`}
          >
            <div className="flex items-center gap-2">
              <Target size={18} />
              Segmentation
            </div>
          </button>
          <button
            onClick={() => setActiveTab('quick-sms')}
            className={`pb-3 px-1 border-b-2 transition-colors ${
              activeTab === 'quick-sms'
                ? 'border-primary text-primary font-medium'
                : 'border-transparent text-gray-600 hover:text-gray-900'
            }`}
          >
            <div className="flex items-center gap-2">
              <MessageSquare size={18} />
              SMS Rapide
            </div>
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`pb-3 px-1 border-b-2 transition-colors ${
              activeTab === 'history'
                ? 'border-primary text-primary font-medium'
                : 'border-transparent text-gray-600 hover:text-gray-900'
            }`}
          >
            <div className="flex items-center gap-2">
              <History size={18} />
              Historique
            </div>
          </button>
          <button
            onClick={() => setActiveTab('flash-info')}
            className={`pb-3 px-1 border-b-2 transition-colors ${
              activeTab === 'flash-info'
                ? 'border-primary text-primary font-medium'
                : 'border-transparent text-gray-600 hover:text-gray-900'
            }`}
          >
            <div className="flex items-center gap-2">
              <Info size={18} />
              Flash Info
            </div>
          </button>
        </nav>
      </div>

      {activeTab === 'new-campaign' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-bold text-gray-900 mb-4">Détails de la campagne</h3>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Nom de la campagne *
                  </label>
                  <input
                    type="text"
                    value={campaignName}
                    onChange={(e) => setCampaignName(e.target.value)}
                    placeholder="Ex: Promotion fin d'année"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Type de campagne *
                  </label>
                  <div className="flex gap-4">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="radio"
                        value="email"
                        checked={campaignType === 'email'}
                        onChange={(e) => setCampaignType(e.target.value as 'email')}
                        className="text-primary focus:ring-primary"
                      />
                      <Mail size={20} className="text-blue-600" />
                      <span className="text-sm font-medium">Email</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="radio"
                        value="sms"
                        checked={campaignType === 'sms'}
                        onChange={(e) => setCampaignType(e.target.value as 'sms')}
                        className="text-primary focus:ring-primary"
                      />
                      <MessageSquare size={20} className="text-green-600" />
                      <span className="text-sm font-medium">SMS</span>
                    </label>
                  </div>
                </div>

                {campaignType === 'email' && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Objet de l'email *
                    </label>
                    <input
                      type="text"
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      placeholder="Ex: Découvrez nos nouvelles offres"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Message *
                  </label>
                  <textarea
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder={campaignType === 'email' ? 'Rédigez votre email...' : 'Rédigez votre SMS (160 caractères max recommandé)'}
                    rows={campaignType === 'email' ? 10 : 5}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent resize-none"
                  />
                  {campaignType === 'sms' && (
                    <p className="text-sm text-gray-500 mt-1">
                      {message.length} caractère(s)
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-gray-900">Destinataires</h3>
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Users size={16} />
                  {selectedCompanies.size} / {filteredCompanies.length}
                </div>
              </div>

              <div className="space-y-3 mb-4">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Rechercher..."
                    className="w-full pl-9 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent text-sm"
                  />
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={selectAllFiltered}
                    className="flex-1 px-3 py-2 text-sm bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
                  >
                    Tout sélectionner
                  </button>
                  <button
                    onClick={deselectAll}
                    className="flex-1 px-3 py-2 text-sm bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
                  >
                    Tout désélectionner
                  </button>
                </div>
              </div>

              <div className="max-h-96 overflow-y-auto space-y-2">
                {filteredCompanies.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    <Users size={48} className="mx-auto mb-2 text-gray-300" />
                    <p>Aucune entreprise trouvée</p>
                  </div>
                ) : (
                  filteredCompanies.map((company) => (
                    <label
                      key={company.id}
                      className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg cursor-pointer hover:bg-gray-100 transition-colors"
                    >
                      <input
                        type="checkbox"
                        checked={selectedCompanies.has(company.id)}
                        onChange={() => toggleCompanySelection(company.id)}
                        className="rounded text-primary focus:ring-primary"
                      />
                      <Building2 size={16} className="text-gray-400 flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium text-gray-900 truncate">
                          {company.name}
                        </div>
                        <div className="text-xs text-gray-500 truncate">
                          {company.business_sector || 'Secteur non défini'}
                        </div>
                      </div>
                    </label>
                  ))
                )}
              </div>
            </div>

            <button
              onClick={sendCampaign}
              disabled={loading || selectedCompanies.size === 0}
              className="w-full flex items-center justify-center gap-2 bg-primary text-white px-4 py-3 rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <Clock size={20} className="animate-spin" />
                  Envoi en cours...
                </>
              ) : (
                <>
                  <Send size={20} />
                  Envoyer la campagne ({selectedCompanies.size})
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {activeTab === 'segmentation' && (
        <div className="space-y-6">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-lg font-bold text-gray-900">Cartographie de la segmentation</h3>
                <p className="text-gray-600 mt-1">
                  Visualisez et analysez la répartition des entreprises par critères de segmentation
                </p>
              </div>
              <div className="relative export-menu-container">
                <button
                  onClick={() => setShowExportMenu(!showExportMenu)}
                  className="flex items-center gap-2 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  disabled={filteredCompanies.length === 0}
                >
                  <Download size={20} />
                  Exporter ({filteredCompanies.length})
                </button>
                {showExportMenu && (
                  <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 z-10">
                    <button
                      onClick={() => {
                        exportToCSV();
                        setShowExportMenu(false);
                      }}
                      className="w-full text-left px-4 py-3 hover:bg-gray-50 transition-colors flex items-center gap-2"
                    >
                      <Download size={16} />
                      Exporter en CSV
                    </button>
                    <button
                      onClick={() => {
                        exportToExcel();
                        setShowExportMenu(false);
                      }}
                      className="w-full text-left px-4 py-3 hover:bg-gray-50 transition-colors flex items-center gap-2 border-t border-gray-100"
                    >
                      <Download size={16} />
                      Exporter en Excel
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 mb-6">
              <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl p-6 text-white">
                <div className="flex items-center justify-between mb-4">
                  <Building2 size={32} className="opacity-80" />
                  <span className="text-3xl font-bold">{companies.length}</span>
                </div>
                <p className="text-blue-100 text-sm">Total Entreprises</p>
              </div>

              <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-xl p-6 text-white">
                <div className="flex items-center justify-between mb-4">
                  <Target size={32} className="opacity-80" />
                  <span className="text-3xl font-bold">{filteredCompanies.length}</span>
                </div>
                <p className="text-green-100 text-sm">Filtre Actuel</p>
              </div>

              <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl p-6 text-white">
                <div className="flex items-center justify-between mb-4">
                  <Users size={32} className="opacity-80" />
                  <span className="text-3xl font-bold">
                    {Array.from(new Set(companies.map(c => c.segmentation?.country || 'N/A'))).length}
                  </span>
                </div>
                <p className="text-purple-100 text-sm">Pays Actifs</p>
              </div>

              <div className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl p-6 text-white">
                <div className="flex items-center justify-between mb-4">
                  <Filter size={32} className="opacity-80" />
                  <span className="text-3xl font-bold">
                    {Array.from(new Set(companies.map(c => c.business_sector).filter(Boolean))).length}
                  </span>
                </div>
                <p className="text-orange-100 text-sm">Secteurs Actifs</p>
              </div>
            </div>

            <div className="mb-6">
              <h4 className="text-md font-bold text-gray-900 mb-4 flex items-center gap-2">
                <Filter size={20} className="text-primary" />
                Filtres de segmentation
              </h4>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Pays
                  </label>
                  <select
                    value={filters.country[0] || ''}
                    onChange={(e) => setFilters(prev => ({
                      ...prev,
                      country: e.target.value ? [e.target.value] : [],
                      regionGuinea: e.target.value === 'Guinée' ? prev.regionGuinea : []
                    }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
                  >
                    <option value="">Tous les pays</option>
                    {countries.map((country) => (
                      <option key={country} value={country}>{country}</option>
                    ))}
                  </select>
                </div>

                {filters.country[0] === 'Guinée' && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Région (Guinée)
                    </label>
                    <select
                      value={filters.regionGuinea[0] || ''}
                      onChange={(e) => setFilters(prev => ({
                        ...prev,
                        regionGuinea: e.target.value ? [e.target.value] : []
                      }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
                    >
                      <option value="">Toutes les régions</option>
                      {guineaRegions.map((region) => (
                        <option key={region} value={region}>{region}</option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Secteur d'activité
                  </label>
                  <select
                    value={filters.businessSector[0] || ''}
                    onChange={(e) => setFilters(prev => ({
                      ...prev,
                      businessSector: e.target.value ? [e.target.value] : []
                    }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
                  >
                    <option value="">Tous les secteurs</option>
                    {businessSectors.map((sector) => (
                      <option key={sector} value={sector}>{sector}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Taille d'entreprise
                  </label>
                  <select
                    value={filters.companySize[0] || ''}
                    onChange={(e) => setFilters(prev => ({
                      ...prev,
                      companySize: e.target.value ? [e.target.value] : []
                    }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
                  >
                    <option value="">Toutes les tailles</option>
                    <option value="micro">Micro</option>
                    <option value="small">Petite</option>
                    <option value="medium">Moyenne</option>
                    <option value="large">Grande</option>
                    <option value="enterprise">Entreprise</option>
                  </select>
                </div>
              </div>

              <button
                onClick={() => setFilters({
                  companySize: [],
                  regionGuinea: [],
                  country: [],
                  businessType: [],
                  businessSector: [],
                  civilite: [],
                  specificCompanies: []
                })}
                className="mt-4 px-4 py-2 bg-gray-100 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-200 transition text-sm font-medium"
              >
                Réinitialiser les filtres
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-lg shadow p-6">
              <h4 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                <Building2 size={20} className="text-blue-600" />
                Répartition par pays
              </h4>
              <div className="space-y-3">
                {(() => {
                  const countryStats = companies.reduce((acc, company) => {
                    const country = company.segmentation?.country || 'Non défini';
                    acc[country] = (acc[country] || 0) + 1;
                    return acc;
                  }, {} as Record<string, number>);

                  const total = companies.length;
                  const sortedCountries = Object.entries(countryStats).sort((a, b) => b[1] - a[1]);

                  return sortedCountries.map(([country, count], index) => {
                    const percentage = ((count / total) * 100).toFixed(1);
                    const colors = ['bg-blue-500', 'bg-green-500', 'bg-purple-500', 'bg-orange-500', 'bg-red-500', 'bg-teal-500', 'bg-pink-500', 'bg-indigo-500', 'bg-yellow-500', 'bg-cyan-500'];
                    const barColor = colors[index % colors.length];

                    return (
                      <div key={country}>
                        <div className="flex items-center justify-between text-sm mb-1">
                          <span className="font-medium text-gray-700">{country}</span>
                          <span className="text-gray-600">{count} ({percentage}%)</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-3">
                          <div
                            className={`${barColor} h-3 rounded-full transition-all duration-500`}
                            style={{ width: `${percentage}%` }}
                          ></div>
                        </div>
                      </div>
                    );
                  });
                })()}
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-6">
              <h4 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                <Target size={20} className="text-purple-600" />
                Répartition par secteur d'activité
              </h4>
              <div className="space-y-3 max-h-96 overflow-y-auto">
                {(() => {
                  const sectorStats = companies.reduce((acc, company) => {
                    const sector = company.business_sector || 'Non défini';
                    acc[sector] = (acc[sector] || 0) + 1;
                    return acc;
                  }, {} as Record<string, number>);

                  const total = companies.length;
                  const sortedSectors = Object.entries(sectorStats).sort((a, b) => b[1] - a[1]);

                  return sortedSectors.map(([sector, count], index) => {
                    const percentage = ((count / total) * 100).toFixed(1);
                    const colors = ['bg-purple-500', 'bg-pink-500', 'bg-indigo-500', 'bg-blue-500', 'bg-cyan-500', 'bg-teal-500', 'bg-green-500', 'bg-lime-500', 'bg-yellow-500', 'bg-orange-500'];
                    const barColor = colors[index % colors.length];

                    return (
                      <div key={sector}>
                        <div className="flex items-center justify-between text-sm mb-1">
                          <span className="font-medium text-gray-700 truncate flex-1">{sector}</span>
                          <span className="text-gray-600 ml-2">{count} ({percentage}%)</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-3">
                          <div
                            className={`${barColor} h-3 rounded-full transition-all duration-500`}
                            style={{ width: `${percentage}%` }}
                          ></div>
                        </div>
                      </div>
                    );
                  });
                })()}
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-6">
              <h4 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                <Users size={20} className="text-green-600" />
                Répartition par taille d'entreprise
              </h4>
              <div className="space-y-3">
                {(() => {
                  const sizeStats = companies.reduce((acc, company) => {
                    const size = company.segmentation?.company_size || 'Non défini';
                    acc[size] = (acc[size] || 0) + 1;
                    return acc;
                  }, {} as Record<string, number>);

                  const sizeLabels: Record<string, string> = {
                    'micro': 'Micro entreprise',
                    'small': 'Petite entreprise',
                    'medium': 'Moyenne entreprise',
                    'large': 'Grande entreprise',
                    'enterprise': 'Entreprise',
                    'Non défini': 'Non défini'
                  };

                  const total = companies.length;
                  const sizeOrder = ['micro', 'small', 'medium', 'large', 'enterprise', 'Non défini'];
                  const sortedSizes = sizeOrder
                    .filter(size => sizeStats[size])
                    .map(size => [size, sizeStats[size]] as [string, number]);

                  const colors = ['bg-green-400', 'bg-green-500', 'bg-green-600', 'bg-green-700', 'bg-green-800', 'bg-gray-400'];

                  return sortedSizes.map(([size, count], index) => {
                    const percentage = ((count / total) * 100).toFixed(1);
                    const barColor = colors[index];

                    return (
                      <div key={size}>
                        <div className="flex items-center justify-between text-sm mb-1">
                          <span className="font-medium text-gray-700">{sizeLabels[size]}</span>
                          <span className="text-gray-600">{count} ({percentage}%)</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-3">
                          <div
                            className={`${barColor} h-3 rounded-full transition-all duration-500`}
                            style={{ width: `${percentage}%` }}
                          ></div>
                        </div>
                      </div>
                    );
                  });
                })()}
              </div>
            </div>

            {filters.country[0] === 'Guinée' && (
              <div className="bg-white rounded-lg shadow p-6">
                <h4 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                  <Target size={20} className="text-orange-600" />
                  Répartition par région (Guinée)
                </h4>
                <div className="space-y-3">
                  {(() => {
                    const regionStats = companies
                      .filter(c => c.segmentation?.country === 'Guinée')
                      .reduce((acc, company) => {
                        const region = company.segmentation?.region || 'Non défini';
                        acc[region] = (acc[region] || 0) + 1;
                        return acc;
                      }, {} as Record<string, number>);

                    const total = Object.values(regionStats).reduce((sum, count) => sum + count, 0);
                    const sortedRegions = Object.entries(regionStats).sort((a, b) => b[1] - a[1]);

                    return sortedRegions.map(([region, count], index) => {
                      const percentage = total > 0 ? ((count / total) * 100).toFixed(1) : '0';
                      const colors = ['bg-orange-400', 'bg-orange-500', 'bg-orange-600', 'bg-red-500', 'bg-red-600', 'bg-pink-500', 'bg-pink-600', 'bg-purple-500'];
                      const barColor = colors[index % colors.length];

                      return (
                        <div key={region}>
                          <div className="flex items-center justify-between text-sm mb-1">
                            <span className="font-medium text-gray-700">{region}</span>
                            <span className="text-gray-600">{count} ({percentage}%)</span>
                          </div>
                          <div className="w-full bg-gray-200 rounded-full h-3">
                            <div
                              className={`${barColor} h-3 rounded-full transition-all duration-500`}
                              style={{ width: `${percentage}%` }}
                            ></div>
                          </div>
                        </div>
                      );
                    });
                  })()}
                </div>
              </div>
            )}
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <h4 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
              <Building2 size={20} className="text-primary" />
              Liste des entreprises ({filteredCompanies.length})
            </h4>

            {filteredCompanies.length === 0 ? (
              <div className="text-center py-12">
                <Building2 className="mx-auto text-gray-400 mb-4" size={48} />
                <h3 className="text-lg font-medium text-gray-900 mb-2">Aucune entreprise trouvée</h3>
                <p className="text-gray-600 text-sm">Ajustez les filtres pour voir les résultats</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Entreprise
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Secteur
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Pays
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Région
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Taille
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Contact
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {filteredCompanies.slice(0, 50).map((company) => (
                      <tr key={company.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4">
                          <div className="flex items-center">
                            <Building2 size={16} className="text-gray-400 mr-2" />
                            <div>
                              <div className="text-sm font-medium text-gray-900">{company.name}</div>
                              {company.manager_name && (
                                <div className="text-xs text-gray-500">{company.manager_name}</div>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-sm text-gray-900">{company.business_sector || '-'}</span>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-sm text-gray-900">{company.segmentation?.country || '-'}</span>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-sm text-gray-900">{company.segmentation?.region || '-'}</span>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-sm text-gray-900 capitalize">{company.segmentation?.company_size || '-'}</span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="text-sm text-gray-900">
                            <div>{company.email || '-'}</div>
                            <div className="text-xs text-gray-500">{company.phone || '-'}</div>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {filteredCompanies.length > 50 && (
                  <div className="bg-gray-50 px-6 py-3 border-t border-gray-200">
                    <p className="text-sm text-gray-600">
                      Affichage de 50 sur {filteredCompanies.length} entreprises. Utilisez les filtres pour affiner la recherche.
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'quick-sms' && (
        <div className="max-w-2xl mx-auto">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-green-600 rounded-lg flex items-center justify-center">
                <MessageSquare className="text-white" size={24} />
              </div>
              <div>
                <h3 className="text-xl font-bold text-gray-900">SMS Rapide</h3>
                <p className="text-gray-600 text-sm">Envoyez un SMS instantané à un destinataire</p>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Numéro de téléphone *
                </label>
                <div className="flex gap-2 items-center">
                  <div className="relative flex items-center gap-2 bg-gray-100 border border-gray-300 rounded-lg px-3 py-2 w-32 cursor-pointer">
                    <span className="text-xl">
                      {activeCountries.find(c => c.phone_prefix === selectedCountryCode)?.code
                        ? getCountryFlag(activeCountries.find(c => c.phone_prefix === selectedCountryCode)!.code)
                        : '🇬🇳'}
                    </span>
                    <span className="text-sm font-semibold text-gray-800">
                      {selectedCountryCode}
                    </span>
                    <select
                      value={selectedCountryCode}
                      onChange={(e) => setSelectedCountryCode(e.target.value)}
                      className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                    >
                      {activeCountries.map((country) => (
                        <option key={country.id} value={country.phone_prefix}>
                          {country.phone_prefix} ({country.name})
                        </option>
                      ))}
                    </select>
                  </div>
                  <input
                    type="tel"
                    value={quickSmsPhone}
                    onChange={(e) => setQuickSmsPhone(e.target.value.replace(/\D/g, ''))}
                    placeholder="628 00 00 00"
                    className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  />
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  Sélectionnez l'indicatif du pays et entrez le numéro sans l'indicatif
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Message *
                </label>
                <textarea
                  value={quickSmsMessage}
                  onChange={(e) => setQuickSmsMessage(e.target.value)}
                  placeholder="Rédigez votre message SMS..."
                  rows={6}
                  maxLength={320}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent resize-none"
                />
                <div className="flex items-center justify-between mt-1">
                  <p className="text-xs text-gray-500">
                    {quickSmsMessage.length} / 320 caractères
                  </p>
                  {quickSmsMessage.length > 160 && (
                    <p className="text-xs text-orange-600">
                      {Math.ceil(quickSmsMessage.length / 160)} SMS seront envoyés
                    </p>
                  )}
                </div>
              </div>

              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <h4 className="font-medium text-blue-900 mb-2 flex items-center gap-2">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  Conseils pour vos SMS
                </h4>
                <ul className="text-sm text-blue-700 space-y-1">
                  <li>• Soyez concis et clair dans votre message</li>
                  <li>• Un SMS standard contient 160 caractères</li>
                  <li>• Identifiez-vous dans le message si nécessaire</li>
                  <li>• Évitez les caractères spéciaux qui peuvent mal s'afficher</li>
                </ul>
              </div>

              <button
                onClick={sendQuickSMS}
                disabled={sendingQuickSms || !quickSmsPhone || !quickSmsMessage}
                className="w-full flex items-center justify-center gap-2 bg-green-600 text-white px-6 py-3 rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium"
              >
                {sendingQuickSms ? (
                  <>
                    <Clock size={20} className="animate-spin" />
                    Envoi en cours...
                  </>
                ) : (
                  <>
                    <Send size={20} />
                    Envoyer le SMS
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 mt-6">
            <h4 className="font-medium text-gray-900 mb-2">Historique des SMS rapides</h4>
            <p className="text-sm text-gray-600">
              Pour consulter l'historique complet de vos envois SMS, rendez-vous dans l'onglet "Historique".
            </p>
          </div>
        </div>
      )}

      {activeTab === 'history' && (
        <div className="space-y-6">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-lg font-bold text-gray-900">Historique complet</h3>
                <p className="text-gray-600 text-sm">Toutes les communications envoyées</p>
              </div>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                <input
                  type="text"
                  value={historySearchTerm}
                  onChange={(e) => setHistorySearchTerm(e.target.value)}
                  placeholder="Rechercher..."
                  className="pl-9 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <div className="flex items-center gap-2 mb-1">
                  <Send size={20} className="text-blue-600" />
                  <span className="text-sm font-medium text-blue-900">Total envoyé</span>
                </div>
                <p className="text-2xl font-bold text-blue-900">
                  {campaigns.reduce((acc, c) => acc + c.sent_count, 0) + quickSmsHistory.filter(h => h.status === 'success').length}
                </p>
              </div>
              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <div className="flex items-center gap-2 mb-1">
                  <MessageSquare size={20} className="text-green-600" />
                  <span className="text-sm font-medium text-green-900">SMS Rapides</span>
                </div>
                <p className="text-2xl font-bold text-green-900">{quickSmsHistory.length}</p>
              </div>
              <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
                <div className="flex items-center gap-2 mb-1">
                  <Mail size={20} className="text-purple-600" />
                  <span className="text-sm font-medium text-purple-900">Campagnes</span>
                </div>
                <p className="text-2xl font-bold text-purple-900">{campaigns.length}</p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-6">
            <div className="bg-white rounded-lg shadow">
              <div className="p-4 border-b border-gray-200">
                <div className="flex items-center gap-2">
                  <MessageSquare size={20} className="text-green-600" />
                  <h3 className="text-lg font-bold text-gray-900">SMS Rapides</h3>
                  <span className="ml-2 px-2 py-1 bg-green-100 text-green-800 text-xs font-semibold rounded-full">
                    {quickSmsHistory.filter(h => !historySearchTerm || h.recipient_phone.includes(historySearchTerm) || h.message.toLowerCase().includes(historySearchTerm.toLowerCase())).length}
                  </span>
                </div>
              </div>
              {quickSmsHistory.filter(h => !historySearchTerm || h.recipient_phone.includes(historySearchTerm) || h.message.toLowerCase().includes(historySearchTerm.toLowerCase())).length === 0 ? (
                <div className="text-center py-12">
                  <MessageSquare className="mx-auto text-gray-400 mb-4" size={48} />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">Aucun SMS rapide</h3>
                  <p className="text-gray-600 text-sm">Les SMS rapides envoyés apparaîtront ici</p>
                </div>
              ) : (
                <>
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Destinataire
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Message
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Statut
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Date
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Actions
                          </th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {quickSmsHistory
                          .filter(h => !historySearchTerm || h.recipient_phone.includes(historySearchTerm) || h.message.toLowerCase().includes(historySearchTerm.toLowerCase()))
                          .slice((smsPage - 1) * itemsPerPage, smsPage * itemsPerPage)
                          .map((sms) => (
                            <tr key={sms.id} className="hover:bg-gray-50">
                              <td className="px-6 py-4 whitespace-nowrap">
                                <div className="text-sm font-medium text-gray-900">{sms.recipient_phone}</div>
                                <div className="text-xs text-gray-500">{sms.sms_count} SMS ({sms.character_count} car.)</div>
                              </td>
                              <td className="px-6 py-4">
                                <div className="text-sm text-gray-900 line-clamp-2 max-w-md">{sms.message}</div>
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap">
                                <span
                                  className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${
                                    sms.status === 'success'
                                      ? 'bg-green-100 text-green-800'
                                      : 'bg-red-100 text-red-800'
                                  }`}
                                >
                                  {sms.status === 'success' ? 'Envoyé' : 'Échoué'}
                                </span>
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                {new Date(sms.sent_at).toLocaleDateString('fr-FR', {
                                  day: '2-digit',
                                  month: '2-digit',
                                  year: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit'
                                })}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm">
                                <div className="flex items-center gap-2">
                                  <button
                                    onClick={() => setViewSms(sms)}
                                    className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                                    title="Voir le SMS"
                                  >
                                    <Eye size={18} />
                                  </button>
                                  <button
                                    onClick={() => deleteSms(sms.id)}
                                    className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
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
                  {(() => {
                    const filteredSms = quickSmsHistory.filter(h => !historySearchTerm || h.recipient_phone.includes(historySearchTerm) || h.message.toLowerCase().includes(historySearchTerm.toLowerCase()));
                    const totalPages = Math.ceil(filteredSms.length / itemsPerPage);
                    return filteredSms.length > itemsPerPage && (
                      <div className="p-4 border-t border-gray-200 flex items-center justify-between">
                        <p className="text-sm text-gray-600">
                          Affichage de {((smsPage - 1) * itemsPerPage) + 1} à {Math.min(smsPage * itemsPerPage, filteredSms.length)} sur {filteredSms.length}
                        </p>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => setSmsPage(p => Math.max(1, p - 1))}
                            disabled={smsPage === 1}
                            className="p-2 rounded-lg border border-gray-300 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                          >
                            <ChevronLeft size={16} />
                          </button>
                          <span className="text-sm text-gray-600">
                            Page {smsPage} sur {totalPages}
                          </span>
                          <button
                            onClick={() => setSmsPage(p => Math.min(totalPages, p + 1))}
                            disabled={smsPage === totalPages}
                            className="p-2 rounded-lg border border-gray-300 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                          >
                            <ChevronRight size={16} />
                          </button>
                        </div>
                      </div>
                    );
                  })()}
                </>
              )}
            </div>

            <div className="bg-white rounded-lg shadow">
              <div className="p-4 border-b border-gray-200">
                <div className="flex items-center gap-2">
                  <Send size={20} className="text-purple-600" />
                  <h3 className="text-lg font-bold text-gray-900">Campagnes</h3>
                  <span className="ml-2 px-2 py-1 bg-purple-100 text-purple-800 text-xs font-semibold rounded-full">
                    {campaigns.filter(c => !historySearchTerm || c.campaign_name.toLowerCase().includes(historySearchTerm.toLowerCase())).length}
                  </span>
                </div>
              </div>
              {campaigns.filter(c => !historySearchTerm || c.campaign_name.toLowerCase().includes(historySearchTerm.toLowerCase())).length === 0 ? (
                <div className="text-center py-12">
                  <Send className="mx-auto text-gray-400 mb-4" size={48} />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">Aucune campagne</h3>
                  <p className="text-gray-600 text-sm">Les campagnes envoyées apparaîtront ici</p>
                </div>
              ) : (
                <>
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Campagne
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Type
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Destinataires
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Statut
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Date
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Actions
                          </th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {campaigns
                          .filter(c => !historySearchTerm || c.campaign_name.toLowerCase().includes(historySearchTerm.toLowerCase()))
                          .slice((campaignsHistoryPage - 1) * itemsPerPage, campaignsHistoryPage * itemsPerPage)
                          .map((campaign) => (
                            <tr key={campaign.id} className="hover:bg-gray-50">
                              <td className="px-6 py-4">
                                <div className="text-sm font-medium text-gray-900">{campaign.campaign_name}</div>
                                {campaign.subject && (
                                  <div className="text-xs text-gray-500 line-clamp-1">{campaign.subject}</div>
                                )}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap">
                                <div className="flex items-center gap-2">
                                  {campaign.campaign_type === 'email' ? (
                                    <>
                                      <Mail size={16} className="text-blue-600" />
                                      <span className="text-sm text-gray-900">Email</span>
                                    </>
                                  ) : (
                                    <>
                                      <MessageSquare size={16} className="text-green-600" />
                                      <span className="text-sm text-gray-900">SMS</span>
                                    </>
                                  )}
                                </div>
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap">
                                <div className="text-sm text-gray-900">
                                  <div className="flex items-center gap-2">
                                    <CheckCircle size={14} className="text-green-600" />
                                    {campaign.sent_count} / {campaign.recipient_count}
                                  </div>
                                  {campaign.failed_count > 0 && (
                                    <div className="flex items-center gap-2 text-red-600">
                                      <XCircle size={14} />
                                      {campaign.failed_count} échoué(s)
                                    </div>
                                  )}
                                </div>
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap">
                                <span
                                  className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${
                                    campaign.status === 'completed'
                                      ? 'bg-green-100 text-green-800'
                                      : campaign.status === 'failed'
                                      ? 'bg-red-100 text-red-800'
                                      : campaign.status === 'sending'
                                      ? 'bg-blue-100 text-blue-800'
                                      : 'bg-gray-100 text-gray-800'
                                  }`}
                                >
                                  {campaign.status === 'completed' ? 'Envoyée' :
                                   campaign.status === 'failed' ? 'Échouée' :
                                   campaign.status === 'sending' ? 'En cours' : campaign.status}
                                </span>
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                {campaign.sent_at
                                  ? new Date(campaign.sent_at).toLocaleDateString('fr-FR', {
                                      day: '2-digit',
                                      month: '2-digit',
                                      year: 'numeric',
                                      hour: '2-digit',
                                      minute: '2-digit'
                                    })
                                  : new Date(campaign.created_at).toLocaleDateString('fr-FR', {
                                      day: '2-digit',
                                      month: '2-digit',
                                      year: 'numeric'
                                    })}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm">
                                <div className="flex items-center gap-2">
                                  <button
                                    onClick={() => setViewCampaign(campaign)}
                                    className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                                    title="Voir la campagne"
                                  >
                                    <Eye size={18} />
                                  </button>
                                  <button
                                    onClick={() => deleteCampaign(campaign.id)}
                                    className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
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
                  {(() => {
                    const filteredCampaigns = campaigns.filter(c => !historySearchTerm || c.campaign_name.toLowerCase().includes(historySearchTerm.toLowerCase()));
                    const totalPages = Math.ceil(filteredCampaigns.length / itemsPerPage);
                    return filteredCampaigns.length > itemsPerPage && (
                      <div className="p-4 border-t border-gray-200 flex items-center justify-between">
                        <p className="text-sm text-gray-600">
                          Affichage de {((campaignsHistoryPage - 1) * itemsPerPage) + 1} à {Math.min(campaignsHistoryPage * itemsPerPage, filteredCampaigns.length)} sur {filteredCampaigns.length}
                        </p>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => setCampaignsHistoryPage(p => Math.max(1, p - 1))}
                            disabled={campaignsHistoryPage === 1}
                            className="p-2 rounded-lg border border-gray-300 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                          >
                            <ChevronLeft size={16} />
                          </button>
                          <span className="text-sm text-gray-600">
                            Page {campaignsHistoryPage} sur {totalPages}
                          </span>
                          <button
                            onClick={() => setCampaignsHistoryPage(p => Math.min(totalPages, p + 1))}
                            disabled={campaignsHistoryPage === totalPages}
                            className="p-2 rounded-lg border border-gray-300 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                          >
                            <ChevronRight size={16} />
                          </button>
                        </div>
                      </div>
                    );
                  })()}
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'flash-info' && (
        <FlashInfoManager />
      )}
    </div>
  );
}
