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
      // Get all network packs
      const { data: packs, error } = await supabase
        .from('network_packs')
        .select('*')
        .order('display_order', { ascending: true });

      if (error) throw error;

      return new Response(JSON.stringify({ packs }), {
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json',
        },
      });
    }

    if (req.method === 'POST') {
      const body = await req.json();
      const { action, packData, packId } = body;

      if (action === 'create') {
        const { data, error } = await supabase
          .from('network_packs')
          .insert([packData])
          .select()
          .single();

        if (error) throw error;

        return new Response(JSON.stringify({ pack: data }), {
          headers: {
            ...corsHeaders,
            'Content-Type': 'application/json',
          },
        });
      }

      if (action === 'update') {
        const { data, error } = await supabase
          .from('network_packs')
          .update(packData)
          .eq('id', packId)
          .select()
          .single();

        if (error) throw error;

        return new Response(JSON.stringify({ pack: data }), {
          headers: {
            ...corsHeaders,
            'Content-Type': 'application/json',
          },
        });
      }

      if (action === 'delete') {
        const { error } = await supabase
          .from('network_packs')
          .delete()
          .eq('id', packId);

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
          .from('network_packs')
          .update({ is_active: !currentStatus })
          .eq('id', packId)
          .select()
          .single();

        if (error) throw error;

        return new Response(JSON.stringify({ pack: data }), {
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
