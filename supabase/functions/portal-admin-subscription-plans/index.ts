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
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

    // Create Supabase client with service role key to bypass RLS
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    if (req.method === 'GET') {
      // Get all subscription plans
      const { data: plans, error } = await supabase
        .from('subscription_plans')
        .select('*')
        .order('price_monthly', { ascending: true });

      if (error) throw error;

      return new Response(JSON.stringify({ plans }), {
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json',
        },
      });
    }

    if (req.method === 'POST') {
      const body = await req.json();
      const { action, planData, planId } = body;

      if (action === 'create') {
        const { data, error } = await supabase
          .from('subscription_plans')
          .insert([planData])
          .select()
          .single();

        if (error) throw error;

        return new Response(JSON.stringify({ plan: data }), {
          headers: {
            ...corsHeaders,
            'Content-Type': 'application/json',
          },
        });
      }

      if (action === 'update') {
        const { data, error } = await supabase
          .from('subscription_plans')
          .update(planData)
          .eq('id', planId)
          .select()
          .single();

        if (error) throw error;

        return new Response(JSON.stringify({ plan: data }), {
          headers: {
            ...corsHeaders,
            'Content-Type': 'application/json',
          },
        });
      }

      if (action === 'delete') {
        const { error } = await supabase
          .from('subscription_plans')
          .delete()
          .eq('id', planId);

        if (error) throw error;

        return new Response(JSON.stringify({ success: true }), {
          headers: {
            ...corsHeaders,
            'Content-Type': 'application/json',
          },
        });
      }

      if (action === 'toggle_status') {
        const { currentStatus } = body;
        const { data, error } = await supabase
          .from('subscription_plans')
          .update({ is_active: !currentStatus })
          .eq('id', planId)
          .select()
          .single();

        if (error) throw error;

        return new Response(JSON.stringify({ plan: data }), {
          headers: {
            ...corsHeaders,
            'Content-Type': 'application/json',
          },
        });
      }

      throw new Error('Action invalide');
    }

    throw new Error('Méthode non supportée');
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 400,
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json',
        },
      }
    );
  }
});
