import AsyncStorage from '@react-native-async-storage/async-storage';
import { colorScheme as nwColorScheme, useColorScheme } from 'nativewind';
import { Platform, useWindowDimensions, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/**
 * MehfilAdda design tokens — "Liquid Glass" surfaces in the logo's palette:
 * rose (#FF375C), gold sparkle (#FCB404) and white, over warm neutrals.
 * Design-only — no backend coupling.
 */

export const palette = {
  // Brand — sampled from the logo
  /** The exact logo rose. Large surfaces, glows, the logo tile. */
  brand: '#FF375C',
  /** Slightly deeper rose: 4.7:1 against white, for filled controls with
   *  small white labels and for rose text on light surfaces. */
  brandStrong: '#E11D48',
  brandDeep: '#BE123C',
  brandSoft: '#FFF0F3',
  /** The logo's sparkle. Ratings, highlights, premium accents. */
  gold: '#FCB404',
  goldSoft: '#FFF8E1',
  // Ink / text
  ink: '#1C1418',
  inkSoft: '#43393E',
  muted: '#786C72',
  faint: '#A89BA1',
  // Surfaces
  canvas: '#FBF7F8',
  // Status
  /** Flare orange-red (a blend of the logo's rose and gold) so emergencies
   *  stay visibly distinct from ordinary rose actions. */
  sos: '#F04E14',
  sosSoft: '#FFF3EC',
  success: '#10B981',
  successSoft: '#ECFDF5',
  white: '#FFFFFF',
} as const;

/** Full-screen mesh gradient (top → bottom) for ScreenBackground. */
export const meshGradient = {
  colors: ['#FFE9EE', '#FFF8F9', '#FFF6E3'] as const,
  locations: [0, 0.55, 1] as const,
  start: { x: 0.1, y: 0 },
  end: { x: 0.9, y: 1 },
};

/** Rose gradient for primary buttons / highlight surfaces. */
export const brandGradient = {
  colors: ['#FF4D6D', '#E11D48', '#C8143F'] as const,
  start: { x: 0, y: 0 },
  end: { x: 1, y: 1 },
};

/** Translucent frosted-glass fills (over the mesh background). */
export const glassFill = {
  strong: 'rgba(255,255,255,0.82)',
  card: 'rgba(255,255,255,0.72)',
  soft: 'rgba(255,255,255,0.55)',
  tinted: 'rgba(255,240,243,0.72)',
} as const;

export const glassBorder = {
  hairline: 'rgba(28,20,24,0.07)',
  highlight: 'rgba(255,255,255,0.75)',
} as const;

/**
 * A soft drop shadow. Android's own `elevation` shadow shows through see-through
 * surfaces as a grey frame inside the card, so Android gets the same CSS-style
 * shadow as the web, which is only drawn outside the box.
 */
export function dropShadow(s: {
  shadowColor: string;
  shadowOpacity: number;
  shadowRadius: number;
  shadowOffset: { width: number; height: number };
}): ViewStyle {
  if (Platform.OS !== 'android') return s;
  const alpha = Math.round(s.shadowOpacity * 255)
    .toString(16)
    .padStart(2, '0');
  return {
    boxShadow: [
      {
        offsetX: s.shadowOffset.width,
        offsetY: s.shadowOffset.height,
        blurRadius: s.shadowRadius,
        color: `${s.shadowColor}${alpha}`,
      },
    ],
  };
}

/** Soft depth shadows (iOS-like). Spread as a style object. */
export const shadow = {
  sm: dropShadow({
    shadowColor: '#2D2428',
    shadowOpacity: 0.06,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
  }),
  md: dropShadow({
    shadowColor: '#2D2428',
    shadowOpacity: 0.1,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 10 },
  }),
  lg: dropShadow({
    shadowColor: '#1C1418',
    shadowOpacity: 0.14,
    shadowRadius: 34,
    shadowOffset: { width: 0, height: 18 },
  }),
  brand: dropShadow({
    shadowColor: '#FF375C',
    shadowOpacity: 0.32,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 10 },
  }),
} as const;

export const radius = {
  sm: 12,
  md: 18,
  lg: 24,
  xl: 30,
  pill: 999,
} as const;

/** Layout breakpoints (logical px of the app viewport). */
export const breakpoints = {
  tablet: 700,
  desktop: 1000,
} as const;

export const SIDEBAR_WIDTH = 248;
export const CONTENT_MAX_WIDTH = 1180;
/** The floating bottom tab bar (phones and tablets). */
export const TAB_BAR_HEIGHT = 62;

export interface Responsive {
  width: number;
  height: number;
  isTablet: boolean;
  isDesktop: boolean;
  /** Suggested column count for responsive card grids. */
  columns: number;
}

/**
 * Responsive helper driven by the live viewport. Used for structural layout
 * (sidebar vs bottom tabs, grid columns) where NativeWind breakpoints are
 * less reliable across RN + web.
 */
