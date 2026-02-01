import { createClient } from 'npm:@supabase/supabase-js@2';
import {
  getPCloudSettings,
  deleteFromPCloud,
  supabase
} from '../_shared/pcloudClient.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'DELETE, OPTIONS',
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

    // Get file ID from URL
    const url = new URL(req.url);
    const fileId = url.searchParams.get('fileId');

    if (!fileId) {
      return new Response(
        JSON.stringify({ error: 'Missing fileId parameter' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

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

    // Verify file belongs to user's company and user owns it
    const { data: fileMapping, error: mappingError } = await supabase
      .from('pcloud_file_mappings')
      .select('*')
      .eq('id', fileId)
      .eq('company_id', profile.company_id)
      .eq('user_id', user.id) // Only owner can delete
      .single();

    if (mappingError || !fileMapping) {
      return new Response(
        JSON.stringify({ error: 'File not found or access denied' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get pCloud settings
    const settings = await getPCloudSettings();
    if (!settings || !settings.enabled) {
      return new Response(
        JSON.stringify({ error: 'pCloud storage is not enabled' }),
        { status: 503, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Delete from pCloud
    const deleted = await deleteFromPCloud(settings, fileMapping.pcloud_file_id);

    if (!deleted) {
      return new Response(
        JSON.stringify({ error: 'Failed to delete file from pCloud' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Delete mapping from database (trigger will update storage usage)
    const { error: deleteError } = await supabase
      .from('pcloud_file_mappings')
      .delete()
      .eq('id', fileId);

    if (deleteError) {
      console.error('Error deleting file mapping:', deleteError);
      return new Response(
        JSON.stringify({ error: 'Failed to delete file mapping' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: 'File deleted successfully'
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in delete-from-pcloud:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error', details: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
