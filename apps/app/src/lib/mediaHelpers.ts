import * as VideoThumbnails from 'expo-video-thumbnails';
import { Platform } from 'react-native';
import { tr } from '@/lib/i18n';

export async function generateVideoThumbnailUri(
  videoUri: string
): Promise<string | null> {
  if (!videoUri) return null;

  if (Platform.OS === 'web') {
    if (typeof document === 'undefined') return null;
    return new Promise((resolve) => {
      try {
        const video = document.createElement('video');
        video.crossOrigin = 'anonymous';
        video.muted = true;
        video.playsInline = true;
        video.preload = 'metadata';

        const cleanup = () => {
          video.removeAttribute('src');
          video.load();
        };

        const timer = setTimeout(() => {
          cleanup();
          resolve(null);
        }, 5000);

        video.onloadeddata = () => {
          try {
            video.currentTime = Math.min(0.6, (video.duration || 1) / 2);
          } catch {
            clearTimeout(timer);
            cleanup();
            resolve(null);
          }
        };

        video.onseeked = () => {
          clearTimeout(timer);
          try {
            const w = Math.min(video.videoWidth || 360, 480);
            const h = Math.min(video.videoHeight || 640, 854);
            const canvas = document.createElement('canvas');
            canvas.width = w;
            canvas.height = h;
            const ctx = canvas.getContext('2d');
            if (ctx) {
              ctx.drawImage(video, 0, 0, w, h);
              const dataUrl = canvas.toDataURL('image/jpeg', 0.78);
              cleanup();
              resolve(dataUrl);
              return;
            }
          } catch {
            // Tainted CORS video canvas cannot export frame
          }
          cleanup();
          resolve(null);
        };

        video.onerror = () => {
          clearTimeout(timer);
          cleanup();
          resolve(null);
        };

        video.src = videoUri;
      } catch {
        resolve(null);
      }
    });
  }

  try {
    const result = await VideoThumbnails.getThumbnailAsync(videoUri, {
      time: 800,
      quality: 0.75,
    });
    return result?.uri ?? null;
  } catch {
    return null;
  }
}

export async function readValidatedUploadBuffer(
  uri: string,
  maxBytes: number
): Promise<{ buffer?: ArrayBuffer; size?: number; error?: string }> {
  try {
    const response = await fetch(uri);
    const buffer = await response.arrayBuffer();
    if (buffer.byteLength === 0) {
      return { error: tr('Selected media file is empty.') };
    }
    if (buffer.byteLength > maxBytes) {
      const maxMb = Math.round(maxBytes / (1024 * 1024));
      return {
        error: tr('Selected file is too large (max {0} MB allowed).', maxMb),
      };
    }
    return { buffer, size: buffer.byteLength };
  } catch (err) {
    return {
      error:
        err instanceof Error
          ? err.message
          : tr('Could not read selected media file.'),
    };
  }
}