export function useResponsive(): Responsive {
  const { width, height } = useWindowDimensions();
  const isTablet = width >= breakpoints.tablet;
  const isDesktop = width >= breakpoints.desktop;
  const columns = isDesktop ? 3 : isTablet ? 2 : 1;
  return { width, height, isTablet, isDesktop, columns };
}

/** Gap between the floating tab bar and the bottom of the screen. */
export function useTabBarOffset(): number {
  return Math.max(useSafeAreaInsets().bottom, 10);
}

/** Room a tab screen leaves at its end so the floating bar never covers content. */
export function useTabBarSpace(): number {
  const offset = useTabBarOffset();
  const { isDesktop } = useResponsive();
  return isDesktop ? 0 : TAB_BAR_HEIGHT + offset + 8;
}

/* ------------------------------------------------------------------ */
/* Theme: light "Rose Glass" + dark "Night Mehfil"                     */
/* ------------------------------------------------------------------ */

export interface AppTheme {
  isDark: boolean;
  /** Primary text / icon colour. */
  ink: string;
  inkSoft: string;
  muted: string;
  faint: string;
  /** Opaque page colour behind the mesh. */
  page: string;
  mesh: readonly [string, string, string];
  orbA: readonly [string, string];
  orbB: readonly [string, string];
  /** Translucent glass fills. */
  fill: { strong: string; card: string; soft: string; tinted: string };
  /** Near-opaque fallback where backdrop blur is unavailable (Android). */
  barSolid: string;
  bar: string;
  hairline: string;
  highlight: string;
  brandSoft: string;
  brandSoftBorder: string;
  accentText: string;
  hover: string;
  skeleton: string;
  blurTint: 'light' | 'dark';
}

export const lightTheme: AppTheme = {
  isDark: false,
  ink: palette.ink,
  inkSoft: palette.inkSoft,
  muted: palette.muted,
  faint: palette.faint,
  page: '#FFF8F9',
  mesh: ['#FFE9EE', '#FFF8F9', '#FFF6E3'],
  orbA: ['rgba(255,55,92,0.22)', 'rgba(255,55,92,0)'],
  orbB: ['rgba(252,180,4,0.20)', 'rgba(252,180,4,0)'],
  fill: glassFill,
  barSolid: 'rgba(255,255,255,0.96)',
  bar: 'rgba(255,255,255,0.62)',
  hairline: glassBorder.hairline,
  highlight: glassBorder.highlight,
  brandSoft: palette.brandSoft,
  brandSoftBorder: '#FFC9D3',
  accentText: palette.brandStrong,
  hover: 'rgba(28,20,24,0.04)',
  skeleton: 'rgba(168,155,161,0.25)',
  blurTint: 'light',
};

export const darkTheme: AppTheme = {
  isDark: true,
  ink: '#F7F1F3',
  inkSoft: '#DACFD4',
  muted: '#A89BA1',
  faint: '#786C72',
  page: '#100B0D',
  mesh: ['#26101A', '#100B0D', '#1C1509'],
  orbA: ['rgba(255,55,92,0.26)', 'rgba(255,55,92,0)'],
  orbB: ['rgba(252,180,4,0.14)', 'rgba(252,180,4,0)'],
  fill: {
    strong: 'rgba(36,27,31,0.92)',
    card: 'rgba(36,27,31,0.78)',
    soft: 'rgba(255,255,255,0.07)',
    tinted: 'rgba(255,55,92,0.18)',
  },
  barSolid: 'rgba(21,15,18,0.97)',
  bar: 'rgba(21,15,18,0.66)',
  hairline: 'rgba(255,255,255,0.09)',
  highlight: 'rgba(255,255,255,0.10)',
  brandSoft: 'rgba(255,55,92,0.20)',
  brandSoftBorder: 'rgba(255,55,92,0.45)',
  accentText: '#FF8FA5',
  hover: 'rgba(255,255,255,0.06)',
  skeleton: 'rgba(168,155,161,0.18)',
  blurTint: 'dark',
};

const THEME_STORAGE_KEY = 'showwale_theme_v1';

/** Reactive theme (re-renders the caller when the scheme flips). */
export function useAppTheme(): AppTheme {
  const { colorScheme } = useColorScheme();
  return colorScheme === 'dark' ? darkTheme : lightTheme;
}

/** Restore the saved theme once at app start (defaults to light). */
export async function initTheme(): Promise<void> {
  try {
    const saved = await AsyncStorage.getItem(THEME_STORAGE_KEY);
    nwColorScheme.set(saved === 'dark' ? 'dark' : 'light');
  } catch {
    nwColorScheme.set('light');
  }
}

export function setThemeMode(mode: 'light' | 'dark'): void {
  nwColorScheme.set(mode);
  void AsyncStorage.setItem(THEME_STORAGE_KEY, mode).catch(() => undefined);
}
