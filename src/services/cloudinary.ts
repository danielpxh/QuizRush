/**
 * Cloudinary unsigned upload helper.
 *
 * To set up:
 *  1. Create a free account at https://cloudinary.com
 *  2. In the Cloudinary dashboard, create an unsigned upload preset (Settings → Upload → Add preset)
 *  3. Add these env vars to your .env:
 *       VITE_CLOUDINARY_CLOUD_NAME=your_cloud_name
 *       VITE_CLOUDINARY_UPLOAD_PRESET=your_unsigned_preset_name
 *
 * Images are auto-transformed to a 256×256 face-centered crop for avatars.
 */

const CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME ?? '';
const UPLOAD_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET ?? '';

export function isCloudinaryConfigured(): boolean {
  return CLOUD_NAME.length > 0 && UPLOAD_PRESET.length > 0;
}

export interface UploadResult {
  url: string;      // Optimised CDN URL with face-crop transform
  publicId: string;
}

/**
 * Upload a File or Blob to Cloudinary using an unsigned upload preset.
 * Returns the CDN URL for a 256×256 face-centred avatar crop.
 */
export async function uploadAvatar(file: File | Blob): Promise<UploadResult> {
  if (!isCloudinaryConfigured()) {
    throw new Error(
      'Cloudinary is not configured. Set VITE_CLOUDINARY_CLOUD_NAME and VITE_CLOUDINARY_UPLOAD_PRESET.',
    );
  }

  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', UPLOAD_PRESET);
  formData.append('folder', 'quizrush/avatars');

  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`,
    { method: 'POST', body: formData },
  );

  if (!res.ok) {
    const err = (await res.json()) as { error?: { message?: string } };
    throw new Error(err.error?.message ?? `Upload failed (${res.status})`);
  }

  const data = (await res.json()) as {
    secure_url: string;
    public_id: string;
  };

  // Build an avatar-optimised URL: face-centred 256×256 crop.
  const avatarUrl = data.secure_url.replace(
    '/upload/',
    '/upload/w_256,h_256,c_thumb,g_face,f_auto,q_auto/',
  );

  return { url: avatarUrl, publicId: data.public_id };
}
