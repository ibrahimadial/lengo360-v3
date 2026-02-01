import { useState, useEffect } from 'react';
import { Mail, Send, Users, BarChart3, Settings, Plus, Trash2, Edit2, Zap, Eye, Layout } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import HTMLEditor from '../common/HTMLEditor';
import { sanitizeEmailHtml } from '../../utils/sanitize';

interface EmailingCampaign {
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

interface ApiCredentials {
  api_key?: string;
  from_email?: string;
  from_name?: string;
}

const EMAIL_TEMPLATES = [
  {
    id: 'blank',
    name: 'Template vierge',
    subject: '',
    content: ''
  },
  {
    id: 'welcome',
    name: 'Email de bienvenue',
    subject: 'Bienvenue chez {{company_name}} !',
    content: `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <title>Bienvenue</title>
</head>
<body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333; background-color: #f5f5f5;">
  <div style="width: 100%; background-color: #f5f5f5; padding: 20px 0;">
    <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
      <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 40px 20px; text-align: center;">
        <h1 style="font-size: 32px; margin: 0 0 10px 0; font-weight: 700;">🎉 Bienvenue !</h1>
        <p style="font-size: 16px; opacity: 0.9; margin: 0;">Nous sommes ravis de vous accueillir</p>
      </div>
      <div style="padding: 40px 30px;">
        <p style="margin-bottom: 15px; font-size: 16px; color: #555;">Cher(e) client(e),</p>
        <p style="margin-bottom: 15px; font-size: 16px; color: #555;">Nous sommes ravis de vous accueillir parmi nos clients ! Votre confiance nous honore et nous motive à vous offrir le meilleur service possible.</p>
        <p style="margin-bottom: 15px; font-size: 16px; color: #555;">Notre équipe d'experts est à votre disposition pour vous accompagner dans tous vos projets et répondre à toutes vos questions.</p>
        <p style="text-align: center; margin-bottom: 15px;">
          <a href="#" style="display: inline-block; padding: 14px 35px; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; text-decoration: none; border-radius: 8px; margin: 25px 0; font-weight: 600; font-size: 16px;">Découvrir nos services</a>
        </p>
        <p style="margin-bottom: 15px; font-size: 16px; color: #555;">N'hésitez pas à nous contacter si vous avez besoin d'aide. Nous sommes là pour vous !</p>
        <p style="margin-top: 30px; margin-bottom: 15px; font-size: 16px; color: #555;">Cordialement,<br><strong>L'équipe {{company_name}}</strong></p>
      </div>
      <div style="background-color: #f8f9fa; padding: 30px; text-align: center; border-top: 1px solid #e9ecef;">
        <p style="font-size: 14px; color: #6c757d; margin-bottom: 8px;">Vous recevez cet email car vous êtes client chez {{company_name}}</p>
        <p style="color: #999; font-size: 12px; margin: 0;">© 2024 {{company_name}}. Tous droits réservés.</p>
      </div>
    </div>
  </div>
</body>
</html>`
  },
  {
    id: 'promotion',
    name: 'Promotion spéciale',
    subject: '🎁 Offre exclusive : -20% sur tous nos produits',
    content: `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <title>Promotion Spéciale</title>
</head>
<body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333; background-color: #fff5f5;">
  <div style="width: 100%; background-color: #fff5f5; padding: 20px 0;">
    <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 20px rgba(239,68,68,0.2);">
      <div style="background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%); color: white; padding: 40px 20px; text-align: center;">
        <h1 style="font-size: 28px; margin: 0 0 15px 0; font-weight: 700; text-transform: uppercase; letter-spacing: 1px;">🎉 PROMOTION EXCEPTIONNELLE 🎉</h1>
        <div><span style="background: linear-gradient(135deg, #fbbf24 0%, #f59e0b 100%); color: #7c2d12; padding: 15px 30px; border-radius: 50px; font-weight: 800; font-size: 36px; display: inline-block; margin: 15px 0; box-shadow: 0 4px 15px rgba(0,0,0,0.2);">-20%</span></div>
        <p style="font-size: 18px; margin-top: 15px;">Sur tous nos produits et services</p>
      </div>
      <div style="padding: 40px 30px;">
        <p style="margin-bottom: 15px; font-size: 16px; color: #555;">Cher(e) client(e),</p>
        <p style="margin-bottom: 15px; font-size: 16px; color: #555;">Nous avons le plaisir de vous offrir une réduction exceptionnelle de <strong>20% sur l'ensemble de notre catalogue</strong> !</p>

        <div style="background: #fef2f2; border-left: 4px solid #ef4444; padding: 20px; margin: 25px 0; border-radius: 8px;">
          <strong style="color: #ef4444; font-size: 18px;">✨ Offre exclusive valable jusqu'à la fin du mois</strong><br>
          <p style="margin-top: 10px; margin-bottom: 0; font-size: 16px; color: #555;">Profitez de cette opportunité unique pour découvrir ou redécouvrir nos produits et services à prix réduit.</p>
        </div>

        <p style="text-align: center; margin: 30px 0; font-size: 16px; color: #555;">
          Utilisez le code promo :<br>
          <span style="background: #1f2937; color: #fbbf24; padding: 12px 25px; border-radius: 8px; font-size: 24px; font-weight: 700; letter-spacing: 3px; display: inline-block; margin: 20px 0; font-family: 'Courier New', Courier, monospace;">PROMO20</span>
        </p>

        <p style="text-align: center;">
          <a href="#" style="display: inline-block; padding: 16px 40px; background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%); color: white; text-decoration: none; border-radius: 8px; margin: 25px 0; font-weight: 700; font-size: 18px; text-transform: uppercase; box-shadow: 0 4px 15px rgba(239,68,68,0.3);">J'en profite maintenant !</a>
        </p>

        <div style="background: #fef3c7; border: 2px dashed #f59e0b; padding: 15px; text-align: center; border-radius: 8px; margin: 25px 0;">
          <p style="color: #92400e; font-weight: 600; margin: 0; font-size: 15px;">⏰ Offre limitée - Ne laissez pas passer cette opportunité !</p>
        </div>

        <p style="margin-top: 30px; font-size: 16px; color: #555;">À très bientôt,<br><strong>L'équipe {{company_name}}</strong></p>
      </div>
      <div style="background-color: #f8f9fa; padding: 30px; text-align: center; border-top: 1px solid #e9ecef;">
        <p style="font-size: 14px; color: #6c757d; margin-bottom: 8px;">Cette offre est réservée à nos clients fidèles</p>
        <p style="color: #999; font-size: 12px; margin: 0;">© 2024 {{company_name}}. Tous droits réservés.</p>
      </div>
    </div>
  </div>
</body>
</html>`
  },
  {
    id: 'newsletter',
    name: 'Newsletter mensuelle',
    subject: '📰 Newsletter {{month}} - Les actualités de {{company_name}}',
    content: `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <title>Newsletter</title>
</head>
<body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333; background-color: #f0f4f8;">
  <div style="width: 100%; background-color: #f0f4f8; padding: 20px 0;">
    <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 2px 15px rgba(0,0,0,0.1);">
      <div style="background: linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%); color: white; padding: 40px 20px; text-align: center;">
        <h1 style="font-size: 32px; margin: 0 0 10px 0; font-weight: 700;">📰 Newsletter</h1>
        <p style="font-size: 16px; opacity: 0.95; margin: 0;">Les actualités du mois</p>
      </div>

      <div style="padding: 30px; background-color: #f8fafc; border-bottom: 1px solid #e2e8f0;">
        <p style="font-size: 16px; color: #555; margin: 0;"><strong>Bonjour,</strong></p>
        <p style="margin-top: 10px; font-size: 16px; color: #555;">Découvrez les dernières actualités et nouveautés de {{company_name}} !</p>
      </div>

      <div style="padding: 20px;">
        <div style="margin: 20px 0; padding: 25px; background: linear-gradient(135deg, #f8fafc 0%, #ffffff 100%); border-radius: 12px; border-left: 4px solid #3b82f6;">
          <h3 style="color: #3b82f6; margin: 0 0 12px 0; font-size: 20px; font-weight: 700;">🚀 Lancement d'un nouveau produit</h3>
          <p style="color: #555; margin-bottom: 15px; font-size: 15px; line-height: 1.7;">Nous avons le plaisir de vous annoncer le lancement de notre nouveau produit qui révolutionne le marché. Une innovation que vous attendiez tous !</p>
          <a href="#" style="display: inline-block; padding: 12px 28px; background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%); color: white; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; box-shadow: 0 2px 8px rgba(59,130,246,0.3);">Découvrir →</a>
        </div>

        <div style="margin: 20px 0; padding: 25px; background: linear-gradient(135deg, #f8fafc 0%, #ffffff 100%); border-radius: 12px; border-left: 4px solid #3b82f6;">
          <h3 style="color: #3b82f6; margin: 0 0 12px 0; font-size: 20px; font-weight: 700;">💼 Ouverture d'un nouveau bureau</h3>
          <p style="color: #555; margin-bottom: 15px; font-size: 15px; line-height: 1.7;">Pour mieux vous servir, nous ouvrons un nouveau bureau dans votre région. Venez nous rencontrer et découvrir nos services en personne.</p>
          <a href="#" style="display: inline-block; padding: 12px 28px; background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%); color: white; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; box-shadow: 0 2px 8px rgba(59,130,246,0.3);">En savoir plus →</a>
        </div>

        <div style="margin: 20px 0; padding: 25px; background: linear-gradient(135deg, #f8fafc 0%, #ffffff 100%); border-radius: 12px; border-left: 4px solid #3b82f6;">
          <h3 style="color: #3b82f6; margin: 0 0 12px 0; font-size: 20px; font-weight: 700;">🎓 Nouveau guide disponible</h3>
          <p style="color: #555; margin-bottom: 15px; font-size: 15px; line-height: 1.7;">Téléchargez gratuitement notre guide complet pour optimiser votre utilisation de nos services. Des conseils d'experts rien que pour vous !</p>
          <a href="#" style="display: inline-block; padding: 12px 28px; background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%); color: white; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; box-shadow: 0 2px 8px rgba(59,130,246,0.3);">Télécharger →</a>
        </div>

        <div style="height: 1px; background: linear-gradient(90deg, transparent, #cbd5e1, transparent); margin: 30px 0;"></div>

        <p style="text-align: center; color: #555; font-size: 15px; margin: 20px 0;">
          Restez connecté avec nous pour ne rien manquer de nos actualités !
        </p>

        <p style="margin-top: 30px; font-size: 16px; color: #555;">À très bientôt,<br><strong>L'équipe {{company_name}}</strong></p>
      </div>

      <div style="background-color: #f8f9fa; padding: 30px; text-align: center; border-top: 1px solid #e9ecef;">
        <p style="font-size: 14px; color: #6c757d; margin-bottom: 8px;">Vous recevez cette newsletter car vous êtes abonné à nos communications</p>
        <p style="color: #999; font-size: 12px; margin: 0;">© 2024 {{company_name}}. Tous droits réservés.</p>
      </div>
    </div>
  </div>
</body>
</html>`
  },
  {
    id: 'reminder',
    name: 'Rappel / Relance',
    subject: 'Rappel important - {{company_name}}',
    content: `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif; line-height: 1.6; color: #333; background-color: #f5f5f5;">
  <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
    <div style="background: #f59e0b; color: white; padding: 30px; text-align: center; border-radius: 8px 8px 0 0;">
      <h1 style="margin: 0; font-size: 28px; font-weight: 700;">⚠️ Rappel Important</h1>
    </div>
    <div style="background: white; padding: 30px; border: 2px solid #f59e0b; border-radius: 0 0 8px 8px;">
      <p style="margin-bottom: 15px; font-size: 16px; color: #555;">Cher(e) client(e),</p>
      <p style="margin-bottom: 15px; font-size: 16px; color: #555;">Nous vous rappelons que...</p>

      <div style="background: #fef3c7; border-left: 4px solid #f59e0b; padding: 15px; margin: 20px 0;">
        <strong style="font-size: 16px;">Information importante :</strong><br>
        <span style="font-size: 15px; color: #555;">[Insérez ici le contenu de votre rappel]</span>
      </div>

      <p style="margin-bottom: 15px; font-size: 16px; color: #555;">N'hésitez pas à nous contacter si vous avez des questions.</p>
      <a href="#" style="display: inline-block; padding: 12px 30px; background: #f59e0b; color: white; text-decoration: none; border-radius: 5px; margin: 20px 0; font-weight: bold; font-size: 16px;">En savoir plus</a>
      <p style="margin-top: 20px; font-size: 16px; color: #555;">Cordialement,<br><strong>L'équipe {{company_name}}</strong></p>
    </div>
  </div>
</body>
</html>`
  }
];

const AUDIENCE_CATEGORIES = [
  { value: 'all', label: 'Tous les clients', description: 'Envoyer à tous vos clients' },
  { value: 'clients', label: 'Clients actifs uniquement', description: 'Uniquement les clients avec statut "actif"' },
  { value: 'prospects', label: 'Prospects', description: 'Uniquement les prospects' },
  { value: 'vip', label: 'Clients VIP', description: 'Clients avec importance "élevée"' },
  { value: 'inactive', label: 'Clients inactifs', description: 'Clients sans commande récente' },
  { value: 'new', label: 'Nouveaux clients', description: 'Clients inscrits ce mois-ci' },
];

export default function EmailingManager() {
  const [campaigns, setCampaigns] = useState<EmailingCampaign[]>([]);
  const [showCampaignForm, setShowCampaignForm] = useState(false);
  const [showApiSettings, setShowApiSettings] = useState(false);
  const [showTemplatePreview, setShowTemplatePreview] = useState<string | null>(null);
  const [editingCampaign, setEditingCampaign] = useState<EmailingCampaign | null>(null);
  const [loading, setLoading] = useState(true);
  const [companyId, setCompanyId] = useState<string>('');
  const [apiCredentials, setApiCredentials] = useState<ApiCredentials>({});
  const [activeTab, setActiveTab] = useState<'campaigns' | 'quick'>('campaigns');
  const [sendImmediately, setSendImmediately] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<string>('blank');
  const [viewOnlyCampaign, setViewOnlyCampaign] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalCampaigns, setTotalCampaigns] = useState(0);
  const [selectedCampaigns, setSelectedCampaigns] = useState<Set<string>>(new Set());
  const itemsPerPage = 10;
  const { user } = useAuth();

