import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'npm:@supabase/supabase-js@2.57.4';
import { getCorsHeaders, handleCorsOptions } from '../_shared/corsConfig.ts';

interface SMSRequest {
  campaign_id: string;
  recipients: Array<{
    phone: string;
    customer_id?: string;
  }>;
}

interface LengoApiCredentials {
  api_key: string;
  sender_id?: string;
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
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      {
        global: {
          headers: { Authorization: req.headers.get('Authorization')! },
        },
      }
    );

    const {
      data: { user },
    } = await supabaseClient.auth.getUser();

    if (!user) {
      return new Response(
        JSON.stringify({ status: 'error', message: 'Non authentifié' }),
        {
          status: 401,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const { campaign_id, recipients }: SMSRequest = await req.json();

    if (!campaign_id || !recipients || recipients.length === 0) {
      return new Response(
        JSON.stringify({ status: 'error', message: 'Données invalides' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const { data: profile } = await supabaseClient
      .from('profiles')
      .select('company_id')
      .eq('id', user.id)
      .single();

    if (!profile?.company_id) {
      return new Response(
        JSON.stringify({ status: 'error', message: 'Entreprise non trouvée' }),
        {
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const { data: campaign } = await supabaseClient
      .from('promotion_campaigns')
      .select('*')
      .eq('id', campaign_id)
      .eq('company_id', profile.company_id)
      .single();

    if (!campaign) {
      return new Response(
        JSON.stringify({ status: 'error', message: 'Campagne non trouvée' }),
        {
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const { data: credentials } = await supabaseClient
      .from('api_credentials')
      .select('credentials')
      .eq('company_id', profile.company_id)
      .eq('service', 'lengo_sms')
      .eq('is_active', true)
      .single();

    if (!credentials) {
      return new Response(
        JSON.stringify({
          status: 'error',
          message: 'Identifiants API Lengo SMS non configurés',
        }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const apiCreds: LengoApiCredentials = {
      api_key: credentials.credentials?.api_key,
      sender_id: credentials.credentials?.sender_id
    };

    if (!apiCreds.api_key) {
      return new Response(
        JSON.stringify({
          status: 'error',
          message: 'Clé API Lengo SMS manquante',
        }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const results = [];
    let successCount = 0;
    let failCount = 0;

    for (const recipient of recipients) {
      try {
        const recipientRecord = {
          campaign_id,
          customer_id: recipient.customer_id || null,
          phone: recipient.phone,
          status: 'pending',
        };

        const { data: recipientData } = await supabaseClient
          .from('campaign_recipients')
          .insert([recipientRecord])
          .select()
          .single();

        let phoneNumber = recipient.phone;

        if (!phoneNumber.startsWith('+')) {
          const { data: company } = await supabaseClient
            .from('companies')
            .select('country')
            .eq('id', profile.company_id)
            .maybeSingle();

          if (company?.country) {
            const { data: countryData } = await supabaseClient
              .from('active_countries')
              .select('country_code')
              .eq('country_name', company.country)
              .maybeSingle();

            if (countryData?.country_code) {
              phoneNumber = `${countryData.country_code}${phoneNumber}`;
            } else {
              phoneNumber = `+224${phoneNumber}`;
            }
          } else {
            phoneNumber = `+224${phoneNumber}`;
          }
        }

        const formattedNumber = phoneNumber.startsWith('+') ? phoneNumber.substring(1) : phoneNumber;

        const smsPayload = {
          recipient: formattedNumber,
          sender_id: apiCreds.sender_id || 'Lengo360',
          type: 'plain',
          message: campaign.content,
        };

        const response = await fetch('https://app.lengosms.com/api/v3/sms/send', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${apiCreds.api_key}`,
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify(smsPayload),
        });

        const result = await response.json();

        if (result.status === 'success') {
          successCount++;

          if (recipientData) {
            await supabaseClient
              .from('campaign_recipients')
              .update({
                status: 'sent',
                sent_at: new Date().toISOString(),
              })
              .eq('id', recipientData.id);
          }

          results.push({
            phone: recipient.phone,
            status: 'success',
            message: 'SMS envoyé avec succès',
          });
        } else {
          failCount++;

          if (recipientData) {
            await supabaseClient
              .from('campaign_recipients')
              .update({
                status: 'failed',
                error_message: result.message || 'Erreur inconnue',
              })
              .eq('id', recipientData.id);
          }

          results.push({
            phone: recipient.phone,
            status: 'error',
            message: result.message || 'Erreur lors de l\'envoi',
          });
        }
      } catch (error) {
        failCount++;
        results.push({
          phone: recipient.phone,
          status: 'error',
          message: error instanceof Error ? error.message : 'Erreur inconnue',
        });
      }
    }

    await supabaseClient
      .from('promotion_campaigns')
      .update({
        status: 'sent',
        sent_at: new Date().toISOString(),
        total_recipients: recipients.length,
        successful_sends: successCount,
        failed_sends: failCount,
      })
      .eq('id', campaign_id);

    await supabaseClient.from('api_credentials').update({
      updated_at: new Date().toISOString(),
    }).eq('company_id', profile.company_id).eq('service', 'lengo_sms');

    return new Response(
      JSON.stringify({
        status: 'success',
        data: {
          total: recipients.length,
          success: successCount,
          failed: failCount,
          results,
        },
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({
        status: 'error',
        message: error instanceof Error ? error.message : 'Erreur serveur',
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});