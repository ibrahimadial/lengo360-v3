import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'npm:@supabase/supabase-js@2.57.4';
import { getCorsHeaders, handleCorsOptions } from '../_shared/corsConfig.ts';

interface QuickSMSRequest {
  phone: string;
  message: string;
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
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const { phone, message }: QuickSMSRequest = await req.json();

    if (!phone || !message) {
      return new Response(
        JSON.stringify({ status: 'error', error: 'Numéro de téléphone et message requis' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const { data: smsSettings } = await supabaseClient
      .from('sms_settings')
      .select('*')
      .maybeSingle();

    if (!smsSettings || !smsSettings.enabled) {
      return new Response(
        JSON.stringify({
          status: 'error',
          error: 'Service SMS non configuré ou désactivé',
        }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const formattedNumber = phone.startsWith('+') ? phone.substring(1) : phone;

    // Log original message
    console.log('Original message:', message);
    console.log('Message length:', message.length);

    // Test without removeAccents first
    const cleanMessage = message.trim();
    console.log('Clean message:', cleanMessage);

    const smsPayload = {
      recipient: formattedNumber,
      sender_id: smsSettings.sender_name || 'LENGO360',
      type: 'plain',
      message: cleanMessage, // Changed from removeAccents(message)
    };

    console.log('Sending SMS with payload:', JSON.stringify(smsPayload, null, 2));

    const response = await fetch(smsSettings.api_url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${smsSettings.api_key}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(smsPayload),
    });

    const responseText = await response.text();
    console.log('API Response Status:', response.status);
    console.log('API Response Body:', responseText);

    let result;
    try {
      result = JSON.parse(responseText);
    } catch (parseError) {
      console.error('Failed to parse response:', parseError);
      return new Response(
        JSON.stringify({
          status: 'error',
          error: 'Réponse invalide de l\'API SMS',
          details: responseText,
        }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    if (response.ok && result.status === 'success') {
      return new Response(
        JSON.stringify({
          status: 'success',
          message: 'SMS envoyé avec succès',
        }),
        {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    } else {
      return new Response(
        JSON.stringify({
          status: 'error',
          error: result.message || result.error || 'Erreur lors de l\'envoi du SMS',
          details: result,
        }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }
  } catch (error) {
    console.error('Exception occurred:', error);
    return new Response(
      JSON.stringify({
        status: 'error',
        error: error instanceof Error ? error.message : 'Erreur serveur',
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
