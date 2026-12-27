import { Link } from 'expo-router';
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
import { SafeAreaView } from 'react-native-safe-area-context';
import type { UserRole } from '@showwale/shared';
import artistPhoto from '@/assets/images/auth-artist.webp';
import managerPhoto from '@/assets/images/auth-manager.webp';
import { BrandLogo } from '@/components/BrandLogo';
import { GlassPressable } from '@/components/glass';
import { FormScrollView } from '@/components/keyboard';
import { shadow, useResponsive } from '@/theme/glass';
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

/** The card around sign-in and sign-up: a photo above the form, or beside it on wide screens. */
export function AuthScreen({
  role,
  title,
  subtitle,
  children,
}: {
  role: UserRole;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  const { width } = useResponsive();
  const wide = width >= 860;
  const { photo } = SIDES[role];

  return (
    <SafeAreaView className="flex-1">
      <FormScrollView
        className="flex-1"
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: 'center',
          paddingHorizontal: wide ? 32 : 14,
          paddingVertical: wide ? 32 : 14,
        }}
      >
        <View
          className="w-full self-center rounded-[28px] overflow-hidden border border-white/60 dark:border-white/10 bg-white/90 dark:bg-[#241B1F]/90"
          style={[
            shadow.lg,
            wide
              ? { maxWidth: 960, minHeight: 620, flexDirection: 'row' }
              : { maxWidth: 460 },
          ]}
        >
          <View
            className="bg-[#1D1519] overflow-hidden items-center justify-center"
            style={wide ? { width: '46%' } : { height: 196 }}
          >
            <Image
              source={photo}
              resizeMode="cover"
              accessible={false}
              style={[StyleSheet.absoluteFill, { width: '100%', height: '100%' }]}
            />
            <LinearGradient
              colors={['rgba(20,10,14,0.45)', 'rgba(20,10,14,0.65)']}
              style={StyleSheet.absoluteFill}
            />
            <BrandLogo size={wide ? 88 : 68} radius={wide ? 24 : 18} />
            <Text
              className={`mt-3 font-display font-extrabold text-white ${wide ? 'text-4xl' : 'text-3xl'}`}
            >
              MehfilAdda
            </Text>
          </View>

          <View className={wide ? 'flex-1 justify-center p-10' : 'p-5 pt-6'}>
            <View className="mb-4">
              <LanguagePicker />
            </View>
            <Text
              accessibilityRole="header"
              className={`font-display text-2xl font-extrabold text-[#1C1418] dark:text-[#F7F1F3] ${subtitle ? '' : 'mb-5'}`}
            >
              {tr(title)}
            </Text>
            {subtitle && (
              <Text className="mt-1 mb-5 text-sm leading-5 text-[#786C72] dark:text-[#A89BA1]">
                {tr(subtitle)}
              </Text>
            )}
            {children}
          </View>
        </View>
      </FormScrollView>
    </SafeAreaView>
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

/** The two ways out of the page: sign in or sign up, then the other kind of account. */
export function AuthFooter({
  page,
  role,
  onSwitchRole,
}: {
  page: 'login' | 'register';
  role: UserRole;
  onSwitchRole: () => void;
}) {
  const signingIn = page === 'login';
  const other = role === 'artist' ? 'manager' : 'artist';
  const OtherIcon = SIDES[other].Icon;

  return (
    <>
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

      <View className="my-3 h-px bg-[#EEE5E8] dark:bg-white/10" />

      <Pressable
        onPress={onSwitchRole}
        accessibilityRole="button"
        className="flex-row items-center justify-center gap-2 rounded-full border border-[#E6DADF] dark:border-white/15 bg-white dark:bg-white/[0.07] py-3.5 active:opacity-75"
      >
        <OtherIcon size={16} color="#E11D48" />
        <Text className="text-sm font-bold text-[#1C1418] dark:text-[#F7F1F3]">
          {tr('{0} as an {1}', signingIn ? tr('Sign in') : tr('Sign up'), other === 'artist' ? tr('Artist') : tr('Event Manager'))}
        </Text>
      </Pressable>
    </>
  );
}
