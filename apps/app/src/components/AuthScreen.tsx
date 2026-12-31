import { Link, useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import {
  Briefcase,
  Eye,
  EyeOff,
  Music2,
  ShieldAlert,
  type LucideIcon,
} from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useState } from 'react';
import {
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputInstance,
  type TextInputProps,
  type TextStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { UserRole } from '@showwale/shared';
import artistPhoto from '@/assets/images/auth-artist.webp';
import managerPhoto from '@/assets/images/auth-manager.webp';
import { BrandLogo } from '@/components/BrandLogo';
import { GlassPressable } from '@/components/glass';
import { FormScrollView } from '@/components/keyboard';
import { Reveal, Tap } from '@/components/motion';
import { shadow, useAppTheme, useResponsive } from '@/theme/glass';
import { LanguagePicker } from '@/components/LanguagePicker';
import { tr } from '@/lib/i18n';

const SIDES = {
  artist: {
    photo: artistPhoto,
    Icon: Music2,
  },
  manager: {
    photo: managerPhoto,
    Icon: Briefcase,
  },
} as const;

/** `/login` and `/register` are for event managers unless `?role=artist` is set. */
export const roleFromParam = (role?: string): UserRole =>
  role === 'artist' ? 'artist' : 'manager';

/** `#RRGGBB` at the given opacity, so a fade ends in exactly the page's colour. */
const withAlpha = (hex: string, alpha: number) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${alpha})`;
};

// Darkens the photo so the white name on it stays readable on any picture.
const PHOTO_SHADE = ['rgba(20,10,14,0.72)', 'rgba(20,10,14,0.58)', 'rgba(20,10,14,0)'] as const;
const ON_PHOTO: TextStyle = {
  textShadowColor: 'rgba(0,0,0,0.5)',
  textShadowOffset: { width: 0, height: 1 },
  textShadowRadius: 10,
};

/**
 * Sign-in and sign-up. One page, no card: the photo runs into the page colour
 * and the form sits straight on it. On wide screens the photo stands beside it.
 */
export function AuthScreen({
  role,
  title,
  subtitle,
  onSwitchRole,
  children,
}: {
  role: UserRole;
  title: string;
  subtitle?: string;
  /** Shows the manager / artist switch above the form. */
  onSwitchRole?: () => void;
  children: React.ReactNode;
}) {
  const { width, height } = useResponsive();
  const insets = useSafeAreaInsets();
  const theme = useAppTheme();
  const focused = useIsFocused();
  const [pastPhoto, setPastPhoto] = useState(false);
  const wide = width >= 860;
  const { photo } = SIDES[role];
  const photoHeight = Math.round(Math.min(Math.max(height * 0.38, 290), 350));
  const clear = withAlpha(theme.page, 0);

  const brand = (
    <>
      <BrandLogo size={wide ? 88 : 58} radius={wide ? 24 : 16} />
      <Text
        className={`font-display font-extrabold text-white ${wide ? 'mt-3 text-4xl' : 'mt-2.5 text-3xl'}`}
        style={ON_PHOTO}
      >
        MehfilAdda
      </Text>
      <Text className="mt-1 text-center text-sm font-bold text-white" style={ON_PHOTO}>
        {role === 'artist'
          ? tr('Get booked for shows near you')
          : tr('Book live artists for your event')}
      </Text>
    </>
  );

  const form = (
    <Reveal>
      <Text
        accessibilityRole="header"
        className="font-display text-2xl font-extrabold text-[#1C1418] dark:text-[#F7F1F3]"
      >
        {tr(title)}
      </Text>
      {subtitle && (
        <Text className="mt-1 text-sm leading-5 text-[#786C72] dark:text-[#A89BA1]">
          {tr(subtitle)}
        </Text>
      )}
      <View className="h-4" />
      {onSwitchRole && <RoleSwitch role={role} onSwitch={onSwitchRole} />}
      {children}
    </Reveal>
  );

  if (wide) {
    return (
      <View style={{ flex: 1, flexDirection: 'row', backgroundColor: theme.page }}>
        <View className="items-center justify-center overflow-hidden px-8" style={{ width: '46%' }}>
          <Image
            source={photo}
            resizeMode="cover"
            accessible={false}
            style={[StyleSheet.absoluteFill, { width: '100%', height: '100%' }]}
          />
          <LinearGradient
            colors={['rgba(20,10,14,0.5)', 'rgba(20,10,14,0.64)']}
            style={StyleSheet.absoluteFill}
          />
          {/* The photo's edge melts into the page beside it. */}
          <LinearGradient
            colors={[clear, clear, theme.page]}
            locations={[0, 0.74, 1]}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={StyleSheet.absoluteFill}
          />
          {brand}
        </View>
        <FormScrollView
          className="flex-1"
          contentContainerStyle={{
            flexGrow: 1,
            justifyContent: 'center',
            paddingHorizontal: 40,
            paddingVertical: 40,
          }}
        >
          <View className="w-full self-center" style={{ maxWidth: 440 }}>
            <View className="mb-6">
              <LanguagePicker />
            </View>
            {form}
          </View>
        </FormScrollView>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: theme.page }}>
      {/* White clock and battery while they sit on the photo. */}
      {focused && <StatusBar style={pastPhoto && !theme.isDark ? 'dark' : 'light'} />}
      <FormScrollView
        className="flex-1"
        scrollEventThrottle={32}
        onScroll={(event) => {
          const past = event.nativeEvent.contentOffset.y > photoHeight - insets.top - 90;
          if (past !== pastPhoto) setPastPhoto(past);
        }}
        contentContainerStyle={{ flexGrow: 1, paddingBottom: insets.bottom + 28 }}
      >
        <View style={{ height: photoHeight }}>
          <Image
            source={photo}
            resizeMode="cover"
            accessible={false}
            style={[StyleSheet.absoluteFill, { width: '100%', height: '100%' }]}
          />
          <LinearGradient
            colors={PHOTO_SHADE}
            locations={[0, 0.66, 1]}
            style={StyleSheet.absoluteFill}
          />
          {/* The photo runs out into the page colour, so nothing looks boxed in. */}
          <LinearGradient
            colors={[clear, clear, withAlpha(theme.page, 0.74), theme.page]}
            locations={[0, 0.58, 0.86, 1]}
            style={StyleSheet.absoluteFill}
          />
          <View className="items-center px-5" style={{ paddingTop: insets.top + 12 }}>
            <LanguagePicker onPhoto />
            <View className="mt-5 items-center">{brand}</View>
          </View>
        </View>

        <View className="w-full self-center px-6" style={{ maxWidth: 480 }}>
          {form}
        </View>
      </FormScrollView>
      {/* Keeps the form from sliding under the clock once the photo is gone. */}
      {pastPhoto && insets.top > 0 && (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: 0,
            height: insets.top,
            backgroundColor: theme.page,
          }}
        />
      )}
    </View>
  );
}

/** Event manager or artist: which kind of account the form is for. */
function RoleSwitch({ role, onSwitch }: { role: UserRole; onSwitch: () => void }) {
  return (
    <View
      accessibilityRole="tablist"
      className="mb-4 flex-row rounded-full border border-[#EFE3E7] dark:border-white/10 bg-[#F7EDF0] dark:bg-white/[0.06] p-1"
    >
      {(['manager', 'artist'] as const).map((side) => {
        const active = side === role;
        const Icon = SIDES[side].Icon;
        return (
          <Tap
            key={side}
            onPress={active ? undefined : onSwitch}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            className={`flex-1 flex-row items-center justify-center gap-2 rounded-full py-2.5 ${
              active ? 'bg-white dark:bg-white/[0.16]' : ''
            }`}
            style={active ? shadow.sm : undefined}
          >
            <Icon size={15} color={active ? '#E11D48' : '#A89BA1'} />
            <Text
              className={`text-[13px] font-bold ${
                active
                  ? 'text-[#1C1418] dark:text-[#F7F1F3]'
                  : 'text-[#786C72] dark:text-[#A89BA1]'
              }`}
            >
              {side === 'artist' ? tr('Artist') : tr('Event Manager')}
            </Text>
          </Tap>
        );
      })}
    </View>
  );
}

// The box around the field shows focus instead of the browser's own outline.
const noOutline = Platform.OS === 'web' ? ({ outlineStyle: 'none' } as unknown as TextStyle) : null;

export function AuthField({
  label,
  icon: Icon,
  password = false,
  hint,
  inputRef,
  ...input
}: TextInputProps & {
  label: string;
  icon: LucideIcon;
  /** Hides the text, with a button to show it. */
  password?: boolean;
  hint?: string;
  inputRef?: React.Ref<TextInputInstance>;
}) {
  const [focused, setFocused] = useState(false);
  const [shown, setShown] = useState(false);
  const EyeIcon = shown ? EyeOff : Eye;

  return (
    <View className="mb-3.5">
      <Text className="mb-1.5 text-xs font-bold text-[#594E54] dark:text-[#DACFD4]">
        {tr(label)}
      </Text>
      <View
        className={`flex-row items-center rounded-2xl border bg-white dark:bg-white/[0.07] pl-4 ${
          focused ? 'border-[#E11D48]' : 'border-[#E6DADF] dark:border-white/15'
        }`}
      >
        <Icon size={17} color={focused ? '#E11D48' : '#A89BA1'} />
        <TextInput
          ref={inputRef}
          accessibilityLabel={tr(label)}
          placeholderTextColor="#A89BA1"
          secureTextEntry={password && !shown}
          {...input}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={noOutline}
          className="flex-1 min-w-0 px-3 py-3.5 text-sm text-[#1C1418] dark:text-[#F7F1F3]"
        />
        {password && (
          <Pressable
            onPress={() => setShown((v) => !v)}
            accessibilityRole="button"
            accessibilityLabel={shown ? tr('Hide password') : tr('Show password')}
            className="px-4 py-3.5 active:opacity-60"
          >
            <EyeIcon size={17} color="#A89BA1" />
          </Pressable>
        )}
      </View>
      {hint && <Text className="mt-1 text-[11px] text-[#786C72] dark:text-[#A89BA1]">{tr(hint)}</Text>}
    </View>
  );
}

export function AuthError({ children }: { children: string }) {
  return (
    <View
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      className="mb-3.5 flex-row items-start gap-2 rounded-2xl bg-[#FFF3EC] dark:bg-[#F04E14]/15 border border-[#FFD3BF] dark:border-[#F04E14]/40 p-3"
    >
      <ShieldAlert size={16} color="#C2390A" />
      <Text className="flex-1 text-xs font-semibold leading-4 text-[#C2390A] dark:text-[#FFAE8C]">
        {children}
      </Text>
    </View>
  );
}

export function AuthButton({
  children,
  disabled,
  onPress,
}: {
  children: string;
  disabled?: boolean;
  onPress: () => void;
}) {
  return (
    <GlassPressable
      disabled={disabled}
      onPress={onPress}
      accessibilityRole="button"
      className={`items-center rounded-full bg-[#E11D48] py-4 active:opacity-90 ${disabled ? 'opacity-70' : ''}`}
    >
      <Text className="text-sm font-bold text-white">{children}</Text>
    </GlassPressable>
  );
}

/** The way to the other page: sign in from sign-up, sign up from sign-in. */
export function AuthFooter({ page, role }: { page: 'login' | 'register'; role: UserRole }) {
  const signingIn = page === 'login';

  return (
    <View className="mt-3 flex-row flex-wrap items-center justify-center gap-x-1.5">
      <Text className="text-xs text-[#786C72] dark:text-[#A89BA1]">
        {signingIn ? tr('New to MehfilAdda?') : tr('Already have an account?')}
      </Text>
      <Link
        href={{ pathname: signingIn ? '/register' : '/login', params: { role } }}
        replace
        asChild
      >
        <Pressable hitSlop={10} accessibilityRole="link" className="py-2">
          <Text className="text-xs font-bold text-[#E11D48] dark:text-[#FF8FA5]">
            {signingIn ? tr('Create an account') : tr('Sign in')}
          </Text>
        </Pressable>
      </Link>
    </View>
  );
}
