import { useLocalSearchParams, useRouter } from 'expo-router';
import { CheckCircle2, MailCheck, MailWarning } from 'lucide-react-native';
import React, { useState } from 'react';
import { Linking, Platform, Pressable, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { GlassPressable } from '@/components/glass';
import { BrandedLoader } from '@/components/GlassSkeleton';
import { FormScrollView } from '@/components/keyboard';
import { useShowWale } from '@/context/ShowWaleContext';
import { emailLinkResult } from '@/lib/site';
import { tr } from '@/lib/i18n';

const onAndroidBrowser =
  Platform.OS === 'web' && typeof navigator !== 'undefined' && /android/i.test(navigator.userAgent);

/**
 * Shown after signing up ("check your email") and again when the emailed link is
 * opened. Sits outside (auth), which sends signed-in people straight home.
 */
export default function EmailVerificationScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ email?: string; role?: string }>();
  const { loading, profile, resendVerification } = useShowWale();
  const [email, setEmail] = useState(params.email ?? '');
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);

  // An address means they just signed up, so an earlier link no longer matters.
  const link = params.email ? null : emailLinkResult;
  const verified = link === 'ok' || Boolean(profile);
  if (loading && link === 'ok') return <BrandedLoader label={tr('Verifying your email…')} />;

  const expired = !verified && link === 'expired';
  const Icon = verified ? CheckCircle2 : expired ? MailWarning : MailCheck;
  const title = verified
    ? tr('Your email is verified')
    : expired
      ? tr('This link no longer works')
      : tr('Check your email');
  const text = verified
    ? tr('Your MehfilAdda account is ready to use.')
    : expired
      ? tr('It has expired or was already used. If you have verified before, just sign in. Otherwise, send a new link.')
      : tr('We sent a link to {0}. Open it to verify your account, then sign in. Check your spam folder too.', params.email || tr('your email address'));

  const handleResend = async () => {
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setResult({ ok: false, text: tr('Enter the email you signed up with.') });
      return;
    }
    setSending(true);
    setResult(null);
    const { error } = await resendVerification(email);
    setSending(false);
    setResult(
      error
        ? { ok: false, text: error }
        : { ok: true, text: tr('If this account still needs verifying, a new link is on its way.') }
    );
  };

  return (
    <SafeAreaView className="flex-1">
      <FormScrollView
        contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }}
        className="flex-1 px-4 py-6"
      >
        <View className="max-w-md w-full self-center rounded-3xl border border-white/60 dark:border-white/10 bg-white/80 dark:bg-[#241B1F]/80 p-6">
          <View
            className={`h-14 w-14 rounded-2xl items-center justify-center ${
              verified ? 'bg-[#ECFDF5] dark:bg-[#10B981]/15' : 'bg-[#FFF0F3] dark:bg-[#E11D48]/20'
            }`}
          >
            <Icon size={26} color={verified ? '#10B981' : '#E11D48'} />
          </View>
          <Text className="mt-4 font-display text-2xl font-extrabold text-[#1C1418] dark:text-[#F7F1F3]">
            {tr(title)}
          </Text>
          <Text className="mt-1.5 mb-5 text-sm leading-5 text-[#786C72] dark:text-[#A89BA1]">
            {tr(text)}
          </Text>

          {verified ? (
            <>
              <GlassPressable
                onPress={() => router.replace(profile ? '/' : '/login')}
                accessibilityRole="button"
                className="rounded-full bg-[#E11D48] py-3.5 items-center active:opacity-85"
              >
                <Text className="text-xs font-bold text-white">
                  {profile ? tr('Continue to MehfilAdda') : tr('Sign in')}
                </Text>
              </GlassPressable>
              {onAndroidBrowser && (
                <Pressable
                  onPress={() => void Linking.openURL('showwale://login')}
                  accessibilityRole="button"
                  className="mt-3 rounded-full border border-[#ECE3E6] dark:border-white/15 py-3.5 items-center active:opacity-80"
                >
                  <Text className="text-xs font-bold text-[#594E54] dark:text-[#DACFD4]">
                    {tr('Open the Android app')}
                  </Text>
                </Pressable>
              )}
            </>
          ) : (
            <>
              {(expired || !params.email) && (
                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="email"
                  keyboardType="email-address"
                  accessibilityLabel={tr('Email address')}
                  placeholder="you@example.com"
                  placeholderTextColor="#A89BA1"
                  className="rounded-2xl border border-white/50 dark:border-white/10 bg-white/60 dark:bg-white/[0.07] px-4 py-3 text-sm text-[#1C1418] dark:text-[#F7F1F3] mb-4"
                />
              )}
              <GlassPressable
                onPress={() =>
                  router.replace({ pathname: '/login', params: { role: params.role } })
                }
                accessibilityRole="button"
                className="rounded-full bg-[#E11D48] py-3.5 items-center active:opacity-85"
              >
                <Text className="text-xs font-bold text-white">{tr('Go to sign in')}</Text>
              </GlassPressable>
              <Pressable
                disabled={sending}
                onPress={() => void handleResend()}
                accessibilityRole="button"
                className="mt-3 rounded-full border border-[#ECE3E6] dark:border-white/15 py-3.5 items-center active:opacity-80"
              >
                <Text className="text-xs font-bold text-[#594E54] dark:text-[#DACFD4]">
                  {sending ? tr('Sending...') : tr('Send the link again')}
                </Text>
              </Pressable>
              {result && (
                <Text
                  accessibilityLiveRegion="polite"
                  className={`mt-4 text-center text-xs font-semibold ${
                    result.ok
                      ? 'text-[#047857] dark:text-[#6EE7B7]'
                      : 'text-[#C2390A] dark:text-[#FFAE8C]'
                  }`}
                >
                  {tr(result.text)}
                </Text>
              )}
            </>
          )}
        </View>
      </FormScrollView>
    </SafeAreaView>
  );
}
