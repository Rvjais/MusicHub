import type { BookingStatus, UserRole } from './types';

export const PUNJAB_CITIES = [
  'Ludhiana',
  'Chandigarh',
  'Amritsar',
  'Jalandhar',
  'Patiala',
  'Mohali',
  'Bathinda',
  'Phagwara',
  'Hoshiarpur',
  'Moga',
] as const;

/** What artists can say they do. Saved by name, so renaming one orphans old choices. */
export const ARTIST_SUBCATEGORIES = {
  Singer: [
    'Punjabi Folk',
    'Punjabi Pop',
    'Bollywood',
    'Sufi',
    'Ghazal',
    'Qawwali',
    'Classical',
    'Devotional (Kirtan / Jagran)',
    'Rap / Hip-Hop',
    'English / Western',
    'Unplugged / Acoustic',
  ],
  DJ: [
    'Punjabi',
    'Bollywood',
    'EDM / House',
    'Hip-Hop',
    'Techno',
    'Open Format',
    'DJ with Dhol',
    'DJ with Percussion',
  ],
  'Live Band': [
    'Punjabi',
    'Bollywood',
    'Sufi',
    'Rock',
    'Fusion',
    'Jazz / Blues',
    'Acoustic',
    'Brass / Baraat Band',
  ],
  'Dhol Player': ['Solo Dholi', 'Dhol Group', 'Baraat Dhol', 'Nagada', 'Dhol with DJ'],
  'Bhangra Group': [
    'Bhangra',
    'Giddha',
    'Jhumar',
    'Malwai Giddha',
    'Luddi',
    'Gatka',
    'Bollywood Dance',
  ],
  'Stand-up Comedian': [
    'Punjabi',
    'Hindi',
    'English',
    'Clean / Family',
    'Corporate',
    'Mimicry',
    'Improv',
  ],
  Instrumentalist: [
    'Guitar',
    'Keyboard / Piano',
    'Tabla',
    'Flute',
    'Saxophone',
    'Violin',
    'Sitar',
    'Tumbi / Algoza',
    'Percussion',
  ],
  Anchor: [
    'Wedding Anchor',
    'Sangeet Host',
    'Corporate Emcee',
    'Birthday / Kids Host',
    'Game Host',
    'Punjabi',
    'Hindi',
    'English',
  ],
} as const;

export type ArtistCategory = keyof typeof ARTIST_SUBCATEGORIES;

export const ARTIST_CATEGORIES = Object.keys(ARTIST_SUBCATEGORIES) as ArtistCategory[];

export function subcategoriesOf(category: string): readonly string[] {
  return Object.hasOwn(ARTIST_SUBCATEGORIES, category)
    ? ARTIST_SUBCATEGORIES[category as ArtistCategory]
    : [];
}

export const EVENT_TYPES = [
  'Wedding',
  'Sangeet',
  'Reception',
  'Corporate',
  'Private Party',
  'Club Night',
  'Engagement',
  'Mehndi',
  'Jaggo',
  'Birthday',
  'College Fest',
  'Religious Event',
] as const;

export const BUDGET_RANGES = [
  { label: 'All Budgets', min: 0, max: Number.POSITIVE_INFINITY },
  { label: 'Under ₹25,000', min: 0, max: 25000 },
  { label: '₹25,000 – ₹50,000', min: 25000, max: 50000 },
  { label: '₹50,000 – ₹80,000', min: 50000, max: 80000 },
  { label: '₹80,000+', min: 80000, max: Number.POSITIVE_INFINITY },
] as const;

export function formatINR(amount: number): string {
  const num = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `₹${num.toLocaleString('en-IN')}`;
}

/** Starts with Sunday and January, like Date does. */
export interface DateWords {
  weekdays: readonly string[];
  months: readonly string[];
}

let dateLocale = 'en-IN';
let dateWords: DateWords | null = null;

/** The language dates are written in. Pass the words for one that browsers don't know. */
export function setDateLocale(locale: string, words: DateWords | null = null): void {
  dateLocale = locale;
  dateWords = words;
}

export function formatEventDate(isoString: string): string {
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return isoString;
  if (dateWords) {
    const { weekdays, months } = dateWords;
    return `${weekdays[d.getDay()]}, ${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
  }
  return d.toLocaleDateString(dateLocale, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatEventTime(isoString: string): string {
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString(dateLocale, {
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function formatMonth(date: Date): string {
  if (dateWords) return `${dateWords.months[date.getMonth()]} ${date.getFullYear()}`;
  return date.toLocaleDateString(dateLocale, { month: 'long', year: 'numeric' });
}

/** The calendar day of a date where the person is, as YYYY-MM-DD. */
export function toDayKey(date: Date): string {
  const two = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
}

export function formatRelativeTime(isoString: string): string {
  const diffMs = Date.now() - new Date(isoString).getTime();
  const mins = Math.max(0, Math.floor(diffMs / 60000));
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'SW';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

/**
 * Normalizes an Indian mobile number into E.164 (+91XXXXXXXXXX) for Supabase Phone OTP.
 */
export function normalizeIndianPhone(raw: string): string {
  const cleaned = raw.replace(/[\s\-()]/g, '');
  if (!cleaned) return '';
  if (cleaned.startsWith('+')) return cleaned;
  const digits = cleaned.replace(/\D/g, '');
  if (digits.length === 10) return `+91${digits}`;
  if (digits.length === 11 && digits.startsWith('0')) {
    return `+91${digits.slice(1)}`;
  }
  if (digits.length === 12 && digits.startsWith('91')) {
    return `+${digits}`;
  }
  return `+${digits}`;
}

export const MAX_IMAGE_UPLOAD_BYTES = 10 * 1024 * 1024;
export const MAX_VIDEO_UPLOAD_BYTES = 50 * 1024 * 1024;

export function canTransitionBookingStatus(
  from: BookingStatus,
  to: BookingStatus,
  actorRole: UserRole
): boolean {
  if (from === to) return true;
  if (from === 'cancelled' || from === 'completed') return false;
  if (to === 'confirmed') return from === 'pending' && actorRole === 'artist';
  if (to === 'completed') return from === 'confirmed';
  if (to === 'cancelled') return from === 'pending' || from === 'confirmed';
  return false;
}

export function isValidFutureEventDate(
  date: Date,
  referenceMs = Date.now()
): boolean {
  const time = date.getTime();
  if (Number.isNaN(time)) return false;
  return time >= referenceMs - 5 * 60000;
}

export function extractStoragePathFromPublicUrl(
  url: string,
  bucket: 'portfolios' | 'avatars'
): string | null {
  if (!url) return null;
  const marker = `/storage/v1/object/public/${bucket}/`;
  const idx = url.indexOf(marker);
  if (idx === -1) return null;
  const rawPath = url.slice(idx + marker.length).split('?')[0];
  return rawPath ? decodeURIComponent(rawPath) : null;
}
