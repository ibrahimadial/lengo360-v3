import { createClient } from 'npm:@supabase/supabase-js@2';
import { supabase } from '../_shared/pcloudClient.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    // Verify JWT token
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'Missing authorization header' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);

    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get query parameters
    const url = new URL(req.url);
    const moduleType = url.searchParams.get('moduleType');
    const referenceId = url.searchParams.get('referenceId');
    const limit = parseInt(url.searchParams.get('limit') || '50');
    const offset = parseInt(url.searchParams.get('offset') || '0');

    // Get user's company
    const { data: profile } = await supabase
      .from('profiles')
      .select('company_id')
      .eq('id', user.id)
      .single();

    if (!profile?.company_id) {
      return new Response(
        JSON.stringify({ error: 'User company not found' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Build query
    let query = supabase
      .from('pcloud_file_mappings')
      .select('*', { count: 'exact' })
      .eq('company_id', profile.company_id)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    // Apply filters
    if (moduleType) {
      query = query.eq('module_type', moduleType);
    }

    if (referenceId) {
      query = query.eq('reference_id', referenceId);
    }

    const { data: files, error: filesError, count } = await query;

    if (filesError) {
      console.error('Error fetching files:', filesError);
      return new Response(
        JSON.stringify({ error: 'Failed to fetch files' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get storage usage stats
    const { data: storageStats } = await supabase
      .rpc('get_company_storage_stats', { p_company_id: profile.company_id });

    return new Response(
      JSON.stringify({
        success: true,
        files: files || [],
        total: count || 0,
        limit,
        offset,
        storage: storageStats?.[0] || {
          total_files: 0,
          total_size_bytes: 0,
          storage_limit_bytes: 5368709120,
          usage_percentage: 0,
          available_bytes: 5368709120
        }
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in list-pcloud-files:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error', details: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