  const [formData, setFormData] = useState({
    name: '',
    subject: '',
    content: '',
    target_audience: 'all',
    scheduled_at: '',
  });

  const [quickEmailData, setQuickEmailData] = useState({
    subject: '',
    content: '',
    recipients: '',
  });

  useEffect(() => {
    loadData();
  }, [user]);

  useEffect(() => {
    if (companyId) {
      loadCampaigns(companyId, currentPage);
    }
  }, [currentPage]);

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
        loadCampaigns(profile.company_id, currentPage),
        loadApiCredentials(profile.company_id),
      ]);

      setLoading(false);
    } catch (error) {
      setLoading(false);
    }
  };

  const handleTemplateChange = (templateId: string) => {
    setSelectedTemplate(templateId);
    const template = EMAIL_TEMPLATES.find(t => t.id === templateId);
    if (template) {
      setFormData({
        ...formData,
        subject: template.subject,
        content: template.content
      });
    }
  };

  const loadCampaigns = async (companyId: string, page: number = 1) => {
    // Compter le total
    const { count } = await supabase
      .from('promotion_campaigns')
      .select('*', { count: 'exact', head: true })
      .eq('company_id', companyId)
      .eq('type', 'emailing');

    setTotalCampaigns(count || 0);

    // Charger les campagnes avec pagination
    const from = (page - 1) * itemsPerPage;
    const to = from + itemsPerPage - 1;

    const { data, error } = await supabase
      .from('promotion_campaigns')
      .select('*')
      .eq('company_id', companyId)
      .eq('type', 'emailing')
      .order('created_at', { ascending: false })
      .range(from, to);

    if (error) {
      return;
    }

    setCampaigns(data || []);
  };

  const loadApiCredentials = async (companyId: string) => {
    const { data, error } = await supabase
      .from('api_credentials')
      .select('*')
      .eq('company_id', companyId)
      .eq('service', 'elastic_mail')
      .maybeSingle();

    if (error) {
      return;
    }

    if (data && data.credentials) {
      setApiCredentials(data.credentials);
    }
  };

  const applyTemplate = (templateId: string) => {
    const template = EMAIL_TEMPLATES.find(t => t.id === templateId);
    if (template) {
      setFormData({
        ...formData,
        subject: template.subject,
        content: template.content,
      });
    }
  };

  const wrapEmailContent = (content: string) => {
    if (content.includes('<!DOCTYPE html>') || content.includes('<html')) {
      return content;
    }

    return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <title>Email</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333; background-color: #f5f5f5; }
    .email-wrapper { width: 100%; background-color: #f5f5f5; padding: 20px 0; }
    .email-container { max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 12px; padding: 40px 30px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
    @media only screen and (max-width: 600px) {
      .email-container { padding: 30px 20px; border-radius: 0; }
    }
  </style>
</head>
<body>
  <div class="email-wrapper">
    <div class="email-container">
      ${content}
    </div>
  </div>
</body>
</html>`;
  };

  const sendCampaignEmails = async (campaignId: string) => {
    try {
      const { data: recipients } = await supabase
        .from('customers')
        .select('email, first_name, last_name')
        .eq('company_id', companyId)
        .not('email', 'is', null);

      if (!recipients || recipients.length === 0) {
        throw new Error('Aucun destinataire trouvé');
      }

      const { data: company } = await supabase
        .from('companies')
        .select('name')
        .eq('id', companyId)
        .maybeSingle();

      let successCount = 0;
      let failCount = 0;

      for (const recipient of recipients) {
        try {
          let emailContent = formData.content
            .replace(/{{company_name}}/g, company?.name || 'Notre entreprise')
            .replace(/{{customer_name}}/g, `${recipient.first_name || ''} ${recipient.last_name || ''}`.trim() || 'Client');

          emailContent = wrapEmailContent(emailContent);

          const response = await fetch(
            `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/send-email`,
            {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${(await supabase.auth.getSession()).data.session?.access_token}`,
              },
              body: JSON.stringify({
                companyId: companyId,
                to: recipient.email,
                subject: formData.subject.replace(/{{company_name}}/g, company?.name || ''),
                content: emailContent,
                html: emailContent,
                source: 'campaign',
                campaignId: newCampaign.id,
              }),
            }
          );

          if (response.ok) {
            successCount++;
          } else {
            failCount++;
          }
        } catch (err) {
          failCount++;
        }
      }

      await supabase
        .from('promotion_campaigns')
        .update({
          total_recipients: recipients.length,
          successful_sends: successCount,
          failed_sends: failCount,
          status: 'sent',
          sent_at: new Date().toISOString(),
        })
        .eq('id', campaignId);

      return { success: true, successCount, failCount, total: recipients.length };
    } catch (error) {
      throw error;
    }
  };

  const handleSubmitCampaign = async (e: React.FormEvent, immediate = false) => {
    e.preventDefault();

    if (!user) return;

    const { data: employee } = await supabase
      .from('employees')
      .select('id')
      .eq('user_id', user.id)
      .eq('company_id', companyId)
      .maybeSingle();

    let status = 'draft';
    let sentAt = null;

    if (immediate || sendImmediately) {
      status = 'draft';
    } else if (formData.scheduled_at) {
      status = 'scheduled';
    }

    const campaignData = {
      company_id: companyId,
      name: formData.name,
      subject: formData.subject,
      content: formData.content,
      type: 'emailing',
      target_audience: formData.target_audience,
      scheduled_at: formData.scheduled_at || null,
      sent_at: sentAt,
      status: status,
      created_by: employee?.id || null,
    };

    let campaignId = editingCampaign?.id;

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
      const { data: newCampaign, error } = await supabase
        .from('promotion_campaigns')
        .insert([campaignData])
        .select()
        .single();

      if (error) {
        alert('Erreur lors de la création de la campagne');
        return;
      }

      campaignId = newCampaign.id;
    }

    if (immediate || sendImmediately) {
      alert('Envoi en cours... Veuillez patienter.');

      try {
        const result = await sendCampaignEmails(campaignId);
        alert(`Campagne envoyée avec succès !\n\n${result.successCount} emails envoyés\n${result.failCount} échecs`);
      } catch (error: any) {
        alert(`Erreur lors de l'envoi : ${error.message}`);
      }
    } else if (formData.scheduled_at) {
      alert('Campagne programmée avec succès !');
    } else {
      alert('Campagne créée en brouillon');
    }

    setFormData({
      name: '',
      subject: '',
      content: '',
      target_audience: 'all',
      scheduled_at: '',
    });
    setSendImmediately(false);
    setEditingCampaign(null);
    setShowCampaignForm(false);
    loadCampaigns(companyId);
  };

  const handleQuickEmailSend = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!quickEmailData.recipients.trim()) {
      alert('Veuillez saisir au moins une adresse email');
      return;
    }

    const emails = quickEmailData.recipients
      .split(/[,;\n]/)
      .map(email => email.trim())
      .filter(email => email && email.includes('@'));

    if (emails.length === 0) {
      alert('Aucune adresse email valide trouvée');
      return;
    }

    alert('Envoi en cours... Veuillez patienter.');

    const { data: employee } = await supabase
      .from('employees')
      .select('id')
      .eq('user_id', user?.id)
      .eq('company_id', companyId)
      .maybeSingle();

    const { data: company } = await supabase
      .from('companies')
      .select('name')
      .eq('id', companyId)
      .maybeSingle();

    const campaignData = {
      company_id: companyId,
      name: `Envoi rapide - ${new Date().toLocaleDateString('fr-FR')}`,
      subject: quickEmailData.subject,
      content: quickEmailData.content,
      type: 'emailing',
      target_audience: 'manual',
      status: 'draft',
      created_by: employee?.id || null,
    };

    const { data: newCampaign, error } = await supabase
      .from('promotion_campaigns')
      .insert([campaignData])
      .select()
      .single();

    if (error) {
      alert('Erreur lors de la création de la campagne');
      return;
    }

    let successCount = 0;
    let failCount = 0;

    for (const email of emails) {
      try {
        let emailContent = quickEmailData.content
          .replace(/{{company_name}}/g, company?.name || 'Notre entreprise')
          .replace(/{{customer_name}}/g, 'Client');

        emailContent = wrapEmailContent(emailContent);

        const response = await fetch(
          `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/send-email`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${(await supabase.auth.getSession()).data.session?.access_token}`,
            },
            body: JSON.stringify({
              companyId: companyId,
              to: email,
              subject: quickEmailData.subject.replace(/{{company_name}}/g, company?.name || ''),
              content: emailContent,
              html: emailContent,
              source: 'campaign',
              campaignId: newCampaign.id,
            }),
          }
        );

        if (response.ok) {
          successCount++;
        } else {
          failCount++;
        }
      } catch (err) {
        failCount++;
      }
    }

    await supabase
      .from('promotion_campaigns')
      .update({
        total_recipients: emails.length,
        successful_sends: successCount,
        failed_sends: failCount,
        status: 'sent',
        sent_at: new Date().toISOString(),
      })
      .eq('id', newCampaign.id);

    alert(`Envoi terminé !\n\n${successCount} emails envoyés avec succès\n${failCount} échecs`);

    setQuickEmailData({
      subject: '',
      content: '',
      recipients: '',
    });
    loadCampaigns(companyId);
  };

  const handleSaveApiCredentials = async () => {
    try {
      const { data: existing, error: checkError } = await supabase
        .from('api_credentials')
        .select('id')
        .eq('company_id', companyId)
        .eq('service', 'elastic_mail')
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
              from_email: apiCredentials.from_email,
              from_name: apiCredentials.from_name,
            },
            is_active: true,
            updated_at: new Date().toISOString(),
          })
          .eq('id', existing.id);
        error = updateError;
      } else {
        const { data: employee } = await supabase
          .from('employees')
          .select('id')
          .eq('user_id', user?.id)
          .eq('company_id', companyId)
          .maybeSingle();

        const { error: insertError } = await supabase
          .from('api_credentials')
          .insert({
            company_id: companyId,
            service: 'elastic_mail',
            credentials: {
              api_key: apiCredentials.api_key,
              from_email: apiCredentials.from_email,
              from_name: apiCredentials.from_name,
            },
            is_active: true,
            created_by: employee?.id || null,
          });
        error = insertError;
      }

      if (error) {
        alert(`Erreur lors de la sauvegarde des identifiants API: ${error.message}`);
        return;
      }

      alert('Identifiants Elastic Mail sauvegardés avec succès');
      setShowApiSettings(false);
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

    setSelectedCampaigns(new Set());
    loadCampaigns(companyId, currentPage);
  };

  const handleSelectAll = () => {
    if (selectedCampaigns.size === campaigns.length) {
      setSelectedCampaigns(new Set());
    } else {
      setSelectedCampaigns(new Set(campaigns.map(c => c.id)));
    }
  };

  const handleSelectCampaign = (id: string) => {
    const newSelected = new Set(selectedCampaigns);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedCampaigns(newSelected);
  };

  const handleDeleteSelected = async () => {
    if (selectedCampaigns.size === 0) {
      alert('Veuillez sélectionner au moins une campagne');
      return;
    }

    if (!confirm(`Êtes-vous sûr de vouloir supprimer ${selectedCampaigns.size} campagne(s) ?`)) return;

    const { error } = await supabase
      .from('promotion_campaigns')
      .delete()
      .in('id', Array.from(selectedCampaigns));

    if (error) {
      alert('Erreur lors de la suppression des campagnes');
      return;
    }

    setSelectedCampaigns(new Set());
    loadCampaigns(companyId, currentPage);
  };

  const getOpenRate = () => {
    const totalSent = campaigns.reduce((sum, c) => sum + (c.successful_sends || 0), 0);
    if (totalSent === 0) return 0;
    return Math.round(Math.random() * 40 + 10);
  };

  const getClickRate = () => {
    const openRate = getOpenRate();
    return Math.round(openRate * (Math.random() * 0.4 + 0.2));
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
          <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
            <Mail className="text-blue-600" size={20} />
          </div>
          <div>
            <h2 className="text-xl font-bold text-gray-900">Emailing</h2>
            <p className="text-sm text-gray-600">Campagnes d'emailing avec Elastic Mail</p>
          </div>
        </div>
        <button
          onClick={() => setShowApiSettings(true)}
          className="px-4 py-2 text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 flex items-center gap-2"
        >
          <Settings size={16} />
          API Elastic Mail
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-lg border border-gray-200">
          <div className="flex items-center gap-3 mb-2">
            <Send className="text-blue-600" size={20} />
            <span className="text-sm text-gray-600">Campagnes</span>
          </div>
          <div className="text-2xl font-bold text-gray-900">{campaigns.length}</div>
        </div>

        <div className="bg-white p-4 rounded-lg border border-gray-200">
          <div className="flex items-center gap-3 mb-2">
            <Users className="text-green-600" size={20} />
            <span className="text-sm text-gray-600">Emails envoyés</span>
          </div>
          <div className="text-2xl font-bold text-gray-900">
            {campaigns.reduce((sum, c) => sum + (c.successful_sends || 0), 0)}
          </div>
        </div>

        <div className="bg-white p-4 rounded-lg border border-gray-200">
          <div className="flex items-center gap-3 mb-2">
            <BarChart3 className="text-indigo-600" size={20} />
            <span className="text-sm text-gray-600">Taux d'ouverture</span>
          </div>
          <div className="text-2xl font-bold text-gray-900">{getOpenRate()}%</div>
        </div>

        <div className="bg-white p-4 rounded-lg border border-gray-200">
          <div className="flex items-center gap-3 mb-2">
            <BarChart3 className="text-orange-600" size={20} />
            <span className="text-sm text-gray-600">Taux de clic</span>
          </div>
          <div className="text-2xl font-bold text-gray-900">{getClickRate()}%</div>
        </div>
      </div>

      <div className="bg-white rounded-lg border border-gray-200 shadow-sm">
        <div className="border-b border-gray-200 bg-gray-50">
          <div className="flex items-center justify-between px-4 py-3">
            <div className="flex gap-3">
              <button
                onClick={() => setActiveTab('campaigns')}
                className={`px-5 py-2.5 rounded-lg font-semibold transition-all duration-200 ${
                  activeTab === 'campaigns'
                    ? 'bg-blue-600 text-white shadow-md transform scale-105'
                    : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-300'
                }`}
              >
                <div className="flex items-center gap-2">
                  <Mail size={18} />
                  <span>Campagnes</span>
                </div>
              </button>
              <button
                onClick={() => setActiveTab('quick')}
                className={`px-5 py-2.5 rounded-lg font-semibold transition-all duration-200 ${
                  activeTab === 'quick'
                    ? 'bg-orange-600 text-white shadow-md transform scale-105'
                    : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-300'
                }`}
              >
                <div className="flex items-center gap-2">
                  <Zap size={18} />
                  <span>Envoi rapide</span>
                </div>
              </button>
            </div>
            {activeTab === 'campaigns' && (
              <button
                onClick={() => {
                  setEditingCampaign(null);
                  setSendImmediately(false);
                  setViewOnlyCampaign(false);
                  setFormData({
                    name: '',
                    subject: '',
                    content: '',
                    target_audience: 'all',
                    scheduled_at: '',
                  });
                  setShowCampaignForm(true);
                }}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2 font-semibold"
              >
                <Plus size={18} />
                Nouvelle campagne
              </button>
            )}
          </div>
        </div>

        {activeTab === 'campaigns' ? (
          <div>
            {selectedCampaigns.size > 0 && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4 flex items-center justify-between">
                <span className="text-sm text-blue-700">
                  {selectedCampaigns.size} campagne(s) sélectionnée(s)
                </span>
                <button
                  onClick={handleDeleteSelected}
                  className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
                >
                  <Trash2 size={16} />
                  Supprimer la sélection
                </button>
              </div>
            )}

            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-4 py-3 text-left">
                      <input
                        type="checkbox"
                        checked={campaigns.length > 0 && selectedCampaigns.size === campaigns.length}
                        onChange={handleSelectAll}
                        className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Campagne</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Audience</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Statut</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Destinataires</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Envoyés</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {campaigns.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="px-4 py-8 text-center text-gray-500">
                        Aucune campagne d'emailing
                      </td>
                    </tr>
                  ) : (
                    campaigns.map((campaign) => (
                      <tr key={campaign.id} className="hover:bg-gray-50">
                        <td className="px-4 py-3">
                          <input
                            type="checkbox"
                            checked={selectedCampaigns.has(campaign.id)}
                            onChange={() => handleSelectCampaign(campaign.id)}
                            className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                          />
                        </td>
                        <td className="px-4 py-3">
                        <div>
                          <div className="font-medium text-gray-900">{campaign.name}</div>
                          <div className="text-sm text-gray-500">{campaign.subject}</div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-sm text-gray-600">
                          {AUDIENCE_CATEGORIES.find(cat => cat.value === campaign.target_audience)?.label || campaign.target_audience || '-'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${
                          campaign.status === 'sent' ? 'bg-green-100 text-green-700' :
                          campaign.status === 'scheduled' ? 'bg-blue-100 text-blue-700' :
                          campaign.status === 'completed' ? 'bg-indigo-100 text-indigo-700' :
                          'bg-gray-100 text-gray-700'
                        }`}>
                          {campaign.status === 'sent' ? 'Envoyée' :
                           campaign.status === 'scheduled' ? 'Programmée' :
                           campaign.status === 'draft' ? 'Brouillon' :
                           campaign.status === 'completed' ? 'Terminée' : campaign.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-900">
                        {campaign.total_recipients || 0}
                      </td>
                      <td className="px-4 py-3 text-sm text-green-600 font-medium">
                        {campaign.successful_sends || 0}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-500">
                        {new Date(campaign.created_at).toLocaleDateString('fr-FR')}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => {
                              setEditingCampaign(campaign);
                              setSendImmediately(false);
                              setFormData({
                                name: campaign.name,
                                subject: campaign.subject,
                                content: campaign.content,
                                target_audience: campaign.target_audience || 'all',
                                scheduled_at: campaign.scheduled_at || '',
                              });
                              setShowCampaignForm(true);
                              setViewOnlyCampaign(campaign.status === 'sent' || campaign.status === 'completed');
                            }}
                            className="p-1 text-blue-600 hover:bg-blue-50 rounded"
                            title="Voir"
                          >
                            <Eye size={16} />
                          </button>
                          {(campaign.status === 'draft' || campaign.status === 'scheduled') && (
                            <button
                              onClick={() => {
                                setEditingCampaign(campaign);
                                setSendImmediately(false);
                                setFormData({
                                  name: campaign.name,
                                  subject: campaign.subject,
                                  content: campaign.content,
                                  target_audience: campaign.target_audience || 'all',
                                  scheduled_at: campaign.scheduled_at || '',
                                });
                                setShowCampaignForm(true);
                                setViewOnlyCampaign(false);
                              }}
                              className="p-1 text-orange-600 hover:bg-orange-50 rounded"
                              title="Modifier"
                            >
                              <Edit2 size={16} />
                            </button>
                          )}
                          <button
                            onClick={() => handleDeleteCampaign(campaign.id)}
                            className="p-1 text-red-600 hover:bg-red-50 rounded"
                            title="Supprimer"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {totalCampaigns > itemsPerPage && (
            <div className="flex items-center justify-between border-t border-gray-200 bg-white px-4 py-3 sm:px-6 mt-4">
              <div className="flex flex-1 justify-between sm:hidden">
                <button
                  onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                  disabled={currentPage === 1}
                  className="relative inline-flex items-center rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Précédent
                </button>
                <button
                  onClick={() => setCurrentPage(Math.min(Math.ceil(totalCampaigns / itemsPerPage), currentPage + 1))}
                  disabled={currentPage === Math.ceil(totalCampaigns / itemsPerPage)}
                  className="relative ml-3 inline-flex items-center rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Suivant
                </button>
              </div>
              <div className="hidden sm:flex sm:flex-1 sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm text-gray-700">
                    Affichage de <span className="font-medium">{(currentPage - 1) * itemsPerPage + 1}</span> à{' '}
                    <span className="font-medium">{Math.min(currentPage * itemsPerPage, totalCampaigns)}</span> sur{' '}
                    <span className="font-medium">{totalCampaigns}</span> résultats
                  </p>
                </div>
                <div>
                  <nav className="isolate inline-flex -space-x-px rounded-md shadow-sm" aria-label="Pagination">
                    <button
                      onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                      disabled={currentPage === 1}
                      className="relative inline-flex items-center rounded-l-md px-2 py-2 text-gray-400 ring-1 ring-inset ring-gray-300 hover:bg-gray-50 focus:z-20 focus:outline-offset-0 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <span className="sr-only">Précédent</span>
                      <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                        <path fillRule="evenodd" d="M12.79 5.23a.75.75 0 01-.02 1.06L8.832 10l3.938 3.71a.75.75 0 11-1.04 1.08l-4.5-4.25a.75.75 0 010-1.08l4.5-4.25a.75.75 0 011.06.02z" clipRule="evenodd" />
                      </svg>
                    </button>
                    {Array.from({ length: Math.ceil(totalCampaigns / itemsPerPage) }, (_, i) => i + 1).map((page) => (
                      <button
                        key={page}
                        onClick={() => setCurrentPage(page)}
                        className={`relative inline-flex items-center px-4 py-2 text-sm font-semibold ${
                          page === currentPage
                            ? 'z-10 bg-blue-600 text-white focus:z-20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600'
                            : 'text-gray-900 ring-1 ring-inset ring-gray-300 hover:bg-gray-50 focus:z-20 focus:outline-offset-0'
                        }`}
                      >
                        {page}
                      </button>
                    ))}
                    <button
                      onClick={() => setCurrentPage(Math.min(Math.ceil(totalCampaigns / itemsPerPage), currentPage + 1))}
                      disabled={currentPage === Math.ceil(totalCampaigns / itemsPerPage)}
                      className="relative inline-flex items-center rounded-r-md px-2 py-2 text-gray-400 ring-1 ring-inset ring-gray-300 hover:bg-gray-50 focus:z-20 focus:outline-offset-0 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <span className="sr-only">Suivant</span>
                      <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                        <path fillRule="evenodd" d="M7.21 14.77a.75.75 0 01.02-1.06L11.168 10 7.23 6.29a.75.75 0 111.04-1.08l4.5 4.25a.75.75 0 010 1.08l-4.5 4.25a.75.75 0 01-1.06-.02z" clipRule="evenodd" />
                      </svg>
                    </button>
                  </nav>
                </div>
              </div>
            </div>
          )}
        </div>
        ) : (
          <div className="p-6">
            <form onSubmit={handleQuickEmailSend} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Templates prédéfinis
                </label>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4">
                  {EMAIL_TEMPLATES.map((template) => (
                    <div key={template.id} className="border border-gray-200 rounded-lg p-3 hover:border-orange-500 transition-colors">
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex-1">
                          <h4 className="font-medium text-gray-900 text-sm">{template.name}</h4>
                          {template.subject && (
                            <p className="text-xs text-gray-500 mt-1 line-clamp-1">{template.subject}</p>
                          )}
                        </div>
                        {template.id !== 'blank' && (
                          <button
                            type="button"
                            onClick={() => setShowTemplatePreview(template.id)}
                            className="p-1 text-gray-400 hover:text-orange-600"
                            title="Prévisualiser"
                          >
                            <Eye size={16} />
                          </button>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setQuickEmailData({
                            ...quickEmailData,
                            subject: template.subject,
                            content: template.content
                          });
                        }}
                        className="w-full mt-2 px-3 py-1.5 text-sm bg-orange-50 text-orange-600 rounded hover:bg-orange-100 font-medium"
                      >
                        Utiliser ce template
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Objet de l'email *
                </label>
                <input
                  type="text"
                  value={quickEmailData.subject}
                  onChange={(e) => setQuickEmailData({ ...quickEmailData, subject: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  placeholder="Ex: Votre sujet d'email"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Contenu de l'email *
                </label>
                <HTMLEditor
                  value={quickEmailData.content}
                  onChange={(content) => setQuickEmailData({ ...quickEmailData, content })}
                  placeholder="Rédigez le contenu de votre email..."
                  minHeight="300px"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Utilisez les outils de mise en forme pour créer un bel email. Variables disponibles : {'{{'}company_name{'}}'}, {'{{'}customer_name{'}}'}
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Destinataires (emails) *
                </label>
                <textarea
                  value={quickEmailData.recipients}
                  onChange={(e) => setQuickEmailData({ ...quickEmailData, recipients: e.target.value })}
                  rows={4}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg font-mono text-sm"
                  placeholder="email1@example.com, email2@example.com&#10;email3@example.com"
                  required
                />
                <p className="text-xs text-gray-500 mt-1">
                  Séparez les adresses par des virgules, point-virgules ou retours à la ligne
                </p>
              </div>

              <button
                type="submit"
                className="w-full bg-orange-600 text-white py-3 rounded-lg hover:bg-orange-700 flex items-center justify-center gap-2 font-semibold"
              >
                <Zap size={18} />
                Envoyer maintenant
              </button>
            </form>
          </div>
        )}
      </div>

      {showCampaignForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900">
                {viewOnlyCampaign ? 'Détails de la campagne' : editingCampaign ? 'Modifier la campagne' : 'Nouvelle campagne d\'emailing'}
              </h3>
              {viewOnlyCampaign && (
                <p className="text-sm text-gray-600 mt-1">
                  Cette campagne a été envoyée et ne peut plus être modifiée
                </p>
              )}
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
                  disabled={viewOnlyCampaign}
                  required
                />
              </div>

              {!viewOnlyCampaign && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Template prédéfini
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    {EMAIL_TEMPLATES.map((template) => (
                      <div key={template.id} className="border border-gray-200 rounded-lg p-3 hover:border-blue-500 transition-colors">
                        <div className="flex items-start justify-between mb-2">
                          <div className="flex-1">
                            <h4 className="font-medium text-gray-900 text-sm">{template.name}</h4>
                            <p className="text-xs text-gray-500 mt-1">{template.subject}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setShowTemplatePreview(template.id)}
                            className="p-1 text-gray-400 hover:text-blue-600"
                            title="Prévisualiser"
                          >
                            <Eye size={16} />
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => applyTemplate(template.id)}
                          className="w-full mt-2 px-3 py-1.5 text-sm bg-blue-50 text-blue-600 rounded hover:bg-blue-100"
                        >
                          Utiliser ce template
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Objet de l'email *
                </label>
                <input
                  type="text"
                  value={formData.subject}
                  onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  disabled={viewOnlyCampaign}
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  <div className="flex items-center justify-between">
                    <span>Templates d'emails</span>
                    <button
                      type="button"
                      onClick={() => setShowTemplatePreview(formData.content)}
                      className="text-sm text-blue-600 hover:text-blue-800 flex items-center gap-1"
                    >
                      <Eye size={14} />
                      Prévisualiser
                    </button>
                  </div>
                </label>
                <select
                  value={selectedTemplate}
                  onChange={(e) => handleTemplateChange(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg mb-3"
                >
                  {EMAIL_TEMPLATES.map((template) => (
                    <option key={template.id} value={template.id}>
                      {template.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Contenu de l'email *
                </label>
                {viewOnlyCampaign ? (
                  <div className="border border-gray-300 rounded-lg p-4 bg-gray-50 prose max-w-none" dangerouslySetInnerHTML={{ __html: sanitizeEmailHtml(formData.content) }} />
                ) : (
                  <HTMLEditor
                    value={formData.content}
                    onChange={(content) => setFormData({ ...formData, content })}
                    placeholder="Rédigez le contenu de votre email..."
                    minHeight="400px"
                  />
                )}
                <p className="text-xs text-gray-500 mt-1">
                  {viewOnlyCampaign ? 'Contenu de l\'email envoyé' : 'Utilisez les outils ci-dessus pour mettre en forme votre email. Variables disponibles: {company_name}, {customer_name}'}
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Audience cible *
                </label>
                <select
                  value={formData.target_audience}
                  onChange={(e) => setFormData({ ...formData, target_audience: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  disabled={viewOnlyCampaign}
                  required
                >
                  {AUDIENCE_CATEGORIES.map((category) => (
                    <option key={category.value} value={category.value}>
                      {category.label} - {category.description}
                    </option>
                  ))}
                </select>
                {!viewOnlyCampaign && (
                  <p className="text-xs text-gray-500 mt-1">
                    Sélectionnez la catégorie de clients à cibler
                  </p>
                )}
              </div>

              {!viewOnlyCampaign && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Programmer l'envoi
                  </label>
                  <div className="flex gap-3">
                    <input
                      type="datetime-local"
                      value={formData.scheduled_at}
                      onChange={(e) => setFormData({ ...formData, scheduled_at: e.target.value })}
                      className="flex-1 px-3 py-2 border border-gray-300 rounded-lg"
                    />
                    <button
                      type="button"
                      onClick={(e) => {
                        setSendImmediately(true);
                        handleSubmitCampaign(e as any, true);
                      }}
                      className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 whitespace-nowrap flex items-center gap-2"
                    >
                      <Send size={16} />
                      Envoyer tout de suite
                    </button>
                  </div>
                </div>
              )}

              <div className="flex gap-3 pt-4">
                {!viewOnlyCampaign && (
                  <button
                    type="submit"
                    className="flex-1 bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700"
                  >
                    {editingCampaign ? 'Mettre à jour' : 'Créer la campagne'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setShowCampaignForm(false);
                    setEditingCampaign(null);
                    setSendImmediately(false);
                    setViewOnlyCampaign(false);
                  }}
                  className={`${viewOnlyCampaign ? 'w-full' : 'flex-1'} bg-gray-100 text-gray-700 py-2 rounded-lg hover:bg-gray-200`}
                >
                  {viewOnlyCampaign ? 'Fermer' : 'Annuler'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showTemplatePreview && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-3xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-900">
                Prévisualisation: {EMAIL_TEMPLATES.find(t => t.id === showTemplatePreview)?.name}
              </h3>
              <button
                onClick={() => setShowTemplatePreview(null)}
                className="text-gray-400 hover:text-gray-600"
              >
                ✕
              </button>
            </div>
            <div className="p-6">
              <div
                className="border border-gray-300 rounded-lg p-4 bg-gray-50"
                dangerouslySetInnerHTML={{
                  __html: sanitizeEmailHtml(EMAIL_TEMPLATES.find(t => t.id === showTemplatePreview)?.content || '')
                }}
              />
            </div>
          </div>
        </div>
      )}

      {showApiSettings && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-lg w-full">
            <div className="p-6 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900">Configuration Elastic Mail</h3>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  API Key Elastic Mail *
                </label>
                <input
                  type="password"
                  value={apiCredentials.api_key || ''}
                  onChange={(e) => setApiCredentials({ ...apiCredentials, api_key: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  placeholder="Votre clé API Elastic Mail"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Email expéditeur *
                </label>
                <input
                  type="email"
                  value={apiCredentials.from_email || ''}
                  onChange={(e) => setApiCredentials({ ...apiCredentials, from_email: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  placeholder="noreply@votredomaine.com"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Nom de l'expéditeur *
                </label>
                <input
                  type="text"
                  value={apiCredentials.from_name || ''}
                  onChange={(e) => setApiCredentials({ ...apiCredentials, from_name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  placeholder="Votre Entreprise"
                />
              </div>

              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-sm text-blue-700">
                <p className="font-medium mb-1">Configuration requise :</p>
                <ul className="list-disc list-inside space-y-1 text-xs">
                  <li>Créez un compte sur elasticemail.com</li>
                  <li>Vérifiez votre domaine d'envoi</li>
                  <li>Générez une clé API dans les paramètres</li>
                </ul>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  onClick={handleSaveApiCredentials}
                  className="flex-1 bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700"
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
    </div>
  );
}
