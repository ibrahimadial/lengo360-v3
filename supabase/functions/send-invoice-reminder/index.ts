import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'npm:@supabase/supabase-js@2.57.4';
import { getCorsHeaders, handleCorsOptions } from '../_shared/corsConfig.ts';

interface ReminderRequest {
  company_id: string;
  invoice_id: string;
  reminder_level: number;
  reminder_type: 'email' | 'sms' | 'both';
  is_manual: boolean;
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get('origin');
  const corsHeaders = getCorsHeaders(origin);

  if (req.method === 'OPTIONS') {
    return handleCorsOptions(req);
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
    );

    const authHeader = req.headers.get('Authorization');
    if (authHeader) {
      const token = authHeader.replace('Bearer ', '');
      const { data: { user } } = await supabaseClient.auth.getUser(token);

      if (!user) {
        return new Response(
          JSON.stringify({ error: 'Non authentifié' }),
          {
            status: 401,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }
    }

    const { company_id, invoice_id, reminder_level, reminder_type, is_manual }: ReminderRequest = await req.json();

    if (!company_id || !invoice_id || !reminder_level || !reminder_type) {
      return new Response(
        JSON.stringify({ error: 'Données invalides' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    // Récupérer la configuration des relances
    const { data: settings } = await supabaseClient
      .from('invoice_reminder_settings')
      .select('*')
      .eq('company_id', company_id)
      .maybeSingle();

    if (!settings) {
      return new Response(
        JSON.stringify({ error: 'Configuration des relances non trouvée' }),
        {
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    // Récupérer les informations de la facture et du client
    const { data: invoice } = await supabaseClient
      .from('invoices')
      .select(`
        *,
        customers (
          company_name,
          email,
          mobile,
          first_name,
          last_name
        ),
        companies (
          name,
          email,
          mobile
        )
      `)
      .eq('id', invoice_id)
      .single();

    if (!invoice) {
      return new Response(
        JSON.stringify({ error: 'Facture non trouvée' }),
        {
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    // Calculer les jours de retard
    const dueDate = new Date(invoice.due_date);
    const today = new Date();
    const daysOverdue = Math.floor((today.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24));

    // Vérifier le lien de paiement
    const { data: paymentLink } = await supabaseClient
      .from('invoice_payment_links')
      .select('payment_url')
      .eq('invoice_id', invoice_id)
      .eq('is_active', true)
      .maybeSingle();

    const paymentUrl = paymentLink?.payment_url || `${Deno.env.get('VITE_PUBLIC_URL')}/pay-invoice/${invoice_id}`;

    // Préparer les variables de remplacement
    const variables = {
      '{invoice_number}': invoice.invoice_number,
      '{customer_name}': invoice.customers?.company_name || `${invoice.customers?.first_name || ''} ${invoice.customers?.last_name || ''}`.trim(),
      '{amount}': invoice.total_amount.toString(),
      '{currency}': invoice.currency,
      '{days_overdue}': daysOverdue.toString(),
      '{due_date}': new Date(invoice.due_date).toLocaleDateString('fr-FR'),
      '{payment_link}': paymentUrl,
      '{company_name}': invoice.companies?.name || '',
    };

    const results = {
      email: null as any,
      sms: null as any,
    };

    // Envoyer l'email si demandé
    if ((reminder_type === 'email' || reminder_type === 'both') && settings.email_reminders_enabled) {
      let emailSubject = settings.email_subject_template;
      let emailBody = settings.email_body_template;

      // Remplacer les variables
      Object.entries(variables).forEach(([key, value]) => {
        emailSubject = emailSubject.replace(new RegExp(key, 'g'), value);
        emailBody = emailBody.replace(new RegExp(key, 'g'), value);
      });

      // Créer l'enregistrement de relance pour l'email
      const { data: emailReminder } = await supabaseClient
        .from('invoice_reminders')
        .insert({
          company_id,
          invoice_id,
          reminder_level,
          reminder_type: 'email',
          is_manual,
          recipient_email: invoice.customers?.email,
          subject: emailSubject,
          body: emailBody,
          status: 'pending',
        })
        .select()
        .single();

      // Envoyer l'email via la fonction send-email
      try {
        const emailResponse = await fetch(`${Deno.env.get('SUPABASE_URL')}/functions/v1/send-email`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${Deno.env.get('SUPABASE_ANON_KEY')}`,
          },
          body: JSON.stringify({
            companyId: company_id,
            to: invoice.customers?.email,
            subject: emailSubject,
            content: emailBody,
            html: emailBody.replace(/\n/g, '<br>'),
            source: 'integration',
          }),
        });

        const emailResult = await emailResponse.json();

        // Mettre à jour le statut
        await supabaseClient
          .from('invoice_reminders')
          .update({
            status: emailResult.success ? 'sent' : 'failed',
            error_message: emailResult.error || null,
            sent_at: new Date().toISOString(),
          })
          .eq('id', emailReminder.id);

        results.email = emailResult;
      } catch (error) {
        await supabaseClient
          .from('invoice_reminders')
          .update({
            status: 'failed',
            error_message: error instanceof Error ? error.message : 'Erreur inconnue',
          })
          .eq('id', emailReminder.id);

        results.email = { error: error instanceof Error ? error.message : 'Erreur inconnue' };
      }
    }

    // Envoyer le SMS si demandé
    if ((reminder_type === 'sms' || reminder_type === 'both') && settings.sms_reminders_enabled) {
      let smsMessage = settings.sms_template;

      // Remplacer les variables
      Object.entries(variables).forEach(([key, value]) => {
        smsMessage = smsMessage.replace(new RegExp(key, 'g'), value);
      });

      // Créer l'enregistrement de relance pour le SMS
      const { data: smsReminder } = await supabaseClient
        .from('invoice_reminders')
        .insert({
          company_id,
          invoice_id,
          reminder_level,
          reminder_type: 'sms',
          is_manual,
          recipient_phone: invoice.customers?.mobile,
          body: smsMessage,
          status: 'pending',
        })
        .select()
        .single();

      // Envoyer le SMS via la fonction send-invoice-sms
      try {
        const smsResponse = await fetch(`${Deno.env.get('SUPABASE_URL')}/functions/v1/send-invoice-sms`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': req.headers.get('Authorization') || '',
          },
          body: JSON.stringify({
            company_id,
            to: invoice.customers?.mobile,
            message: smsMessage,
          }),
        });

        const smsResult = await smsResponse.json();

        // Mettre à jour le statut
        await supabaseClient
          .from('invoice_reminders')
          .update({
            status: smsResult.success ? 'sent' : 'failed',
            error_message: smsResult.error || null,
            sent_at: new Date().toISOString(),
          })
          .eq('id', smsReminder.id);

        results.sms = smsResult;
      } catch (error) {
        await supabaseClient
          .from('invoice_reminders')
          .update({
            status: 'failed',
            error_message: error instanceof Error ? error.message : 'Erreur inconnue',
          })
          .eq('id', smsReminder.id);

        results.sms = { error: error instanceof Error ? error.message : 'Erreur inconnue' };
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Relance envoyée avec succès',
        results,
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({
        error: error instanceof Error ? error.message : 'Erreur serveur',
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
