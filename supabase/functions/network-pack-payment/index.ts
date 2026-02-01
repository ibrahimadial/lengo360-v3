import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'jsr:@supabase/supabase-js@2';
import { getCorsHeaders, handleCorsOptions } from '../_shared/corsConfig.ts';

interface NetworkPackPaymentRequest {
  company_id: string;
  pack_id: string;
  billing_cycle: 'monthly' | 'yearly';
  phone_number: string;
  account: string;
  amount?: number;
  currency?: string;
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get('origin');
  const corsHeaders = getCorsHeaders(origin);

  if (req.method === 'OPTIONS') {
    return handleCorsOptions(req);
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'Missing authorization header' }),
        {
          status: 401,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    const supabaseClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: {
        headers: { Authorization: authHeader },
      },
    });

    const { data: { user }, error: authError } = await supabaseClient.auth.getUser();

    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized - Invalid or expired token' }),
        {
          status: 401,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const body: NetworkPackPaymentRequest = await req.json();
    const { company_id, pack_id, billing_cycle, phone_number, account, amount: customAmount, currency: providedCurrency } = body;

    if (!company_id || !pack_id || !billing_cycle || !phone_number || !account) {
      return new Response(
        JSON.stringify({
          error: 'Missing required fields: company_id, pack_id, billing_cycle, phone_number, account'
        }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const { data: company, error: companyError } = await supabase
      .from('companies')
      .select('currency, country')
      .eq('id', company_id)
      .single();

    if (companyError || !company) {
      return new Response(
        JSON.stringify({ error: 'Company not found' }),
        {
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const currency = providedCurrency || company.currency || 'GNF';

    const { data: pack, error: packError } = await supabase
      .from('network_packs')
      .select('*')
      .eq('id', pack_id)
      .single();

    if (packError || !pack) {
      return new Response(
        JSON.stringify({ error: 'Network pack not found' }),
        {
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const amount = customAmount || (billing_cycle === 'monthly' ? pack.price_monthly : pack.price_yearly);

    const { data: lengoSettings, error: settingsError } = await supabase
      .from('lengo_pay_settings')
      .select('*')
      .single();

    if (settingsError || !lengoSettings || !lengoSettings.enabled) {
      return new Response(
        JSON.stringify({ error: 'Payment gateway is not configured. Please contact support.' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const { license_key, site_id, base_url, callback_url } = lengoSettings;

    if (!license_key || !site_id) {
      return new Response(
        JSON.stringify({ error: 'Payment gateway configuration is incomplete. Please contact support.' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const lengoAuthHeader = `Basic ${license_key}`;

    const paymentPayload = {
      amount: amount.toString(),
      currency: currency,
      websiteid: site_id,
      type_account: account,
      account: phone_number,
      callback_url: callback_url || `${supabaseUrl}/functions/v1/lengo-pay-webhook`,
    };

    const lengoResponse = await fetch(`${base_url}/api/v2/payments`, {
      method: 'POST',
      headers: {
        'Authorization': lengoAuthHeader,
        'Accept': 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(paymentPayload),
    });

    const lengoData = await lengoResponse.json();

    if (lengoResponse.ok && lengoData.pay_id) {
      await supabase
        .from('network_pack_payments')
        .insert({
          company_id,
          pack_id,
          amount,
          payment_method: account,
          transaction_id: lengoData.pay_id,
          status: 'pending',
          billing_cycle,
          notes: `Network pack payment via Lengo Pay V2`,
        });

      return new Response(
        JSON.stringify({
          success: true,
          pack_id,
          pay_id: lengoData.pay_id,
          message: lengoData.message || 'Payment initiated successfully',
        }),
        {
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    } else {
      return new Response(
        JSON.stringify({
          error: lengoData.message || 'Payment initiation failed',
          details: lengoData,
        }),
        {
          status: lengoResponse.status,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }
  } catch (error: any) {
    return new Response(
      JSON.stringify({
        error: error.message || 'Internal server error',
        details: error.toString(),
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
