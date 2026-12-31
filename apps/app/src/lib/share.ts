import { Platform, Share } from 'react-native';
import type { MediaRef } from '@/lib/media';
import { appWebUrl } from '@/lib/site';

/** A link to an artist's page. True when it was copied instead of shared. */
export const shareArtist = (artistId: string, stageName: string) =>
  shareLink(appWebUrl(`/artist/${artistId}`), `${stageName} on MehfilAdda`);

/** A link to one reel or photo. True when it was copied instead of shared. */
export const shareMedia = (media: MediaRef, stageName: string) =>
  shareLink(
    appWebUrl(`/media/${media.artistId}?url=${encodeURIComponent(media.url)}`),
    `${stageName} on MehfilAdda`
  );

/**
 * Opens the phone's share menu. Browsers without one copy the link instead, and
 * then this returns true.
 */
async function shareLink(url: string, text: string): Promise<boolean> {
  try {
    if (Platform.OS !== 'web') {
      await Share.share({ message: `${text}\n${url}` });
    } else if (typeof navigator.share === 'function') {
      await navigator.share({ title: text, url });
    } else {
      await navigator.clipboard.writeText(url);
      return true;
    }
  } catch {
    // They closed the share menu.
  }
  return false;
}
