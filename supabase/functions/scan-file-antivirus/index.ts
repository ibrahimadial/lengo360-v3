import { createClient } from 'jsr:@supabase/supabase-js@2';
import { getCorsHeaders, handleCorsOptions } from '../_shared/corsConfig.ts';

interface ScanRequest {
  fileName: string;
  filePath: string;
  fileSize: number;
  fileType?: string;
  storageBucket: string;
  companyId: string;
}

interface ClamAVResponse {
  is_infected: boolean;
  viruses?: string[];
  error?: string;
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get('origin');
  const corsHeaders = getCorsHeaders(origin);

  if (req.method === 'OPTIONS') {
    return handleCorsOptions(req);
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      throw new Error('Missing authorization header');
    }

    const { fileName, filePath, fileSize, fileType, storageBucket, companyId }: ScanRequest =
      await req.json();

    if (!fileName || !filePath || !storageBucket || !companyId) {
      throw new Error('Missing required fields');
    }

    // Get antivirus settings
    const { data: settings, error: settingsError } = await supabase
      .from('antivirus_settings')
      .select('*')
      .single();

    if (settingsError || !settings) {
      throw new Error('Antivirus settings not found');
    }

    if (!settings.enabled) {
      return new Response(
        JSON.stringify({
          success: true,
          message: 'Antivirus scanning is disabled',
          scan_status: 'clean',
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Check if scan is allowed (daily limit)
    const { data: isAllowed } = await supabase.rpc('is_scan_allowed');

    if (!isAllowed) {
      throw new Error('Daily scan limit reached or scanning is disabled');
    }

    // Check file extension
    const fileExtension = fileName.toLowerCase().substring(fileName.lastIndexOf('.'));
    if (settings.blocked_file_types && settings.blocked_file_types.includes(fileExtension)) {
      // Create scan record
      const { data: scanRecord } = await supabase
        .from('file_scans')
        .insert({
          company_id: companyId,
          file_name: fileName,
          file_path: filePath,
          file_size: fileSize,
          file_type: fileType,
          storage_bucket: storageBucket,
          scan_status: 'infected',
          threat_found: 'Blocked file type',
          action_taken: 'quarantined',
          scan_completed_at: new Date().toISOString(),
        })
        .select()
        .single();

      return new Response(
        JSON.stringify({
          success: false,
          message: 'File type is blocked',
          scan_status: 'infected',
          threat_found: 'Blocked file type',
          scan_id: scanRecord?.id,
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 403 }
      );
    }

    // Check file size
    const maxSizeBytes = (settings.max_file_size_mb || 100) * 1024 * 1024;
    if (fileSize > maxSizeBytes) {
      throw new Error(`File size exceeds maximum allowed (${settings.max_file_size_mb}MB)`);
    }

    // Create scan record
    const { data: scanRecord, error: scanError } = await supabase
      .from('file_scans')
      .insert({
        company_id: companyId,
        file_name: fileName,
        file_path: filePath,
        file_size: fileSize,
        file_type: fileType,
        storage_bucket: storageBucket,
        scan_status: 'scanning',
        scan_started_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (scanError) {
      throw new Error(`Failed to create scan record: ${scanError.message}`);
    }

    // Download file from storage
    const { data: fileData, error: downloadError } = await supabase.storage
      .from(storageBucket)
      .download(filePath);

    if (downloadError || !fileData) {
      await supabase
        .from('file_scans')
        .update({
          scan_status: 'error',
          notes: `Failed to download file: ${downloadError?.message}`,
          scan_completed_at: new Date().toISOString(),
        })
        .eq('id', scanRecord.id);

      throw new Error('Failed to download file for scanning');
    }

    const startTime = Date.now();

    // Scan file with ClamAV
    const formData = new FormData();
    formData.append('file', fileData, fileName);

    const scanResponse = await fetch(settings.api_endpoint, {
      method: 'POST',
      headers: settings.api_key
        ? {
            'X-API-Key': settings.api_key,
          }
        : {},
      body: formData,
      signal: AbortSignal.timeout((settings.scan_timeout_seconds || 30) * 1000),
    });

    const scanDuration = Date.now() - startTime;

    if (!scanResponse.ok) {
      await supabase
        .from('file_scans')
        .update({
          scan_status: 'error',
          notes: `ClamAV API error: ${scanResponse.statusText}`,
          scan_completed_at: new Date().toISOString(),
          scan_duration_ms: scanDuration,
        })
        .eq('id', scanRecord.id);

      throw new Error(`ClamAV scan failed: ${scanResponse.statusText}`);
    }

    const scanResult: ClamAVResponse = await scanResponse.json();

    // Increment scan count
    await supabase.rpc('increment_scan_count');

    let finalStatus = 'clean';
    let actionTaken = 'allowed';
    let threatFound = null;
    let threatDetails = null;

    if (scanResult.is_infected) {
      finalStatus = 'infected';
      actionTaken = settings.auto_quarantine ? 'quarantined' : 'pending_review';
      threatFound = scanResult.viruses ? scanResult.viruses.join(', ') : 'Unknown threat';
      threatDetails = scanResult;

      // Create quarantine record
      if (settings.auto_quarantine) {
        await supabase.from('quarantined_files').insert({
          company_id: companyId,
          scan_id: scanRecord.id,
          original_file_name: fileName,
          original_file_path: filePath,
          file_size: fileSize,
          threat_name: threatFound,
          threat_severity: 'high',
          detection_details: scanResult,
        });

        // Delete the infected file from storage
        await supabase.storage.from(storageBucket).remove([filePath]);
      }

      // Send notification if enabled
      if (settings.notify_on_threat && settings.notification_emails?.length > 0) {
        // You can implement email notification here
      }
    }

    // Update scan record
    await supabase
      .from('file_scans')
      .update({
        scan_status: finalStatus,
        threat_found: threatFound,
        threat_details: threatDetails,
        action_taken: actionTaken,
        scan_completed_at: new Date().toISOString(),
        scan_duration_ms: scanDuration,
      })
      .eq('id', scanRecord.id);

    return new Response(
      JSON.stringify({
        success: !scanResult.is_infected,
        scan_id: scanRecord.id,
        scan_status: finalStatus,
        threat_found: threatFound,
        action_taken: actionTaken,
        scan_duration_ms: scanDuration,
        message: scanResult.is_infected
          ? `Threat detected: ${threatFound}`
          : 'File is clean',
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: scanResult.is_infected ? 403 : 200,
      }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message,
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      }
    );
  }
});
