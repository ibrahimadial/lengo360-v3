import { createClient } from 'npm:@supabase/supabase-js@2';
import { getCorsHeaders, handleCorsOptions } from '../_shared/corsConfig.ts';

Deno.serve(async (req: Request) => {
  const origin = req.headers.get('origin');
  const corsHeaders = getCorsHeaders(origin);

  if (req.method === 'OPTIONS') {
    return handleCorsOptions(req);
  }

  try {
    const { admin_id, action, request_id, status, admin_notes } = await req.json();

    if (!admin_id) {
      return new Response(
        JSON.stringify({ error: 'Admin ID required' }),
        {
          status: 401,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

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

    switch (action) {
      case 'list': {
        const { data: requests, error: requestsError } = await supabase
          .from('integration_requests')
          .select(`
            *,
            company:companies(name),
            user:profiles(first_name, last_name)
          `)
          .order('created_at', { ascending: false });

        if (requestsError) throw requestsError;

        return new Response(
          JSON.stringify({ requests }),
          {
            status: 200,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }

      case 'update_status': {
        if (!request_id || !status) {
          return new Response(
            JSON.stringify({ error: 'Request ID and status required' }),
            {
              status: 400,
              headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            }
          );
        }

        const { error: updateError } = await supabase
          .from('integration_requests')
          .update({ status, updated_at: new Date().toISOString() })
          .eq('id', request_id);

        if (updateError) throw updateError;

        return new Response(
          JSON.stringify({ success: true }),
          {
            status: 200,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }

      case 'update_notes': {
        if (!request_id) {
          return new Response(
            JSON.stringify({ error: 'Request ID required' }),
            {
              status: 400,
              headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            }
          );
        }

        const { error: updateError } = await supabase
          .from('integration_requests')
          .update({ admin_notes, updated_at: new Date().toISOString() })
          .eq('id', request_id);

        if (updateError) throw updateError;

        return new Response(
          JSON.stringify({ success: true }),
          {
            status: 200,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }

      case 'delete': {
        if (!request_id) {
          return new Response(
            JSON.stringify({ error: 'Request ID required' }),
            {
              status: 400,
              headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            }
          );
        }

        const { error: deleteError } = await supabase
          .from('integration_requests')
          .delete()
          .eq('id', request_id);

        if (deleteError) throw deleteError;

        return new Response(
          JSON.stringify({ success: true }),
          {
            status: 200,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }

      default:
        return new Response(
          JSON.stringify({ error: 'Invalid action' }),
          {
            status: 400,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
    }
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
