import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';
import { formatRelativeTime, setDateLocale } from '@showwale/shared';
import { TRANSLATIONS } from '@/lib/translations';

export type Language = 'en' | 'pa' | 'hi';

/** Each language in its own words, so people can find theirs. */
export const LANGUAGES: { code: Language; name: string }[] = [
  { code: 'en', name: 'English' },
  { code: 'pa', name: 'ਪੰਜਾਬੀ' },
  { code: 'hi', name: 'हिन्दी' },
];

const PUNJABI_DATES = {
  weekdays: ['ਐਤ', 'ਸੋਮ', 'ਮੰਗਲ', 'ਬੁੱਧ', 'ਵੀਰ', 'ਸ਼ੁੱਕਰ', 'ਸ਼ਨੀ'],
  months: [
    'ਜਨਵਰੀ',
    'ਫ਼ਰਵਰੀ',
    'ਮਾਰਚ',
    'ਅਪ੍ਰੈਲ',
    'ਮਈ',
    'ਜੂਨ',
    'ਜੁਲਾਈ',
    'ਅਗਸਤ',
    'ਸਤੰਬਰ',
    'ਅਕਤੂਬਰ',
    'ਨਵੰਬਰ',
    'ਦਸੰਬਰ',
  ],
};

const STORAGE_KEY = 'mehfiladda-language';
const onWeb = Platform.OS === 'web';

let language: Language = 'en';
let ready = false;
const listeners = new Set<() => void>();

function apply(next: string | null): void {
  language = next === 'pa' || next === 'hi' ? next : 'en';
  ready = true;
  // Chrome has no Punjabi dates, so those are spelled out here.
  if (language === 'pa') setDateLocale('en-IN', PUNJABI_DATES);
  else setDateLocale(`${language}-IN`);
  if (onWeb && typeof document !== 'undefined') document.documentElement.lang = language;
  listeners.forEach((listener) => listener());
}

if (onWeb) {
  let saved: string | null = null;
  try {
    saved = window.localStorage.getItem(STORAGE_KEY);
  } catch {
    // Storage is blocked, or this is running outside a browser.
  }
  apply(saved);
} else {
  void AsyncStorage.getItem(STORAGE_KEY).then(apply, () => apply(null));
}

export function setLanguage(next: Language): void {
  if (next === language) return;
  apply(next);
  void AsyncStorage.setItem(STORAGE_KEY, next).catch(() => undefined);
}

/** The chosen language, or null while it is still being read from the phone. */
export function useLanguage(): Language | null {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => (ready ? language : null),
    () => 'en'
  );
}

/**
 * The text in the chosen language, with {0}, {1}... filled in. Text without a
 * translation stays as it is, so it is safe to pass names and saved values.
 * Call it while drawing the screen: the root layout redraws everything when the
 * language changes.
 */
export function tr(text: string, ...values: (string | number)[]): string {
  const row = language !== 'en' && Object.hasOwn(TRANSLATIONS, text) ? TRANSLATIONS[text] : null;
  const found = row ? row[language === 'pa' ? 0 : 1] : text;
  return values.length === 0
    ? found
    : found.replace(/\{(\d)\}/g, (_, i: string) => String(values[Number(i)] ?? ''));
}

/** "5m ago", in the chosen language. */
export function timeAgo(isoString: string): string {
  const text = formatRelativeTime(isoString);
  const [, count, unit] = /^(\d+)([mhd]) ago$/.exec(text) ?? [];
  return count ? tr(`{0}${unit} ago`, count) : tr(text);
}
