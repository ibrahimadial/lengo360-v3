import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'jsr:@supabase/supabase-js@2';
import { getCorsHeaders, handleCorsOptions } from '../_shared/corsConfig.ts';

Deno.serve(async (req: Request) => {
  const origin = req.headers.get('origin');
  const corsHeaders = getCorsHeaders(origin);

  if (req.method === 'OPTIONS') {
    return handleCorsOptions(req);
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'Authorization required' }),
        {
          status: 401,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const token = authHeader.replace('Bearer ', '');
    const { data: { user } } = await supabase.auth.getUser(token);

    if (!user) {
      return new Response(
        JSON.stringify({ error: 'Invalid token' }),
        {
          status: 401,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('company_id')
      .eq('id', user.id)
      .maybeSingle();

    if (!profile?.company_id) {
      return new Response(
        JSON.stringify({ error: 'Company not found' }),
        {
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const { data: settings } = await supabase
      .from('payment_settings')
      .select('*')
      .eq('company_id', profile.company_id)
      .maybeSingle();

    if (!settings || !settings.lengo_pay_enabled) {
      return new Response(
        JSON.stringify({
          error: 'Lengo Pay is not configured or not enabled.'
        }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const { lengo_pay_license_key: license_key, lengo_pay_website_id: website_id } = settings;

    if (!license_key || !website_id) {
      return new Response(
        JSON.stringify({ error: 'Lengo Pay configuration is incomplete' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const paymentPayload = {
      websiteid: website_id,
      amount: 1000,
      currency: 'GNF',
    };

    const testResults = [];

    const formats = [
      { name: 'Direct key', value: `Basic ${license_key}` },
      { name: 'Base64 encoded', value: `Basic ${btoa(license_key)}` },
      { name: 'Key with colon', value: `Basic ${btoa(license_key + ':')}` },
      { name: 'Decoded then Base64', value: `Basic ${btoa(atob(license_key))}` },
      { name: 'Just the key', value: license_key },
    ];

    for (const format of formats) {
      try {
        const response = await fetch('https://portal.lengopay.com/api/v1/payments', {
          method: 'POST',
          headers: {
            'Authorization': format.value,
            'Accept': 'application/json',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(paymentPayload),
        });

        const responseData = await response.json();

        testResults.push({
          format: format.name,
          status: response.status,
          success: response.ok,
          response: responseData,
        });

      } catch (error: any) {
        testResults.push({
          format: format.name,
          error: error.message,
        });
      }
    }

    return new Response(
      JSON.stringify({
        message: 'Test completed',
        results: testResults,
        recommendation: testResults.find(r => r.success)
          ? `Use format: ${testResults.find(r => r.success)?.format}`
          : 'None of the formats worked. Please verify your credentials.',
      }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error: any) {
    return new Response(
      JSON.stringify({
        error: error.message || 'Internal server error',
        details: error.toString()
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
