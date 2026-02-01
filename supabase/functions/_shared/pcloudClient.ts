import { createClient } from 'npm:@supabase/supabase-js@2';

const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

export const supabase = createClient(supabaseUrl, supabaseKey);

export interface PCloudSettings {
  api_key: string;
  access_token: string | null;
  datacenter: 'api' | 'eapi';
  root_folder_id: number | null;
  enabled: boolean;
  auto_create_folders: boolean;
  folder_structure: any;
  max_file_size_mb: number;
  allowed_file_types: string[];
}

export interface PCloudUploadResponse {
  result: number;
  metadata?: Array<{
    fileid: number;
    name: string;
    size: number;
    contenttype: string;
    path: string;
    parentfolderid: number;
  }>;
  error?: string;
}

export interface PCloudFolderResponse {
  result: number;
  metadata?: {
    folderid: number;
    name: string;
    path: string;
  };
  error?: string;
}

/**
 * Get pCloud settings from database
 */
export async function getPCloudSettings(): Promise<PCloudSettings | null> {
  const { data, error } = await supabase
    .from('pcloud_settings')
    .select('*')
    .single();

  if (error || !data) {
    console.error('Error fetching pCloud settings:', error);
    return null;
  }

  return data as PCloudSettings;
}

/**
 * Get pCloud API base URL
 */
export function getPCloudApiUrl(datacenter: 'api' | 'eapi'): string {
  return `https://${datacenter}.pcloud.com`;
}

/**
 * Create folder in pCloud
 */
export async function createPCloudFolder(
  settings: PCloudSettings,
  folderPath: string,
  parentFolderId?: number
): Promise<number | null> {
  try {
    const apiUrl = getPCloudApiUrl(settings.datacenter);
    const url = new URL(`${apiUrl}/createfolderifnotexists`);

    const params: any = {
      access_token: settings.access_token || settings.api_key,
    };

    if (parentFolderId) {
      params.folderid = parentFolderId;
    } else {
      params.path = folderPath;
    }

    // Add name if using folderid
    if (parentFolderId) {
      const folderName = folderPath.split('/').pop();
      params.name = folderName;
    }

    Object.keys(params).forEach(key => {
      url.searchParams.append(key, params[key].toString());
    });

    const response = await fetch(url.toString());
    const data: PCloudFolderResponse = await response.json();

    if (data.result === 0 && data.metadata) {
      return data.metadata.folderid;
    }

    console.error('Error creating pCloud folder:', data.error);
    return null;
  } catch (error) {
    console.error('Error creating pCloud folder:', error);
    return null;
  }
}

/**
 * Upload file to pCloud
 */
export async function uploadToPCloud(
  settings: PCloudSettings,
  fileBuffer: ArrayBuffer,
  fileName: string,
  folderId: number
): Promise<PCloudUploadResponse | null> {
  try {
    const apiUrl = getPCloudApiUrl(settings.datacenter);
    const url = new URL(`${apiUrl}/uploadfile`);

    url.searchParams.append('access_token', settings.access_token || settings.api_key);
    url.searchParams.append('folderid', folderId.toString());
    url.searchParams.append('filename', fileName);
    url.searchParams.append('nopartial', '1');

    const formData = new FormData();
    formData.append('file', new Blob([fileBuffer]), fileName);

    const response = await fetch(url.toString(), {
      method: 'POST',
      body: formData,
    });

    const data: PCloudUploadResponse = await response.json();

    if (data.result === 0) {
      return data;
    }

    console.error('Error uploading to pCloud:', data.error);
    return null;
  } catch (error) {
    console.error('Error uploading to pCloud:', error);
    return null;
  }
}

/**
 * Delete file from pCloud
 */
export async function deleteFromPCloud(
  settings: PCloudSettings,
  fileId: number
): Promise<boolean> {
  try {
    const apiUrl = getPCloudApiUrl(settings.datacenter);
    const url = new URL(`${apiUrl}/deletefile`);

    url.searchParams.append('access_token', settings.access_token || settings.api_key);
    url.searchParams.append('fileid', fileId.toString());

    const response = await fetch(url.toString());
    const data = await response.json();

    return data.result === 0;
  } catch (error) {
    console.error('Error deleting from pCloud:', error);
    return false;
  }
}

/**
 * Get file download link from pCloud
 */
export async function getPCloudDownloadLink(
  settings: PCloudSettings,
  fileId: number
): Promise<string | null> {
  try {
    const apiUrl = getPCloudApiUrl(settings.datacenter);
    const url = new URL(`${apiUrl}/getfilelink`);

    url.searchParams.append('access_token', settings.access_token || settings.api_key);
    url.searchParams.append('fileid', fileId.toString());

    const response = await fetch(url.toString());
    const data = await response.json();

    if (data.result === 0 && data.hosts && data.path) {
      return `https://${data.hosts[0]}${data.path}`;
    }

    return null;
  } catch (error) {
    console.error('Error getting pCloud download link:', error);
    return null;
  }
}

/**
 * Get public share link from pCloud
 */
export async function getPCloudPublicLink(
  settings: PCloudSettings,
  fileId: number
): Promise<string | null> {
  try {
    const apiUrl = getPCloudApiUrl(settings.datacenter);
    const url = new URL(`${apiUrl}/getfilepublink`);

    url.searchParams.append('access_token', settings.access_token || settings.api_key);
    url.searchParams.append('fileid', fileId.toString());

    const response = await fetch(url.toString());
    const data = await response.json();

    if (data.result === 0 && data.link) {
      return data.link;
    }

    return null;
  } catch (error) {
    console.error('Error getting pCloud public link:', error);
    return null;
  }
}

/**
 * Build folder path for company
 */
export function buildCompanyFolderPath(
  companyId: string,
  moduleType: string,
  country?: string
): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');

  // Format: /country/company_id/module/year/month
  const parts = [
    country || 'global',
    companyId,
    moduleType,
    year.toString(),
    month
  ];

  return '/' + parts.join('/');
}

/**
 * Check if file type is allowed
 */
export function isFileTypeAllowed(
  settings: PCloudSettings,
  fileName: string
): boolean {
  const extension = fileName.split('.').pop()?.toLowerCase();
  if (!extension) return false;

  return settings.allowed_file_types.includes(extension);
}

/**
 * Check if file size is within limit
 */
export function isFileSizeAllowed(
  settings: PCloudSettings,
  fileSize: number
): boolean {
  const maxSizeBytes = settings.max_file_size_mb * 1024 * 1024;
  return fileSize <= maxSizeBytes;
}
