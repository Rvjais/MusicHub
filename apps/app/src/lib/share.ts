import { Platform, Share } from 'react-native';
import { appWebUrl } from '@/lib/site';

/**
 * Opens the phone's share menu with a link to an artist's page. Browsers without
 * one copy the link instead, and then this returns true.
 */
export async function shareArtist(artistId: string, stageName: string): Promise<boolean> {
  const url = appWebUrl(`/artist/${artistId}`);
  const text = `${stageName} on MehfilAdda`;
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
