import { createClient } from 'npm:@supabase/supabase-js@2';
import {
  getPCloudSettings,
  uploadToPCloud,
  createPCloudFolder,
  buildCompanyFolderPath,
  isFileTypeAllowed,
  isFileSizeAllowed,
  supabase
} from '../_shared/pcloudClient.ts';
import { secureCors } from '../_shared/secureCors.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

interface UploadRequest {
  fileName: string;
  fileData: string; // Base64 encoded
  moduleType: string;
  referenceId?: string;
  referenceTable?: string;
  metadata?: any;
}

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

    // Get user's company
    const { data: profile } = await supabase
      .from('profiles')
      .select('company_id, full_name')
      .eq('id', user.id)
      .single();

    if (!profile?.company_id) {
      return new Response(
        JSON.stringify({ error: 'User company not found' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get company details
    const { data: company } = await supabase
      .from('companies')
      .select('name, country')
      .eq('id', profile.company_id)
      .single();

    // Parse request body
    const body: UploadRequest = await req.json();
    const { fileName, fileData, moduleType, referenceId, referenceTable, metadata } = body;

    if (!fileName || !fileData || !moduleType) {
      return new Response(
        JSON.stringify({ error: 'Missing required fields: fileName, fileData, moduleType' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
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

    // Validate file type
    if (!isFileTypeAllowed(settings, fileName)) {
      return new Response(
        JSON.stringify({ error: 'File type not allowed' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Decode base64 file data
    const fileBuffer = Uint8Array.from(atob(fileData), c => c.charCodeAt(0));
    const fileSize = fileBuffer.length;

    // Validate file size
    if (!isFileSizeAllowed(settings, fileSize)) {
      return new Response(
        JSON.stringify({
          error: `File size exceeds limit of ${settings.max_file_size_mb}MB`
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Check storage quota
    const { data: quotaCheck } = await supabase
      .rpc('check_storage_quota', {
        p_company_id: profile.company_id,
        p_file_size_bytes: fileSize
      });

    if (!quotaCheck) {
      return new Response(
        JSON.stringify({ error: 'Storage quota exceeded. Please upgrade your plan.' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Build folder path
    const folderPath = buildCompanyFolderPath(
      profile.company_id,
      moduleType,
      company?.country
    );

    // Create folder if needed
    let folderId = settings.root_folder_id;
    if (settings.auto_create_folders) {
      const createdFolderId = await createPCloudFolder(settings, folderPath, folderId || undefined);
      if (createdFolderId) {
        folderId = createdFolderId;
      }
    }

    if (!folderId) {
      return new Response(
        JSON.stringify({ error: 'Failed to create folder in pCloud' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Upload file to pCloud
    const uploadResult = await uploadToPCloud(
      settings,
      fileBuffer.buffer,
      fileName,
      folderId
    );

    if (!uploadResult || !uploadResult.metadata?.[0]) {
      return new Response(
        JSON.stringify({ error: 'Failed to upload file to pCloud' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const pcloudFile = uploadResult.metadata[0];

    // Save file mapping to database
    const { data: fileMapping, error: mappingError } = await supabase
      .from('pcloud_file_mappings')
      .insert({
        company_id: profile.company_id,
        user_id: user.id,
        pcloud_file_id: pcloudFile.fileid,
        pcloud_folder_id: folderId,
        pcloud_path: pcloudFile.path,
        original_filename: fileName,
        file_size_bytes: fileSize,
        file_type: fileName.split('.').pop()?.toLowerCase() || 'unknown',
        mime_type: pcloudFile.contenttype,
        module_type: moduleType,
        reference_id: referenceId,
        reference_table: referenceTable,
        metadata: metadata || {}
      })
      .select()
      .single();

    if (mappingError) {
      console.error('Error saving file mapping:', mappingError);
      return new Response(
        JSON.stringify({ error: 'Failed to save file mapping' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Update storage usage
    await supabase.rpc('increment_storage_usage', {
      p_company_id: profile.company_id,
      p_file_size_bytes: fileSize
    });

    return new Response(
      JSON.stringify({
        success: true,
        file: {
          id: fileMapping.id,
          pcloudFileId: pcloudFile.fileid,
          fileName: fileName,
          fileSize: fileSize,
          path: pcloudFile.path,
          uploadedBy: profile.full_name
        }
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in upload-to-pcloud:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error', details: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
