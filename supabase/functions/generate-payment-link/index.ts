import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'jsr:@supabase/supabase-js@2';
import { getCorsHeaders, handleCorsOptions } from '../_shared/corsConfig.ts';

interface PaymentLinkRequest {
  invoice_id: string;
  amount: number;
  currency: string;
  return_url?: string;
}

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

    const body: PaymentLinkRequest = await req.json();
    const { invoice_id, amount, currency, return_url } = body;

    if (!invoice_id || !amount || !currency) {
      return new Response(
        JSON.stringify({
          error: 'Missing required fields: invoice_id, amount, currency'
        }),
        {
          status: 400,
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
          error: 'Lengo Pay is not configured or not enabled. Please configure it in Payment Settings.'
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

    const callbackUrl = `${supabaseUrl}/functions/v1/lengo-pay-webhook`;

    // Extraire l'origine du return_url pour construire les URLs de succès et d'échec
    let originUrl = 'https://votre-domaine.com'; // Default fallback
    if (return_url) {
      try {
        const urlObj = new URL(return_url);
        originUrl = urlObj.origin;
      } catch (e) {
      }
    }

    // Construire les URLs de succès et d'échec avec les paramètres de la facture
    const successUrl = `${originUrl}/payment-callback?type=invoice&invoice_id=${invoice_id}&amount=${amount}&reference=INVOICE_${invoice_id}`;
    const failureUrl = `${originUrl}/payment-failure?type=invoice&invoice_id=${invoice_id}&amount=${amount}&reference=INVOICE_${invoice_id}`;

    const paymentPayload = {
      websiteid: website_id,
      amount: Math.round(amount),
      currency: currency.toUpperCase(),
      return_url: successUrl,
      failure_url: failureUrl,
      callback_url: callbackUrl,
    };


    const authHeaderValue = `Basic ${license_key}`;
    const response = await fetch('https://portal.lengopay.com/api/v1/payments', {
      method: 'POST',
      headers: {
        'Authorization': authHeaderValue,
        'Accept': 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(paymentPayload),
    });

    const responseData = await response.json();

    if (response.ok && responseData.status === 'Success' && responseData.payment_url) {
      await supabase
        .from('invoice_payment_links')
        .insert({
          invoice_id,
          pay_id: responseData.pay_id,
          payment_url: responseData.payment_url,
          amount,
          currency,
          status: 'pending',
          company_id: profile.company_id,
        });

      return new Response(
        JSON.stringify({
          success: true,
          pay_id: responseData.pay_id,
          payment_url: responseData.payment_url,
          message: 'Payment link generated successfully',
        }),
        {
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    } else {
      return new Response(
        JSON.stringify({
          error: 'Failed to generate payment link',
          details: responseData,
        }),
        {
          status: response.status,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }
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
