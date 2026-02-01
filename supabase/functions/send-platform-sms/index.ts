import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'npm:@supabase/supabase-js@2.57.4';
import { getCorsHeaders, handleCorsOptions } from '../_shared/corsConfig.ts';

interface SMSRequest {
  template_code: string;
  phone_number: string;
  variables?: Record<string, string>;
  company_id?: string;
}

function removeAccents(str: string): string {
  return str.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get('origin');
  const corsHeaders = getCorsHeaders(origin);

  if (req.method === 'OPTIONS') {
    return handleCorsOptions(req);
  }

  try {
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const { template_code, phone_number, variables, company_id }: SMSRequest = await req.json();

    if (!template_code || !phone_number) {
      return new Response(
        JSON.stringify({ success: false, error: 'Template code et numéro de téléphone requis' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    // Nettoyer et valider le numéro de téléphone
    const cleanedPhone = phone_number.replace(/[\s\-\(\)\.]/g, '');

    // Vérifier que le numéro contient au moins des chiffres après nettoyage
    const phoneDigits = cleanedPhone.replace(/^\+/, '');
    if (!/^\d+$/.test(phoneDigits) || phoneDigits.length < 8) {
      return new Response(
        JSON.stringify({
          success: false,
          error: 'Format de numéro de téléphone invalide. Le numéro doit contenir au moins 8 chiffres.'
        }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const { data: settings } = await supabaseAdmin
      .from('sms_settings')
      .select('*')
      .single();

    if (!settings || !settings.enabled) {
      return new Response(
        JSON.stringify({ success: false, error: 'Service SMS non configuré ou désactivé' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    if (!settings.api_key) {
      return new Response(
        JSON.stringify({ success: false, error: 'Clé API SMS manquante' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const templates: Record<string, string> = {
      otp: `Votre code de verification LENGO360 est: {code}. Ce code expire dans 10 minutes.`,
      welcome: `Bonjour {company_name}, Bienvenue sur Lengo360. Votre compte a ete cree avec succes. Profitez de votre periode d'essai gratuite!`,
      subscription_payment: `Bonjour {company_name}, Votre paiement d'abonnement de {amount} GNF a ete recu avec succes. Merci!`,
      invoice_reminder: `Bonjour {company_name}, Rappel: La facture {invoice_number} de {amount} GNF est due le {due_date}. Merci de proceder au paiement.`,
    };

    let message = templates[template_code];
    if (!message) {
      return new Response(
        JSON.stringify({ success: false, error: 'Template non trouvé' }),
        {
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    if (variables) {
      for (const [key, value] of Object.entries(variables)) {
        message = message.replace(`{${key}}`, removeAccents(value));
      }
    }

    // Utiliser le numéro nettoyé et validé
    const finalPhone = cleanedPhone.startsWith('+')
      ? cleanedPhone.substring(1)
      : cleanedPhone;

    const smsPayload = {
      recipient: finalPhone,
      sender_id: settings.sender_name || 'Lengo360',
      type: 'plain',
      message: removeAccents(message),
    };

    const response = await fetch('https://app.lengosms.com/api/v3/sms/send', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${settings.api_key}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(smsPayload),
    });

    const result = await response.json();

    if (result.status === 'success') {
      return new Response(
        JSON.stringify({
          success: true,
          message: 'SMS envoyé avec succès',
        }),
        {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    } else {
      return new Response(
        JSON.stringify({
          success: false,
          error: result.message || 'Erreur lors de l\'envoi du SMS',
        }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }
  } catch (error) {
    return new Response(
      JSON.stringify({
        success: false,
        error: error instanceof Error ? error.message : 'Erreur serveur',
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
