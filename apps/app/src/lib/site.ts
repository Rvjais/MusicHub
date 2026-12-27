import { Platform } from 'react-native';

/**
 * Where the web app lives. Links in account emails open here, because an email
 * can be read on any device. When the site moves to its own domain, set
 * EXPO_PUBLIC_APP_WEB_URL (or change this line) and add the new address under
 * Supabase > Authentication > URL Configuration.
 */
const APP_WEB_URL = (
  process.env.EXPO_PUBLIC_APP_WEB_URL || 'https://music-hub-swart.vercel.app/app'
).replace(/\/$/, '');

/** The full address of one of the app's screens, for an email or to share. */
export function appWebUrl(path: string): string {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    const { hostname, origin } = window.location;
    // A link to localhost only works on the computer running the code.
    if (hostname !== 'localhost' && hostname !== '127.0.0.1') {
      return `${origin}${process.env.EXPO_BASE_URL ?? ''}${path}`;
    }
  }
  return `${APP_WEB_URL}${path}`;
}

export type EmailLinkResult = 'ok' | 'expired' | null;

/** Supabase puts the outcome after the # and then clears it, so read it at once. */
function readEmailLink(): EmailLinkResult {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.hash.slice(1));
  if (params.get('error') || params.get('error_code')) return 'expired';
  return params.get('access_token') ? 'ok' : null;
}

/** How the emailed link that opened this page turned out, if one did. */
export const emailLinkResult: EmailLinkResult = readEmailLink();
