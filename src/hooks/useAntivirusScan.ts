import { useState } from 'react';
import { supabase } from '../lib/supabase';

interface ScanResult {
  success: boolean;
  scan_id?: string;
  scan_status: string;
  threat_found?: string;
  action_taken?: string;
  message?: string;
  error?: string;
}

export function useAntivirusScan() {
  const [scanning, setScanning] = useState(false);

  async function scanFile(
    file: File,
    storageBucket: string,
    filePath: string,
    companyId: string
  ): Promise<ScanResult> {
    setScanning(true);

    try {
      const { data: { session } } = await supabase.auth.getSession();

      if (!session) {
        throw new Error('No active session');
      }

      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/scan-file-antivirus`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${session.access_token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            fileName: file.name,
            filePath: filePath,
            fileSize: file.size,
            fileType: file.type,
            storageBucket: storageBucket,
            companyId: companyId,
          }),
        }
      );

      const result = await response.json();

      if (!response.ok && response.status !== 403) {
        throw new Error(result.error || 'Scan failed');
      }

      return result;
    } catch (error: any) {
      return {
        success: false,
        scan_status: 'error',
        error: error.message,
        message: 'Failed to scan file',
      };
    } finally {
      setScanning(false);
    }
  }

  async function uploadAndScan(
    file: File,
    storageBucket: string,
    filePath: string,
    companyId: string,
    options?: {
      onProgress?: (progress: number) => void;
      skipScan?: boolean;
    }
  ): Promise<{ uploaded: boolean; scanned: boolean; scanResult?: ScanResult; error?: string }> {
    try {
      options?.onProgress?.(10);

      const { error: uploadError } = await supabase.storage
        .from(storageBucket)
        .upload(filePath, file, {
          upsert: false,
        });

      if (uploadError) {
        throw new Error(`Upload failed: ${uploadError.message}`);
      }

      options?.onProgress?.(50);

      if (options?.skipScan) {
        options?.onProgress?.(100);
        return { uploaded: true, scanned: false };
      }

      const scanResult = await scanFile(file, storageBucket, filePath, companyId);

      options?.onProgress?.(100);

      if (!scanResult.success) {
        return {
          uploaded: true,
          scanned: true,
          scanResult,
          error: scanResult.message || 'Threat detected',
        };
      }

      return { uploaded: true, scanned: true, scanResult };
    } catch (error: any) {
      return {
        uploaded: false,
        scanned: false,
        error: error.message,
      };
    }
  }

  return {
    scanning,
    scanFile,
    uploadAndScan,
  };
}
