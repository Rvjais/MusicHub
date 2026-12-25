import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { GlassPressable } from '@/components/glass';
import { BrandLogo } from '@/components/BrandLogo';
import { useShowWale } from '@/context/ShowWaleContext';
import { FormScrollView } from '@/components/keyboard';

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const { requestPasswordReset } = useShowWale();
  const [email, setEmail] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSend = async () => {
    setErrorMsg(null);
    if (!email.trim()) {
      setErrorMsg('Enter the email you signed up with.');
      return;
    }
    setSending(true);
    const res = await requestPasswordReset(email);
    setSending(false);
    if (res.error) setErrorMsg(res.error);
    else setSent(true);
  };

  return (
    <SafeAreaView className="flex-1">
      <FormScrollView
        contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }}
        className="flex-1 px-4 py-6"
      >
        <View className="max-w-md w-full self-center rounded-3xl border border-white/60 dark:border-white/10 bg-white/80 dark:bg-[#241B1F]/80 p-6">
          <BrandLogo size={48} radius={12} />
          <Text className="mt-4 font-display text-2xl font-extrabold text-[#1C1418] dark:text-[#F7F1F3]">
            {sent ? 'Check your email' : 'Reset your password'}
          </Text>
          <Text className="mt-1.5 mb-5 text-sm leading-5 text-[#786C72] dark:text-[#A89BA1]">
            {sent
              ? `If ${email.trim()} has an account, a link to set a new password is on its way. Check your spam folder too.`
              : 'Enter your email and we’ll send you a link to set a new one.'}
          </Text>

          {!sent && (
            <TextInput
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              keyboardType="email-address"
              returnKeyType="send"
              onSubmitEditing={() => void handleSend()}
              accessibilityLabel="Email address"
              placeholder="you@example.com"
              placeholderTextColor="#A89BA1"
              className="rounded-2xl border border-white/50 dark:border-white/10 bg-white/60 dark:bg-white/[0.07] px-4 py-3 text-sm text-[#1C1418] dark:text-[#F7F1F3] mb-4"
            />
          )}
          {errorMsg && (
            <Text className="mb-4 text-xs font-semibold text-[#C2390A] dark:text-[#FFAE8C]">
              {errorMsg}
            </Text>
          )}
          {!sent && (
            <GlassPressable
              disabled={sending}
              onPress={() => void handleSend()}
              accessibilityRole="button"
              className="rounded-full bg-[#E11D48] py-3.5 items-center active:opacity-85"
            >
              <Text className="text-xs font-bold text-white">
                {sending ? 'Sending...' : 'Send reset link'}
              </Text>
            </GlassPressable>
          )}
          <Pressable
            onPress={() => router.replace('/login')}
            hitSlop={12}
            className="mt-3 self-center py-2"
          >
            <Text className="text-xs font-bold text-[#E11D48] dark:text-[#FF8FA5]">
              Back to sign in
            </Text>
          </Pressable>
        </View>
      </FormScrollView>
    </SafeAreaView>
  );
}
