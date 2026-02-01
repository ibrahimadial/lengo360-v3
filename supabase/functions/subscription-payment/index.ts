import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'jsr:@supabase/supabase-js@2';
import { getCorsHeaders, handleCorsOptions } from '../_shared/corsConfig.ts';

interface SubscriptionPaymentRequest {
  company_id: string;
  plan_id: string;
  billing_cycle: 'monthly' | 'yearly';
  channel: string;
  phone_number?: string;
  customer_email?: string;
  customer_identifier?: string;
  type_account?: string;
  subscription_id?: string;
  amount?: number;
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

    const body: SubscriptionPaymentRequest = await req.json();

    const {
      company_id,
      plan_id,
      billing_cycle,
      channel,
      phone_number,
      customer_email,
      customer_identifier,
      subscription_id,
      amount: customAmount
    } = body;

    if (!company_id || !plan_id || !billing_cycle || !channel) {
      return new Response(
        JSON.stringify({
          error: 'Missing required fields: company_id, plan_id, billing_cycle, channel'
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


    const { data: plan, error: planError } = await supabase
      .from('subscription_plans')
      .select('*')
      .eq('id', plan_id)
      .single();

    if (planError || !plan) {
      return new Response(
        JSON.stringify({ error: 'Plan not found' }),
        {
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const amount = customAmount || (billing_cycle === 'monthly' ? plan.price_monthly : plan.price_yearly);
    const isUpgrade = !!subscription_id;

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

    let subscription;

    if (isUpgrade) {
      const { data: existingSub, error: subError } = await supabase
        .from('company_subscriptions')
        .select('*')
        .eq('id', subscription_id)
        .single();

      if (subError || !existingSub) {
        return new Response(
          JSON.stringify({ error: 'Subscription not found' }),
          {
            status: 404,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }

      subscription = existingSub;
    } else {
      const { data: existingPendingSub } = await supabase
        .from('company_subscriptions')
        .select('*')
        .eq('company_id', company_id)
        .eq('plan_id', plan_id)
        .eq('status', 'pending')
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (existingPendingSub) {
        subscription = existingPendingSub;
      } else {
        const startDate = new Date().toISOString().split('T')[0];
        const endDate = new Date(
          Date.now() + (billing_cycle === 'monthly' ? 30 : 365) * 24 * 60 * 60 * 1000
        ).toISOString().split('T')[0];

        const { data: newSub, error: subscriptionError } = await supabase
          .from('company_subscriptions')
          .insert({
            company_id,
            plan_id,
            status: 'pending',
            billing_cycle,
            price: amount,
            start_date: startDate,
            end_date: endDate,
          })
          .select()
          .single();

        if (subscriptionError) {
          return new Response(
            JSON.stringify({ error: 'Failed to create subscription', details: subscriptionError.message }),
            {
              status: 500,
              headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            }
          );
        }

        subscription = newSub;
      }
    }

    const authHeader = `Basic ${license_key}`;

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

    const lengoResponse = await fetch(`${base_url}/api/v2/payments`, {
      method: 'POST',
      headers: {
        'Authorization': authHeader,
        'Accept': 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(paymentPayload),
    });

    const lengoData = await lengoResponse.json();

    if (lengoResponse.ok && lengoData.pay_id) {
      // Vérifier si un paiement existe déjà pour cet abonnement avec ce pay_id
      const { data: existingPayment } = await supabase
        .from('subscription_payments')
        .select('id')
        .eq('subscription_id', subscription.id)
        .eq('transaction_id', lengoData.pay_id)
        .maybeSingle();

      // Ne créer le paiement que s'il n'existe pas déjà
      if (!existingPayment) {
        await supabase
          .from('subscription_payments')
          .insert({
            subscription_id: subscription.id,
            company_id,
            amount,
            currency,
            payment_method: channel === 'card' ? 'card' : 'mobile_money',
            transaction_id: lengoData.pay_id,
            status: 'pending',
            notes: isUpgrade ? `UPGRADE:${plan_id}` : null,
          });
      } else {
      }

      const responseData: any = {
        success: true,
        subscription_id: subscription.id,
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
      if (!isUpgrade) {
        await supabase
          .from('company_subscriptions')
          .update({ status: 'failed' })
          .eq('id', subscription.id);
      }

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
