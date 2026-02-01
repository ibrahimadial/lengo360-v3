import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'jsr:@supabase/supabase-js@2';
import { getCorsHeaders, handleCorsOptions } from '../_shared/corsConfig.ts';

interface TokenPaymentRequest {
  company_id: string;
  pack_id: string;
  tokens_amount: number;
  channel: string;
  phone_number?: string;
  customer_email?: string;
  customer_identifier?: string;
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get('origin');
  const corsHeaders = getCorsHeaders(origin);

  if (req.method === 'OPTIONS') {
    return handleCorsOptions(req);
  }

  try {
    // Accept both Authorization and apikey headers
    const authHeader = req.headers.get('Authorization');
    const apikeyHeader = req.headers.get('apikey');

    console.log('[lengo-pay-payment] Headers check:', {
      hasAuth: !!authHeader,
      hasApikey: !!apikeyHeader,
      origin: req.headers.get('origin')
    });

    if (!authHeader) {
      return new Response(
        JSON.stringify({
          error: 'Missing authorization header',
          debug: 'Authorization header is required'
        }),
        {
          status: 401,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')!;

    // Create client with both auth header and apikey
    const supabaseClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: {
        headers: {
          Authorization: authHeader,
          apikey: apikeyHeader || supabaseAnonKey
        },
      },
    });

    const { data: { user }, error: authError } = await supabaseClient.auth.getUser();
    console.log('[lengo-pay-payment] Auth result:', {
      hasUser: !!user,
      userId: user?.id,
      errorMsg: authError?.message
    });

    if (authError || !user) {
      return new Response(
        JSON.stringify({
          error: 'Unauthorized - Invalid or expired token',
          debug: authError?.message || 'No user found',
          details: 'Please ensure you are logged in and try again'
        }),
        {
          status: 401,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const body: TokenPaymentRequest = await req.json();

    const {
      company_id,
      pack_id,
      tokens_amount,
      channel,
      phone_number,
      customer_email,
      customer_identifier,
    } = body;

    if (!company_id || !pack_id || !tokens_amount || !channel) {
      return new Response(
        JSON.stringify({
          error: 'Missing required fields: company_id, pack_id, tokens_amount, channel'
        }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const { data: company } = await supabase
      .from('companies')
      .select('country, currency')
      .eq('id', company_id)
      .single();

    const currency = company?.currency || 'GNF';

    let type_account: string;

    if (channel === 'card') {
      type_account = 'lp-card-gn';
    } else if (channel === 'om' || channel === 'momo' || channel === 'mobile') {
      if (!phone_number) {
        return new Response(
          JSON.stringify({
            error: 'Phone number is required for Mobile Money payments'
          }),
          {
            status: 400,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }

      if (channel === 'om') {
        type_account = 'lp-om-gn';
      } else if (channel === 'momo') {
        type_account = 'lp-momo-gn';
      } else {
        const prefix = phone_number.substring(0, 3);
        if (['620', '621', '622', '623'].includes(prefix)) {
          type_account = 'lp-om-gn';
        } else if (['660', '661', '662', '663', '664'].includes(prefix)) {
          type_account = 'lp-momo-gn';
        } else {
          type_account = 'lp-momo-gn';
        }
      }
    } else {
      return new Response(
        JSON.stringify({
          error: 'Invalid channel. Must be: card, om, momo, or mobile'
        }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const { data: pack, error: packError } = await supabase
      .from('ai_token_packs')
      .select('*')
      .eq('id', pack_id)
      .single();

    if (packError || !pack) {
      return new Response(
        JSON.stringify({ error: 'Token pack not found' }),
        {
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const amount = pack.price;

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

    const authHeaderLengo = `Basic ${license_key}`;

    console.log('[lengo-pay-payment] Lengo settings:', {
      hasLicenseKey: !!license_key,
      licenseKeyLength: license_key?.length,
      hasSiteId: !!site_id,
      siteId: site_id,
      baseUrl: base_url,
      currency: currency,
      amount: amount
    });

    const paymentPayload: any = {
      amount: amount.toString(),
      currency: currency,
      websiteid: site_id,
      type_account: type_account,
      callback_url: callback_url || `${supabaseUrl}/functions/v1/lengo-pay-webhook`,
    };

    if (channel === 'card') {
      if (customer_email) {
        paymentPayload.customer_email = customer_email;
      }
      if (customer_identifier) {
        paymentPayload.customer_identifier = customer_identifier;
      }
    } else if (phone_number) {
      paymentPayload.account = phone_number;
    }

    console.log('[lengo-pay-payment] Calling Lengo API:', {
      url: `${base_url}/api/v2/payments`,
      payload: paymentPayload,
      authHeaderPresent: !!authHeaderLengo
    });

    const lengoResponse = await fetch(`${base_url}/api/v2/payments`, {
      method: 'POST',
      headers: {
        'Authorization': authHeaderLengo,
        'Accept': 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(paymentPayload),
    });

    const lengoData = await lengoResponse.json();

    console.log('[lengo-pay-payment] Lengo API response:', {
      status: lengoResponse.status,
      statusText: lengoResponse.statusText,
      data: lengoData
    });

    if (lengoResponse.ok && lengoData.pay_id) {
      const { data: existingPurchase } = await supabase
        .from('ai_token_purchases')
        .select('id')
        .eq('company_id', company_id)
        .eq('payment_reference', lengoData.pay_id)
        .maybeSingle();

      if (!existingPurchase) {
        await supabase
          .from('ai_token_purchases')
          .insert({
            company_id,
            pack_id,
            tokens_amount,
            price_paid: amount,
            currency: currency,
            payment_method: channel === 'card' ? 'card' : 'mobile_money',
            payment_reference: lengoData.pay_id,
            status: 'pending',
          });
      }

      const { data: existingPayment } = await supabase
        .from('ai_token_payments')
        .select('id')
        .eq('transaction_id', lengoData.pay_id)
        .maybeSingle();

      if (!existingPayment) {
        console.log('[lengo-pay-payment] Inserting into ai_token_payments:', {
          company_id,
          pack_id,
          tokens_amount,
          amount,
          currency,
          transaction_id: lengoData.pay_id,
        });

        const { data: insertedPayment, error: insertError } = await supabase
          .from('ai_token_payments')
          .insert({
            company_id,
            pack_id,
            tokens_amount,
            amount: amount,
            currency: currency,
            payment_method: channel === 'card' ? 'card' : 'mobile_money',
            transaction_id: lengoData.pay_id,
            status: 'pending',
          })
          .select()
          .single();

        if (insertError) {
          console.error('[lengo-pay-payment] Error inserting payment:', insertError);
        } else {
          console.log('[lengo-pay-payment] Payment inserted successfully:', insertedPayment);
        }
      } else {
        console.log('[lengo-pay-payment] Payment already exists:', existingPayment);
      }

      const responseData: any = {
        success: true,
        pay_id: lengoData.pay_id,
        message: lengoData.message || 'Payment initiated successfully',
        payment_method: channel === 'card' ? 'card' : 'mobile_money',
      };

      if (channel === 'card' && lengoData.pay_url) {
        responseData.redirect_url = lengoData.pay_url;
        responseData.pay_url = lengoData.pay_url;
      }

      return new Response(
        JSON.stringify(responseData),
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
