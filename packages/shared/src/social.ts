/**
 * MehfilAdda's public social profiles — the single place to edit them.
 * Both the marketing website (footer) and the app (Profile screen) read this.
 *
 * Paste the full profile link into `url`. A platform with an empty `url`
 * is simply not shown.
 */

export type SocialPlatform =
  | 'instagram'
  | 'facebook'
  | 'youtube'
  | 'x'
  | 'whatsapp'
  | 'linkedin';

export interface SocialLink {
  platform: SocialPlatform;
  /** Name shown to screen readers and in tooltips. */
  label: string;
  /** Full https link to the profile, e.g. https://www.instagram.com/yourhandle */
  url: string;
}

// TODO: these four currently open each platform's home page because the real
// MehfilAdda handles are not known yet. Replace each `url` with your profile.
export const SOCIAL_LINKS: SocialLink[] = [
  { platform: 'instagram', label: 'Instagram', url: 'https://www.instagram.com/' },
  { platform: 'facebook', label: 'Facebook', url: 'https://www.facebook.com/' },
  { platform: 'youtube', label: 'YouTube', url: 'https://www.youtube.com/' },
  { platform: 'x', label: 'X', url: 'https://x.com/' },
  // WhatsApp: https://wa.me/91XXXXXXXXXX (country code + number, no "+" or spaces)
  { platform: 'whatsapp', label: 'WhatsApp', url: '' },
  { platform: 'linkedin', label: 'LinkedIn', url: '' },
];

/** Only the profiles that have a link filled in. */
export const ACTIVE_SOCIAL_LINKS: SocialLink[] = SOCIAL_LINKS.filter(
  (link) => link.url.trim().length > 0,
);
