import React, { useState, useEffect } from 'react';
import { Bell, Mail, MessageSquare, Clock, Save, RefreshCw } from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface ReminderSettings {
  id?: string;
  email_reminders_enabled: boolean;
  sms_reminders_enabled: boolean;
  auto_reminders_enabled: boolean;
  first_reminder_days: number;
  second_reminder_days: number;
  third_reminder_days: number;
  email_subject_template: string;
  email_body_template: string;
  sms_template: string;
  send_to_customer_email: boolean;
  send_to_customer_mobile: boolean;
  cc_company_email: boolean;
}

export default function InvoiceReminderSettings() {
  const [settings, setSettings] = useState<ReminderSettings>({
    email_reminders_enabled: true,
    sms_reminders_enabled: false,
    auto_reminders_enabled: false,
    first_reminder_days: 7,
    second_reminder_days: 15,
    third_reminder_days: 30,
    email_subject_template: 'Rappel - Facture {invoice_number} en attente de paiement',
    email_body_template: `Bonjour {customer_name},

Nous vous rappelons que la facture {invoice_number} d'un montant de {amount} {currency} est en attente de paiement depuis {days_overdue} jours.

Date d'échéance : {due_date}
Montant dû : {amount} {currency}

Pour régler cette facture, veuillez cliquer sur le lien suivant :
{payment_link}

Cordialement,
{company_name}`,
    sms_template: 'Rappel {company_name}: Facture {invoice_number} de {amount} {currency} impayée depuis {days_overdue}j. Paiement: {payment_link}',
    send_to_customer_email: true,
    send_to_customer_mobile: true,
    cc_company_email: false,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', (await supabase.auth.getUser()).data.user?.id)
        .single();

      if (!profile?.company_id) return;

      const { data } = await supabase
        .from('invoice_reminder_settings')
        .select('*')
        .eq('company_id', profile.company_id)
        .maybeSingle();

      if (data) {
        setSettings(data);
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Erreur lors du chargement des paramètres' });
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setMessage({ type: '', text: '' });

    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', (await supabase.auth.getUser()).data.user?.id)
        .single();

      if (!profile?.company_id) {
        throw new Error('Entreprise non trouvée');
      }

      const { error } = await supabase
        .from('invoice_reminder_settings')
        .upsert({
          ...settings,
          company_id: profile.company_id,
          updated_at: new Date().toISOString(),
        });

      if (error) throw error;

      setMessage({ type: 'success', text: 'Paramètres enregistrés avec succès' });
      setTimeout(() => setMessage({ type: '', text: '' }), 3000);
    } catch (error) {
      setMessage({ type: 'error', text: 'Erreur lors de l\'enregistrement' });
    } finally {
      setSaving(false);
    }
  };


  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <RefreshCw className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="border-b pb-4">
        <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <Bell className="h-6 w-6 text-blue-600" />
          Relances de Factures Impayées
        </h2>
        <p className="text-sm text-gray-600 mt-1">
          Configurez les relances automatiques et les templates d'emails/SMS
        </p>
      </div>

      {message.text && (
        <div
          className={`p-4 rounded-lg ${
            message.type === 'success'
              ? 'bg-green-50 text-green-800 border border-green-200'
              : 'bg-red-50 text-red-800 border border-red-200'
          }`}
        >
          {message.text}
        </div>
      )}

      {/* Activation des relances */}
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h3 className="font-semibold text-lg mb-4">Activation des relances</h3>

        <div className="space-y-4">
          <label className="flex items-center gap-3">
            <input
              type="checkbox"
              checked={settings.email_reminders_enabled}
              onChange={(e) =>
                setSettings({ ...settings, email_reminders_enabled: e.target.checked })
              }
              className="w-4 h-4 text-blue-600"
            />
            <Mail className="h-5 w-5 text-gray-400" />
            <span className="font-medium">Activer les relances par email</span>
          </label>

          <label className="flex items-center gap-3">
            <input
              type="checkbox"
              checked={settings.sms_reminders_enabled}
              onChange={(e) =>
                setSettings({ ...settings, sms_reminders_enabled: e.target.checked })
              }
              className="w-4 h-4 text-blue-600"
            />
            <MessageSquare className="h-5 w-5 text-gray-400" />
            <span className="font-medium">Activer les relances par SMS</span>
          </label>

          <label className="flex items-center gap-3">
            <input
              type="checkbox"
              checked={settings.auto_reminders_enabled}
              onChange={(e) =>
                setSettings({ ...settings, auto_reminders_enabled: e.target.checked })
              }
              className="w-4 h-4 text-blue-600"
            />
            <Clock className="h-5 w-5 text-gray-400" />
            <span className="font-medium">Activer les relances automatiques</span>
            <span className="text-sm text-gray-500">
              (sinon uniquement envoi manuel)
            </span>
          </label>
        </div>
      </div>

      {/* Délais de relance */}
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h3 className="font-semibold text-lg mb-4">Délais de relance (jours après échéance)</h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              1ère relance
            </label>
            <input
              type="number"
              value={settings.first_reminder_days}
              onChange={(e) =>
                setSettings({ ...settings, first_reminder_days: parseInt(e.target.value) || 0 })
              }
              className="w-full px-3 py-2 border border-gray-300 rounded-lg"
              min="1"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              2ème relance
            </label>
            <input
              type="number"
              value={settings.second_reminder_days}
              onChange={(e) =>
                setSettings({ ...settings, second_reminder_days: parseInt(e.target.value) || 0 })
              }
              className="w-full px-3 py-2 border border-gray-300 rounded-lg"
              min="1"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              3ème relance
            </label>
            <input
              type="number"
              value={settings.third_reminder_days}
              onChange={(e) =>
                setSettings({ ...settings, third_reminder_days: parseInt(e.target.value) || 0 })
              }
              className="w-full px-3 py-2 border border-gray-300 rounded-lg"
              min="1"
            />
          </div>
        </div>
      </div>

      {/* Template Email */}
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h3 className="font-semibold text-lg mb-4 flex items-center gap-2">
          <Mail className="h-5 w-5 text-blue-600" />
          Template Email
        </h3>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Sujet de l'email
            </label>
            <input
              type="text"
              value={settings.email_subject_template}
              onChange={(e) =>
                setSettings({ ...settings, email_subject_template: e.target.value })
              }
              className="w-full px-3 py-2 border border-gray-300 rounded-lg"
              placeholder="Rappel - Facture {invoice_number}"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Corps de l'email
            </label>
            <textarea
              value={settings.email_body_template}
              onChange={(e) =>
                setSettings({ ...settings, email_body_template: e.target.value })
              }
              rows={12}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg font-mono text-sm"
              placeholder="Bonjour {customer_name}..."
            />
          </div>

          <div className="bg-blue-50 p-4 rounded-lg">
            <p className="text-sm text-blue-800 font-medium mb-2">Variables disponibles :</p>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2 text-xs text-blue-700">
              <code>{'{invoice_number}'}</code>
              <code>{'{customer_name}'}</code>
              <code>{'{amount}'}</code>
              <code>{'{currency}'}</code>
              <code>{'{days_overdue}'}</code>
              <code>{'{due_date}'}</code>
              <code>{'{payment_link}'}</code>
              <code>{'{company_name}'}</code>
            </div>
          </div>
        </div>
      </div>

      {/* Template SMS */}
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h3 className="font-semibold text-lg mb-4 flex items-center gap-2">
          <MessageSquare className="h-5 w-5 text-green-600" />
          Template SMS
        </h3>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Message SMS (max 160 caractères recommandés)
            </label>
            <textarea
              value={settings.sms_template}
              onChange={(e) =>
                setSettings({ ...settings, sms_template: e.target.value })
              }
              rows={4}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg font-mono text-sm"
              placeholder="Rappel {company_name}: Facture..."
            />
            <p className="text-xs text-gray-500 mt-1">
              {settings.sms_template.length} caractères
            </p>
          </div>

          <div className="bg-green-50 p-4 rounded-lg">
            <p className="text-sm text-green-800 font-medium mb-2">Variables disponibles :</p>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2 text-xs text-green-700">
              <code>{'{invoice_number}'}</code>
              <code>{'{customer_name}'}</code>
              <code>{'{amount}'}</code>
              <code>{'{currency}'}</code>
              <code>{'{days_overdue}'}</code>
              <code>{'{payment_link}'}</code>
              <code>{'{company_name}'}</code>
            </div>
          </div>
        </div>
      </div>

      {/* Options d'envoi */}
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h3 className="font-semibold text-lg mb-4">Options d'envoi</h3>

        <div className="space-y-3">
          <label className="flex items-center gap-3">
            <input
              type="checkbox"
              checked={settings.send_to_customer_email}
              onChange={(e) =>
                setSettings({ ...settings, send_to_customer_email: e.target.checked })
              }
              className="w-4 h-4 text-blue-600"
            />
            <span>Envoyer à l'email du client</span>
          </label>

          <label className="flex items-center gap-3">
            <input
              type="checkbox"
              checked={settings.send_to_customer_mobile}
              onChange={(e) =>
                setSettings({ ...settings, send_to_customer_mobile: e.target.checked })
              }
              className="w-4 h-4 text-blue-600"
            />
            <span>Envoyer au mobile du client</span>
          </label>

          <label className="flex items-center gap-3">
            <input
              type="checkbox"
              checked={settings.cc_company_email}
              onChange={(e) =>
                setSettings({ ...settings, cc_company_email: e.target.checked })
              }
              className="w-4 h-4 text-blue-600"
            />
            <span>Mettre l'entreprise en copie (CC)</span>
          </label>
        </div>
      </div>

      {/* Bouton Sauvegarder */}
      <div className="flex justify-end">
        <button
          onClick={handleSave}
          disabled={saving}
          className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 flex items-center gap-2"
        >
          {saving ? (
            <>
              <RefreshCw className="h-5 w-5 animate-spin" />
              Enregistrement...
            </>
          ) : (
            <>
              <Save className="h-5 w-5" />
              Enregistrer les paramètres
            </>
          )}
        </button>
      </div>
    </div>
  );
}
