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

    let pay_id: string | null = null;

    if (req.method === 'POST') {
      const body = await req.json();
      pay_id = body.pay_id;
    } else {
      const url = new URL(req.url);
      pay_id = url.searchParams.get('pay_id');
    }

    if (!pay_id) {
      return new Response(
        JSON.stringify({ error: 'Missing pay_id parameter' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    let statusData: any = {};
    let apiError = null;
    let license_key = null;
    let base_url = 'https://portal.lengopay.com';
    let website_id = null;
    let api_version = 'v1';

    const { data: paymentLinkCheck } = await supabase
      .from('invoice_payment_links')
      .select('company_id')
      .eq('pay_id', pay_id)
      .maybeSingle();

    if (paymentLinkCheck) {
      const { data: settings } = await supabase
        .from('payment_settings')
        .select('*')
        .eq('company_id', paymentLinkCheck.company_id)
        .maybeSingle();

      if (settings && settings.lengo_pay_enabled) {
        license_key = settings.lengo_pay_license_key;
        website_id = settings.lengo_pay_website_id;
        api_version = 'v1';
      }
    } else {
      const { data: lengoSettings } = await supabase
        .from('lengo_pay_settings')
        .select('*')
        .maybeSingle();

      if (lengoSettings && lengoSettings.enabled) {
        license_key = lengoSettings.license_key;
        base_url = lengoSettings.base_url || base_url;
        website_id = lengoSettings.site_id;
        api_version = 'v2';
      }
    }

    if (license_key && website_id) {
      try {
        const authHeader = `Basic ${license_key}`;
        const statusResponse = await fetch(`${base_url}/api/${api_version}/transaction/status`, {
          method: 'POST',
          headers: {
            'Authorization': authHeader,
            'Accept': 'application/json',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            pay_id,
            websiteid: website_id,
          }),
        });

        if (statusResponse.ok) {
          statusData = await statusResponse.json();
        } else {
          apiError = `API returned ${statusResponse.status}`;
        }
      } catch (error: any) {
        apiError = error.message;
      }
    } else {
      apiError = 'Payment gateway not configured';
    }

    const { data: paymentLink } = await supabase
      .from('invoice_payment_links')
      .select(`
        *,
        invoice:invoices(
          id,
          invoice_number,
          total_amount,
          amount_due,
          status,
          currency
        )
      `)
      .eq('pay_id', pay_id)
      .maybeSingle();

    if (paymentLink) {
      const apiStatus = statusData.status?.toLowerCase();
      let linkStatus = paymentLink.status;

      if ((apiStatus === 'completed' || apiStatus === 'success' || apiStatus === 'paid') && linkStatus === 'pending') {
        linkStatus = 'success';

        await supabase
          .from('invoice_payment_links')
          .update({
            status: 'success',
            paid_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          })
          .eq('pay_id', pay_id);

        const { data: existingPayment } = await supabase
          .from('payments')
          .select('id')
          .eq('payment_reference', pay_id)
          .maybeSingle();

        if (!existingPayment) {
          await supabase
            .from('payments')
            .insert({
              company_id: paymentLink.company_id,
              invoice_id: paymentLink.invoice_id,
              amount: paymentLink.amount,
              currency: paymentLink.currency,
              payment_method: 'lengo_pay',
              payment_reference: pay_id,
              payment_date: new Date().toISOString().split('T')[0],
              status: 'completed',
              notes: `Payment via Lengo Pay - Status verified`,
            });
        }

        const { data: payments } = await supabase
          .from('payments')
          .select('amount')
          .eq('invoice_id', paymentLink.invoice_id)
          .eq('status', 'completed');

        const totalPaid = payments?.reduce((sum, p) => sum + parseFloat(p.amount.toString()), 0) || 0;
        const totalAmount = parseFloat(paymentLink.invoice.total_amount.toString());
        const amountDue = totalAmount - totalPaid;

        await supabase
          .from('invoices')
          .update({
            status: totalPaid >= totalAmount ? 'paid' : 'partially_paid',
            amount_paid: totalPaid,
            amount_due: amountDue > 0 ? amountDue : 0,
            payment_date: totalPaid >= totalAmount ? new Date().toISOString().split('T')[0] : null,
            updated_at: new Date().toISOString()
          })
          .eq('id', paymentLink.invoice_id);
      } else if ((apiStatus === 'failed' || apiStatus === 'cancelled') && linkStatus === 'pending') {
        linkStatus = 'failed';

        await supabase
          .from('invoice_payment_links')
          .update({
            status: 'failed',
            updated_at: new Date().toISOString(),
          })
          .eq('pay_id', pay_id);
      }

      return new Response(
        JSON.stringify({
          pay_id,
          type: 'invoice',
          status: statusData.status || linkStatus,
          payment_link_status: linkStatus,
          invoice: paymentLink.invoice,
          message: statusData.message || 'Payment status retrieved',
          details: statusData,
        }),
        {
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const { data: networkPackPayment } = await supabase
      .from('network_pack_payments')
      .select('*')
      .eq('transaction_id', pay_id)
      .maybeSingle();

    if (networkPackPayment) {
      let packDbStatus = networkPackPayment.status;
      const apiStatus = statusData.status?.toLowerCase();

      if ((apiStatus === 'completed' || apiStatus === 'success' || apiStatus === 'paid') && packDbStatus === 'pending') {
        await supabase
          .from('network_pack_payments')
          .update({
            status: 'completed',
            updated_at: new Date().toISOString()
          })
          .eq('transaction_id', pay_id);

        // Activate the network pack subscription
        const startDate = new Date();
        const endDate = new Date();

        if (networkPackPayment.billing_cycle === 'monthly') {
          endDate.setMonth(endDate.getMonth() + 1);
        } else {
          endDate.setFullYear(endDate.getFullYear() + 1);
        }

        // Check if already subscribed
        const { data: existingSub } = await supabase
          .from('network_pack_subscriptions')
          .select('*')
          .eq('company_id', networkPackPayment.company_id)
          .eq('pack_id', networkPackPayment.pack_id)
          .eq('is_active', true)
          .maybeSingle();

        if (!existingSub) {
          await supabase
            .from('network_pack_subscriptions')
            .insert({
              company_id: networkPackPayment.company_id,
              pack_id: networkPackPayment.pack_id,
              start_date: startDate.toISOString(),
              end_date: endDate.toISOString(),
              is_active: true,
              billing_cycle: networkPackPayment.billing_cycle,
              amount: networkPackPayment.amount,
            });
        }

        packDbStatus = 'completed';
      } else if ((apiStatus === 'failed' || apiStatus === 'cancelled') && packDbStatus === 'pending') {
        await supabase
          .from('network_pack_payments')
          .update({
            status: 'failed',
            updated_at: new Date().toISOString()
          })
          .eq('transaction_id', pay_id);

        packDbStatus = 'failed';
      }

      return new Response(
        JSON.stringify({
          pay_id,
          type: 'network_pack',
          status: statusData.status || packDbStatus,
          payment_status: packDbStatus,
          pack_id: networkPackPayment.pack_id,
          message: statusData.message || 'Payment status retrieved',
          details: statusData,
        }),
        {
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const { data: aiTokenPayment } = await supabase
      .from('ai_token_payments')
      .select('*')
      .eq('transaction_id', pay_id)
      .maybeSingle();

    if (aiTokenPayment) {
      let tokenDbStatus = aiTokenPayment.status;
      const apiStatus = statusData.status?.toLowerCase();

      if ((apiStatus === 'completed' || apiStatus === 'success' || apiStatus === 'paid') && tokenDbStatus === 'pending') {
        await supabase
          .from('ai_token_payments')
          .update({ status: 'completed' })
          .eq('transaction_id', pay_id);

        await supabase
          .from('ai_token_purchases')
          .update({ status: 'completed' })
          .eq('payment_reference', pay_id);

        const { data: balance } = await supabase
          .from('ai_tokens_balance')
          .select('tokens_balance, total_purchased')
          .eq('company_id', aiTokenPayment.company_id)
          .maybeSingle();

        if (balance) {
          await supabase
            .from('ai_tokens_balance')
            .update({
              tokens_balance: balance.tokens_balance + aiTokenPayment.tokens_amount,
              total_purchased: balance.total_purchased + aiTokenPayment.tokens_amount,
              updated_at: new Date().toISOString(),
            })
            .eq('company_id', aiTokenPayment.company_id);
        } else {
          await supabase
            .from('ai_tokens_balance')
            .insert({
              company_id: aiTokenPayment.company_id,
              tokens_balance: aiTokenPayment.tokens_amount + 100,
              total_purchased: aiTokenPayment.tokens_amount,
              total_used: 0,
            });
        }

        tokenDbStatus = 'completed';
      } else if ((apiStatus === 'failed' || apiStatus === 'cancelled') && tokenDbStatus === 'pending') {
        await supabase
          .from('ai_token_payments')
          .update({ status: 'failed' })
          .eq('transaction_id', pay_id);

        await supabase
          .from('ai_token_purchases')
          .update({ status: 'failed' })
          .eq('payment_reference', pay_id);

        tokenDbStatus = 'failed';
      }

      return new Response(
        JSON.stringify({
          pay_id,
          type: 'ai_token',
          status: statusData.status || tokenDbStatus,
          payment_status: tokenDbStatus,
          pack_id: aiTokenPayment.pack_id,
          tokens_amount: aiTokenPayment.tokens_amount,
          message: statusData.message || 'Payment status retrieved',
          details: statusData,
        }),
        {
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const { data: subscriptionPayment } = await supabase
      .from('subscription_payments')
      .select('*, company_subscriptions(status, plan_id, billing_cycle, end_date)')
      .eq('transaction_id', pay_id)
      .maybeSingle();

    if (subscriptionPayment) {
      let dbStatus = subscriptionPayment.status;
      let subscriptionStatus = subscriptionPayment.company_subscriptions?.status || 'pending';

      const apiStatus = statusData.status?.toLowerCase();
      if ((apiStatus === 'completed' || apiStatus === 'success' || apiStatus === 'paid') && dbStatus === 'pending') {
        await supabase
          .from('subscription_payments')
          .update({ status: 'completed' })
          .eq('transaction_id', pay_id);

        const isUpgrade = subscriptionPayment.notes?.startsWith('UPGRADE:');

        if (isUpgrade) {
          const noteParts = subscriptionPayment.notes.split('|')[0];
          const newPlanId = noteParts.split(':')[1];

          if (newPlanId) {
            await supabase
              .from('company_subscriptions')
              .update({
                plan_id: newPlanId,
                status: 'active',
                price: subscriptionPayment.amount,
              })
              .eq('id', subscriptionPayment.subscription_id);
          }
        } else {
          await supabase
            .from('company_subscriptions')
            .update({ status: 'active' })
            .eq('id', subscriptionPayment.subscription_id);
        }

        dbStatus = 'completed';
        subscriptionStatus = 'active';
      }

      return new Response(
        JSON.stringify({
          pay_id,
          type: 'subscription',
          status: statusData.status || dbStatus,
          payment_status: dbStatus,
          subscription_status: subscriptionStatus,
          subscription_id: subscriptionPayment.subscription_id,
          message: statusData.message || 'Payment status retrieved',
          details: statusData,
        }),
        {
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    return new Response(
      JSON.stringify({
        pay_id,
        type: 'unknown',
        status: statusData.status || 'not_found',
        payment_status: 'not_found',
        message: 'Payment not found in any table',
        details: statusData,
      }),
      {
        status: 404,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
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
