import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.57.4';
import { corsHeaders } from '../_shared/corsConfig.ts';

const supabase = createClient(
  Deno.env.get('SUPABASE_URL') ?? '',
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
);

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders, status: 200 });
  }

  try {
    const { admin_id, action, company_id, new_status } = await req.json();

    if (!admin_id) {
      return new Response(
        JSON.stringify({ error: 'admin_id manquant' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 }
      );
    }

    const { data: admin, error: adminError } = await supabase
      .from('platform_admins')
      .select('id, role, is_active')
      .eq('id', admin_id)
      .eq('is_active', true)
      .maybeSingle();

    if (adminError || !admin) {
      return new Response(
        JSON.stringify({ error: 'Accès non autorisé' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 403 }
      );
    }

    if (action === 'list') {
      const { data: companies, error: companiesError } = await supabase
        .from('companies')
        .select(`
          id,
          name,
          email,
          phone,
          address,
          business_type,
          created_at,
          logo_url
        `)
        .order('created_at', { ascending: false });

      if (companiesError) throw companiesError;

      const enrichedCompanies = await Promise.all(
        (companies || []).map(async (company) => {
          const [userCount, subscription, modulesCount] = await Promise.all([
            supabase
              .from('profiles')
              .select('id', { count: 'exact', head: true })
              .eq('company_id', company.id),
            supabase
              .from('company_subscriptions')
              .select(`
                status,
                billing_cycle,
                subscription_plans (name)
              `)
              .eq('company_id', company.id)
              .maybeSingle(),
            supabase
              .from('company_modules')
              .select('id', { count: 'exact', head: true })
              .eq('company_id', company.id)
              .eq('is_enabled', true)
          ]);

          return {
            ...company,
            user_count: userCount.count || 0,
            subscription_status: subscription.data?.status || 'none',
            subscription_plan_name: subscription.data?.subscription_plans?.name || 'Aucun',
            subscription_billing_cycle: subscription.data?.billing_cycle || null,
            modules_count: modulesCount.count || 0
          };
        })
      );

      return new Response(
        JSON.stringify({ companies: enrichedCompanies }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
      );
    }

    if (action === 'update_status') {
      if (!company_id || !new_status) {
        return new Response(
          JSON.stringify({ error: 'Paramètres manquants' }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 }
        );
      }

      const { error: updateError } = await supabase
        .from('company_subscriptions')
        .update({ status: new_status })
        .eq('company_id', company_id);

      if (updateError) throw updateError;

      return new Response(
        JSON.stringify({ success: true }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
      );
    }

    if (action === 'delete') {
      if (!company_id) {
        return new Response(
          JSON.stringify({ error: 'company_id manquant' }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 }
        );
      }

      if (admin.role !== 'super_admin' && admin.role !== 'admin') {
        return new Response(
          JSON.stringify({ error: 'Permissions insuffisantes' }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 403 }
        );
      }

      const { error: deleteError } = await supabase.rpc('delete_company_complete', {
        p_company_id: company_id
      });

      if (deleteError) {
        return new Response(
          JSON.stringify({ error: 'Erreur lors de la suppression', details: deleteError.message }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
        );
      }

      return new Response(
        JSON.stringify({ success: true }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
      );
    }

    return new Response(
      JSON.stringify({ error: 'Action non reconnue' }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 }
    );

  } catch (error: any) {
    return new Response(
      JSON.stringify({ error: error.message }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
    );
  }
});
