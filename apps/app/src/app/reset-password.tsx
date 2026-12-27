import * as Linking from 'expo-linking';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Platform, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { GlassPressable } from '@/components/glass';
import { BrandLogo } from '@/components/BrandLogo';
import { BrandedLoader } from '@/components/GlassSkeleton';
import { useShowWale } from '@/context/ShowWaleContext';
import { FormScrollView } from '@/components/keyboard';
import { tr } from '@/lib/i18n';

/** Opened from the emailed link. Sits outside (auth) because the link signs the
 * person in, and (auth) sends signed-in users straight to their home screen. */
export default function ResetPasswordScreen() {
  const router = useRouter();
  const url = Linking.useURL();
  const { loading, profile, openRecoveryLink, updatePassword } = useShowWale();
  const [password, setPassword] = useState('');
  const [again, setAgain] = useState('');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // On web, Supabase reads the link itself.
  useEffect(() => {
    if (Platform.OS !== 'web' && url?.includes('access_token=')) {
      void openRecoveryLink(url);
    }
  }, [url, openRecoveryLink]);

  const handleSave = async () => {
    setErrorMsg(null);
    if (password.length < 6) {
      setErrorMsg(tr('Use at least 6 characters.'));
      return;
    }
    if (password !== again) {
      setErrorMsg(tr('The two passwords don’t match.'));
      return;
    }
    setSaving(true);
    const res = await updatePassword(password);
    setSaving(false);
    if (res.error) setErrorMsg(res.error);
    else router.replace('/');
  };

  if (loading) return <BrandedLoader />;

  return (
    <SafeAreaView className="flex-1">
      <FormScrollView
        contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }}
        className="flex-1 px-4 py-6"
      >
        <View className="max-w-md w-full self-center rounded-3xl border border-white/60 dark:border-white/10 bg-white/80 dark:bg-[#241B1F]/80 p-6">
          <BrandLogo size={48} radius={12} />
          <Text className="mt-4 font-display text-2xl font-extrabold text-[#1C1418] dark:text-[#F7F1F3]">
            {profile ? tr('Set a new password') : tr('This link has expired')}
          </Text>
          <Text className="mt-1.5 mb-5 text-sm leading-5 text-[#786C72] dark:text-[#A89BA1]">
            {profile
              ? tr('You’ll use it the next time you sign in.')
              : tr('Reset links work once and only for a short time. Ask for a new one.')}
          </Text>

          {profile && (
            <>
              <TextInput
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                autoComplete="new-password"
                accessibilityLabel={tr('New password')}
                placeholder={tr('New password')}
                placeholderTextColor="#A89BA1"
                className="rounded-2xl border border-white/50 dark:border-white/10 bg-white/60 dark:bg-white/[0.07] px-4 py-3 text-sm text-[#1C1418] dark:text-[#F7F1F3] mb-4"
              />
              <TextInput
                value={again}
                onChangeText={setAgain}
                secureTextEntry
                autoComplete="new-password"
                onSubmitEditing={() => void handleSave()}
                accessibilityLabel={tr('Repeat new password')}
                placeholder={tr('Repeat new password')}
                placeholderTextColor="#A89BA1"
                className="rounded-2xl border border-white/50 dark:border-white/10 bg-white/60 dark:bg-white/[0.07] px-4 py-3 text-sm text-[#1C1418] dark:text-[#F7F1F3] mb-4"
              />
            </>
          )}
          {errorMsg && (
            <Text className="mb-4 text-xs font-semibold text-[#C2390A] dark:text-[#FFAE8C]">
              {tr(errorMsg)}
            </Text>
          )}
          <GlassPressable
            disabled={saving}
            onPress={() =>
              profile ? void handleSave() : router.replace('/forgot-password')
            }
            accessibilityRole="button"
            className="rounded-full bg-[#E11D48] py-3.5 items-center active:opacity-85"
          >
            <Text className="text-xs font-bold text-white">
              {!profile
                ? tr('Send a new link')
                : saving
                  ? tr('Saving...')
                  : tr('Save password')}
            </Text>
          </GlassPressable>
        </View>
      </FormScrollView>
    </SafeAreaView>
  );
}
