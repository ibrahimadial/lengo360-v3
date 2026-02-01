import { useState } from 'react';
import { supabase } from '../lib/supabase';

interface UploadOptions {
  moduleType: string;
  referenceId?: string;
  referenceTable?: string;
  metadata?: any;
}

interface UploadResult {
  success: boolean;
  file?: {
    id: string;
    pcloudFileId: number;
    fileName: string;
    fileSize: number;
    path: string;
    uploadedBy: string;
  };
  error?: string;
}

export function usePCloudUpload() {
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);

  const uploadFile = async (
    file: File,
    options: UploadOptions
  ): Promise<UploadResult> => {
    setUploading(true);
    setProgress(0);

    try {
      // Get current user session
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        throw new Error('User not authenticated');
      }

      // Convert file to base64
      const reader = new FileReader();
      const base64Data = await new Promise<string>((resolve, reject) => {
        reader.onload = () => {
          const result = reader.result as string;
          // Remove data:...;base64, prefix
          const base64 = result.split(',')[1];
          resolve(base64);
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });

      setProgress(30);

      // Call edge function to upload to pCloud
      const { data, error } = await supabase.functions.invoke('upload-to-pcloud', {
        body: {
          fileName: file.name,
          fileData: base64Data,
          moduleType: options.moduleType,
          referenceId: options.referenceId,
          referenceTable: options.referenceTable,
          metadata: options.metadata
        }
      });

      setProgress(90);

      if (error) {
        throw new Error(error.message || 'Upload failed');
      }

      if (!data?.success) {
        throw new Error(data?.error || 'Upload failed');
      }

      setProgress(100);

      return {
        success: true,
        file: data.file
      };

    } catch (error: any) {
            return {
        success: false,
        error: error.message || 'Upload failed'
      };
    } finally {
      setUploading(false);
      setTimeout(() => setProgress(0), 1000);
    }
  };

  const deleteFile = async (fileId: string): Promise<boolean> => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        throw new Error('User not authenticated');
      }

      const { data, error } = await supabase.functions.invoke('delete-from-pcloud', {
        body: { fileId }
      });

      if (error || !data?.success) {
        throw new Error(error?.message || data?.error || 'Delete failed');
      }

      return true;
    } catch (error) {
            return false;
    }
  };

  const getDownloadLink = async (fileId: string): Promise<string | null> => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        throw new Error('User not authenticated');
      }

      const { data, error } = await supabase.functions.invoke('download-from-pcloud', {
        body: { fileId }
      });

      if (error || !data?.success) {
        throw new Error(error?.message || data?.error || 'Failed to get download link');
      }

      return data.downloadLink;
    } catch (error) {
            return null;
    }
  };

  return {
    uploadFile,
    deleteFile,
    getDownloadLink,
    uploading,
    progress
  };
}
