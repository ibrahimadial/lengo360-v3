/**
 * Convertit un Blob d'image en base64
 */
export async function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to convert blob to base64'));
      }
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

/**
 * Charge une image depuis Supabase Storage et la convertit en base64
 */
export async function loadImageAsBase64(
  storage: any,
  bucket: string,
  path: string
): Promise<string | null> {
  try {
    const { data, error } = await storage.from(bucket).download(path);

    if (error || !data) {
            return null;
    }

    const base64 = await blobToBase64(data);
    return base64;
  } catch (error) {
        return null;
  }
}

/**
 * Obtient les dimensions d'une image depuis une source base64
 */
export function getImageDimensions(base64: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      resolve({ width: img.width, height: img.height });
    };
    img.onerror = reject;
    img.src = base64;
  });
}
