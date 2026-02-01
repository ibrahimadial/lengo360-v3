import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'npm:@supabase/supabase-js@2.57.4';
import { getCorsHeaders, handleCorsOptions } from '../_shared/corsConfig.ts';

interface CampaignRequest {
  campaign_id: string;
  campaign_type: 'sms' | 'email';
  recipients: Array<{
    company_id: string;
    phone?: string;
    email?: string;
  }>;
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

    const { campaign_id, campaign_type, recipients }: CampaignRequest = await req.json();

    if (!campaign_id || !campaign_type || !recipients || recipients.length === 0) {
      return new Response(
        JSON.stringify({ status: 'error', message: 'Donn\u00e9es invalides' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const { data: campaign } = await supabaseAdmin
      .from('platform_communication_campaigns')
      .select('*')
      .eq('id', campaign_id)
      .single();

    if (!campaign) {
      return new Response(
        JSON.stringify({ status: 'error', message: 'Campagne non trouv\u00e9e' }),
        {
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    let successCount = 0;
    let failCount = 0;
    const results = [];

    if (campaign_type === 'sms') {
      const { data: smsSettings } = await supabaseAdmin
        .from('sms_settings')
        .select('api_key, sender_name, enabled')
        .eq('enabled', true)
        .single();

      if (!smsSettings?.api_key) {
        return new Response(
          JSON.stringify({
            status: 'error',
            message: 'API Lengo SMS non configur\u00e9e',
          }),
          {
            status: 400,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }

      const senderName = smsSettings.sender_name || 'Lengo360';

      for (const recipient of recipients) {
        try {
          if (!recipient.phone) {
            failCount++;
            results.push({
              company_id: recipient.company_id,
              status: 'error',
              message: 'Num\u00e9ro de t\u00e9l\u00e9phone manquant',
            });
            continue;
          }

          const recipientRecord = {
            campaign_id,
            company_id: recipient.company_id,
            recipient_phone: recipient.phone,
            status: 'pending',
          };

          const { data: recipientData, error: insertError } = await supabaseAdmin
            .from('platform_campaign_recipients')
            .insert([recipientRecord])
            .select()
            .single();

          if (insertError) {
            failCount++;
            results.push({
              company_id: recipient.company_id,
              phone: recipient.phone,
              status: 'error',
              message: `Erreur DB: ${insertError.message}`,
            });
            continue;
          }

          const phoneNumber = recipient.phone.startsWith('+')
            ? recipient.phone.substring(1)
            : recipient.phone;

          const smsPayload = {
            recipient: phoneNumber,
            sender_id: senderName,
            type: 'plain',
            message: campaign.message,
          };


          const response = await fetch('https://app.lengosms.com/api/v3/sms/send', {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${smsSettings.api_key}`,
              'Content-Type': 'application/json',
              Accept: 'application/json',
            },
            body: JSON.stringify(smsPayload),
          });

          const responseText = await response.text();

          let result;
          try {
            result = JSON.parse(responseText);
          } catch (e) {
            result = { status: 'error', message: `Invalid API response: ${responseText}` };
          }

          if (result.status === 'success') {
            successCount++;

            if (recipientData) {
              await supabaseAdmin
                .from('platform_campaign_recipients')
                .update({
                  status: 'sent',
                  sent_at: new Date().toISOString(),
                })
                .eq('id', recipientData.id);
            }

            results.push({
              company_id: recipient.company_id,
              phone: recipient.phone,
              status: 'success',
              message: 'SMS envoy\u00e9 avec succ\u00e8s',
            });
          } else {
            failCount++;

            if (recipientData) {
              await supabaseAdmin
                .from('platform_campaign_recipients')
                .update({
                  status: 'failed',
                  error_message: result.message || 'Erreur inconnue',
                })
                .eq('id', recipientData.id);
            }

            results.push({
              company_id: recipient.company_id,
              phone: recipient.phone,
              status: 'error',
              message: result.message || 'Erreur lors de l\'envoi',
            });
          }
        } catch (error) {
          failCount++;
          results.push({
            company_id: recipient.company_id,
            status: 'error',
            message: error instanceof Error ? error.message : 'Erreur inconnue',
          });
        }
      }
    } else {
      for (const recipient of recipients) {
        try {
          if (!recipient.email) {
            failCount++;
            results.push({
              company_id: recipient.company_id,
              status: 'error',
              message: 'Email manquant',
            });
            continue;
          }

          const recipientRecord = {
            campaign_id,
            company_id: recipient.company_id,
            recipient_email: recipient.email,
            status: 'sent',
            sent_at: new Date().toISOString(),
          };

          await supabaseAdmin
            .from('platform_campaign_recipients')
            .insert([recipientRecord]);

          successCount++;
          results.push({
            company_id: recipient.company_id,
            email: recipient.email,
            status: 'success',
            message: 'Email enregistr\u00e9 (envoi \u00e0 impl\u00e9menter)',
          });
        } catch (error) {
          failCount++;
          results.push({
            company_id: recipient.company_id,
            status: 'error',
            message: error instanceof Error ? error.message : 'Erreur inconnue',
          });
        }
      }
    }

    await supabaseAdmin
      .from('platform_communication_campaigns')
      .update({
        status: 'completed',
        sent_at: new Date().toISOString(),
        sent_count: successCount,
        failed_count: failCount,
      })
      .eq('id', campaign_id);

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
