import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'npm:@supabase/supabase-js@2.57.4';
import { getCorsHeaders, handleCorsOptions } from '../_shared/corsConfig.ts';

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


    const { data: smsSettings } = await supabaseAdmin
      .from('sms_settings')
      .select('api_key, sender_name, api_url')
      .eq('enabled', true)
      .single();

    if (!smsSettings?.api_key) {
      return new Response(
        JSON.stringify({ error: 'API key not found' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const testPhone = '224626303913';
    const smsPayload = {
      recipient: testPhone,
      sender_id: smsSettings.sender_name || 'Lengo360',
      type: 'plain',
      message: 'Test from platform campaign',
    };

    const response = await fetch('https://app.lengosms.com/api/v3/sms/send', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${smsSettings.api_key}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(smsPayload),
    });

    const responseText = await response.text();

    let result;
    try {
      result = JSON.parse(responseText);
    } catch (e) {
      result = { error: 'Invalid JSON response', raw: responseText };
    }

    return new Response(
      JSON.stringify({
        success: true,
        test_phone: testPhone,
        api_status: response.status,
        api_response: result,
        settings: {
          sender_name: smsSettings.sender_name,
          api_url: smsSettings.api_url
        }
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({
        error: error instanceof Error ? error.message : 'Unknown error',
        stack: error instanceof Error ? error.stack : undefined
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
