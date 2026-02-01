import { createClient } from 'npm:@supabase/supabase-js@2';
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

    if (req.method === 'GET') {
      const { data: allSubscriptions, error } = await supabase
        .from('company_subscriptions')
        .select(`
          *,
          companies!company_subscriptions_company_id_fkey (name, country),
          subscription_plans!company_subscriptions_plan_id_fkey (name)
        `)
        .order('created_at', { ascending: false });

      if (error) {
        return new Response(
          JSON.stringify({ error: error.message }),
          {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }

      const subscriptionsByCompany = new Map<string, any>();

      (allSubscriptions || []).forEach(sub => {
        if (!subscriptionsByCompany.has(sub.company_id)) {
          subscriptionsByCompany.set(sub.company_id, sub);
        }
      });

      const currentSubscriptions = Array.from(subscriptionsByCompany.values());

      const mapped = currentSubscriptions.map(sub => ({
        ...sub,
        company_name: sub.companies?.name || 'N/A',
        company_country: sub.companies?.country || null,
        plan_name: sub.subscription_plans?.name || 'N/A',
      }));

      return new Response(
        JSON.stringify({ subscriptions: mapped }),
        {
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    if (req.method === 'POST') {
      const body = await req.json();
      const { action, subscriptionId, subscriptionData } = body;

      if (action === 'renew') {
        const { data: subscription, error: fetchError } = await supabase
          .from('company_subscriptions')
          .select('*, subscription_plans!company_subscriptions_plan_id_fkey (price_monthly, price_yearly)')
          .eq('id', subscriptionId)
          .single();

        if (fetchError || !subscription) {
          return new Response(
            JSON.stringify({ error: 'Subscription not found' }),
            {
              status: 404,
              headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            }
          );
        }

        const newEndDate = new Date(subscription.end_date);
        if (subscription.billing_cycle === 'monthly') {
          newEndDate.setMonth(newEndDate.getMonth() + 1);
        } else {
          newEndDate.setFullYear(newEndDate.getFullYear() + 1);
        }

        const { error: updateError } = await supabase
          .from('company_subscriptions')
          .update({
            end_date: newEndDate.toISOString().split('T')[0],
            status: 'active'
          })
          .eq('id', subscriptionId);

        if (updateError) {
          return new Response(
            JSON.stringify({ error: updateError.message }),
            {
              status: 500,
              headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            }
          );
        }

        await supabase.from('subscription_history').insert([{
          subscription_id: subscriptionId,
          action: 'renewed',
          old_status: subscription.status,
          new_status: 'active',
          price: subscription.price,
          notes: 'Renouvellement manuel par l\'administrateur'
        }]);

        return new Response(
          JSON.stringify({ success: true }),
          {
            status: 200,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }

      if (action === 'cancel') {
        const { data: subscription, error: fetchError } = await supabase
          .from('company_subscriptions')
          .select('*')
          .eq('id', subscriptionId)
          .single();

        if (fetchError || !subscription) {
          return new Response(
            JSON.stringify({ error: 'Subscription not found' }),
            {
              status: 404,
              headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            }
          );
        }

        const { error: updateError } = await supabase
          .from('company_subscriptions')
          .update({ status: 'cancelled', auto_renew: false })
          .eq('id', subscriptionId);

        if (updateError) {
          return new Response(
            JSON.stringify({ error: updateError.message }),
            {
              status: 500,
              headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            }
          );
        }

        await supabase.from('subscription_history').insert([{
          subscription_id: subscriptionId,
          action: 'cancelled',
          old_status: subscription.status,
          new_status: 'cancelled',
          notes: 'Abonnement annulé par l\'administrateur'
        }]);

        return new Response(
          JSON.stringify({ success: true }),
          {
            status: 200,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }

      if (action === 'delete') {
        const { data: subscription, error: fetchError } = await supabase
          .from('company_subscriptions')
          .select('*')
          .eq('id', subscriptionId)
          .single();

        if (fetchError || !subscription) {
          return new Response(
            JSON.stringify({ error: 'Subscription not found' }),
            {
              status: 404,
              headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            }
          );
        }

        await supabase
          .from('subscription_history')
          .delete()
          .eq('subscription_id', subscriptionId);

        await supabase
          .from('subscription_payments')
          .delete()
          .eq('subscription_id', subscriptionId);

        const { error: deleteError } = await supabase
          .from('company_subscriptions')
          .delete()
          .eq('id', subscriptionId);

        if (deleteError) {
          return new Response(
            JSON.stringify({ error: deleteError.message }),
            {
              status: 500,
              headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            }
          );
        }

        return new Response(
          JSON.stringify({ success: true }),
          {
            status: 200,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }

      if (action === 'create') {
        const { error: insertError } = await supabase
          .from('company_subscriptions')
          .insert([subscriptionData]);

        if (insertError) {
          return new Response(
            JSON.stringify({ error: insertError.message }),
            {
              status: 500,
              headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            }
          );
        }

        return new Response(
          JSON.stringify({ success: true }),
          {
            status: 200,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }

      return new Response(
        JSON.stringify({ error: 'Invalid action' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    if (req.method === 'DELETE') {
      const body = await req.json();
      const { admin_id, payment_id } = body;

      if (!admin_id) {
        return new Response(
          JSON.stringify({ error: 'Admin ID required' }),
          {
            status: 400,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }

      const { data: admin, error: adminError } = await supabase
        .from('platform_admin_credentials')
        .select('id')
        .eq('id', admin_id)
        .eq('is_active', true)
        .maybeSingle();

      if (adminError || !admin) {
        return new Response(
          JSON.stringify({ error: 'Unauthorized' }),
          {
            status: 401,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }

      const { error: deleteError } = await supabase
        .from('subscription_payments')
        .delete()
        .eq('id', payment_id);

      if (deleteError) {
        return new Response(
          JSON.stringify({ error: deleteError.message }),
          {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }

      return new Response(
        JSON.stringify({ success: true }),
        {
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    return new Response(
      JSON.stringify({ error: 'Method not allowed' }),
      {
        status: 405,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ error: 'Internal server error', details: error.message }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
