import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'jsr:@supabase/supabase-js@2';
import { getCorsHeaders, handleCorsOptions } from '../_shared/corsConfig.ts';

interface LengoPayCallback {
  pay_id: string;
  status: 'SUCCESS' | 'FAILED' | 'PENDING';
  amount: string;
  message: string;
  account: string;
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

    const body: LengoPayCallback = await req.json();
    const { pay_id, status, amount, message, account } = body;


    if (!pay_id || !status) {
      return new Response(
        JSON.stringify({ error: 'Invalid callback data' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const { data: paymentLink } = await supabase
      .from('invoice_payment_links')
      .select('*')
      .eq('pay_id', pay_id)
      .maybeSingle();

    if (paymentLink) {
      const linkStatus = status === 'SUCCESS' ? 'success' : 'failed';

      await supabase
        .from('invoice_payment_links')
        .update({
          status: linkStatus,
          paid_at: status === 'SUCCESS' ? new Date().toISOString() : null,
          updated_at: new Date().toISOString(),
        })
        .eq('pay_id', pay_id);

      if (status === 'SUCCESS') {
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
              amount: parseFloat(amount),
              payment_method: 'lengo_pay',
              payment_reference: pay_id,
              payment_date: new Date().toISOString().split('T')[0],
              status: 'completed',
              notes: `Payment via Lengo Pay: ${message}`,
            });
        }

        const { data: invoice } = await supabase
          .from('invoices')
          .select('total_amount, amount_due')
          .eq('id', paymentLink.invoice_id)
          .maybeSingle();

        if (invoice) {
          const { data: payments } = await supabase
            .from('payments')
            .select('amount')
            .eq('invoice_id', paymentLink.invoice_id)
            .eq('status', 'completed');

          const totalPaid = payments?.reduce((sum, p) => sum + parseFloat(p.amount), 0) || 0;
          const totalAmount = parseFloat(invoice.total_amount);
          const amountDue = totalAmount - totalPaid;

          await supabase
            .from('invoices')
            .update({
              status: totalPaid >= totalAmount ? 'paid' : 'partially_paid',
              amount_paid: totalPaid,
              amount_due: amountDue > 0 ? amountDue : 0
            })
            .eq('id', paymentLink.invoice_id);
        }

      } else if (status === 'FAILED') {
      }

      return new Response(
        JSON.stringify({ success: true, message: 'Payment link updated successfully' }),
        {
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const { data: payment } = await supabase
      .from('payments')
      .select('*')
      .eq('payment_reference', pay_id)
      .maybeSingle();

    if (payment) {
      const paymentStatus = status === 'SUCCESS' ? 'completed' : status === 'FAILED' ? 'failed' : 'pending';

      await supabase
        .from('payments')
        .update({
          status: paymentStatus,
          notes: `${payment.notes || ''}\nLengo Pay: ${message}`,
          updated_at: new Date().toISOString(),
        })
        .eq('id', payment.id);

      if (status === 'SUCCESS') {
        const { data: invoice } = await supabase
          .from('invoices')
          .select('total_amount, amount_due')
          .eq('id', payment.invoice_id)
          .maybeSingle();

        if (invoice) {
          const { data: payments } = await supabase
            .from('payments')
            .select('amount')
            .eq('invoice_id', payment.invoice_id)
            .eq('status', 'completed');

          const totalPaid = payments?.reduce((sum, p) => sum + parseFloat(p.amount), 0) || 0;
          const totalAmount = parseFloat(invoice.total_amount);
          const amountDue = totalAmount - totalPaid;

          await supabase
            .from('invoices')
            .update({
              status: totalPaid >= totalAmount ? 'paid' : 'partially_paid',
              amount_paid: totalPaid,
              amount_due: amountDue > 0 ? amountDue : 0
            })
            .eq('id', payment.invoice_id);
        }

      }

      return new Response(
        JSON.stringify({ success: true, message: 'Payment updated successfully' }),
        {
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const { data: subscriptionPayment } = await supabase
      .from('subscription_payments')
      .select('*')
      .eq('transaction_id', pay_id)
      .maybeSingle();

    if (subscriptionPayment) {
      const paymentStatus = status === 'SUCCESS' ? 'completed' : status === 'FAILED' ? 'failed' : 'pending';

      const isUpgrade = subscriptionPayment.notes?.startsWith('UPGRADE:');
      const upgradeNotes = isUpgrade ? subscriptionPayment.notes : null;

      await supabase
        .from('subscription_payments')
        .update({
          status: paymentStatus,
          payment_date: status === 'SUCCESS' ? new Date().toISOString() : null,
          notes: upgradeNotes ? `${upgradeNotes}|${message}` : message,
        })
        .eq('id', subscriptionPayment.id);

      if (status === 'SUCCESS') {
        if (isUpgrade && upgradeNotes) {
          const newPlanId = upgradeNotes.split(':')[1];

          await supabase
            .from('company_subscriptions')
            .update({
              plan_id: newPlanId,
              status: 'active',
              price: subscriptionPayment.amount,
              updated_at: new Date().toISOString(),
            })
            .eq('id', subscriptionPayment.subscription_id);

        } else {
          await supabase
            .from('company_subscriptions')
            .update({
              status: 'active',
              updated_at: new Date().toISOString(),
            })
            .eq('id', subscriptionPayment.subscription_id);

        }
      } else if (status === 'FAILED') {
        await supabase
          .from('company_subscriptions')
          .update({
            status: 'failed',
            updated_at: new Date().toISOString(),
          })
          .eq('id', subscriptionPayment.subscription_id);

      }

      return new Response(
        JSON.stringify({ success: true, message: 'Subscription payment updated successfully' }),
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
      const paymentStatus = status === 'SUCCESS' ? 'completed' : status === 'FAILED' ? 'failed' : 'pending';

      await supabase
        .from('network_pack_payments')
        .update({
          status: paymentStatus,
          payment_date: status === 'SUCCESS' ? new Date().toISOString() : null,
          notes: `${networkPackPayment.notes || ''}\nLengo Pay: ${message}`,
        })
        .eq('id', networkPackPayment.id);

      if (status === 'SUCCESS') {
        const expiresAt = new Date();
        if (networkPackPayment.billing_cycle === 'monthly') {
          expiresAt.setMonth(expiresAt.getMonth() + 1);
        } else {
          expiresAt.setFullYear(expiresAt.getFullYear() + 1);
        }

        const { data: existingPack } = await supabase
          .from('company_network_packs')
          .select('*')
          .eq('company_id', networkPackPayment.company_id)
          .maybeSingle();

        if (existingPack) {
          await supabase
            .from('company_network_packs')
            .update({
              pack_id: networkPackPayment.pack_id,
              billing_cycle: networkPackPayment.billing_cycle,
              expires_at: expiresAt.toISOString(),
              status: 'active',
              updated_at: new Date().toISOString(),
            })
            .eq('id', existingPack.id);

        } else {
          await supabase
            .from('company_network_packs')
            .insert({
              company_id: networkPackPayment.company_id,
              pack_id: networkPackPayment.pack_id,
              billing_cycle: networkPackPayment.billing_cycle,
              expires_at: expiresAt.toISOString(),
              status: 'active',
            });

        }
      } else if (status === 'FAILED') {
      }

      return new Response(
        JSON.stringify({ success: true, message: 'Network pack payment updated successfully' }),
        {
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const { data: aiTokenPurchase } = await supabase
      .from('ai_token_purchases')
      .select('*')
      .eq('payment_reference', pay_id)
      .maybeSingle();

    if (aiTokenPurchase) {
      const purchaseStatus = status === 'SUCCESS' ? 'completed' : status === 'FAILED' ? 'failed' : 'pending';

      await supabase
        .from('ai_token_purchases')
        .update({
          status: purchaseStatus,
          created_at: aiTokenPurchase.created_at
        })
        .eq('id', aiTokenPurchase.id);

      if (status === 'SUCCESS') {
        const { data: addResult, error: addError } = await supabase.rpc('add_purchased_tokens', {
          p_purchase_id: aiTokenPurchase.id
        });

        if (addError) {
        } else {
        }
      } else if (status === 'FAILED') {
      }

      return new Response(
        JSON.stringify({ success: true, message: 'AI token purchase updated successfully' }),
        {
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    // Vérifier si c'est un achat de document
    const { data: documentPurchase } = await supabase
      .from('document_purchases')
      .select('*')
      .eq('payment_reference', pay_id)
      .maybeSingle();

    if (documentPurchase) {
      const purchaseStatus = status === 'SUCCESS' ? 'completed' : status === 'FAILED' ? 'failed' : 'pending';

      await supabase
        .from('document_purchases')
        .update({
          payment_status: purchaseStatus,
        })
        .eq('id', documentPurchase.id);

      if (status === 'SUCCESS') {
        // Accorder l'accès au document
        const { error: accessError } = await supabase
          .from('document_access')
          .insert({
            document_id: documentPurchase.document_id,
            company_id: documentPurchase.company_id,
            granted_by: documentPurchase.purchased_by,
            access_type: 'purchased'
          });

        if (accessError && accessError.code !== '23505') {
        } else {
        }

        // Incrémenter le compteur de téléchargements
        const { error: incrementError } = await supabase.rpc('increment_document_downloads', {
          doc_id: documentPurchase.document_id
        });

        if (incrementError) {
        }

      } else if (status === 'FAILED') {
      }

      return new Response(
        JSON.stringify({ success: true, message: 'Document purchase updated successfully' }),
        {
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }


    return new Response(
      JSON.stringify({ success: true, message: 'Callback received but no matching payment found' }),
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
