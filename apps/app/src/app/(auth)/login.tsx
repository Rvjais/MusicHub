import { Link, useRouter } from 'expo-router';
import {
  KeyRound,
  ShieldAlert,
  Sparkles,
} from 'lucide-react-native';
import React, { useState } from 'react';
import {
  Pressable,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { GlassPressable } from '@/components/glass';
import { BrandLogo } from '@/components/BrandLogo';
import { StageReveal } from '@/components/MusicMotion';
import { useShowWale } from '@/context/ShowWaleContext';
import { dropShadow } from '@/theme/glass';
import { FormScrollView } from '@/components/keyboard';

const authShadow = dropShadow({
  shadowColor: '#2D2428',
  shadowOpacity: 0.1,
  shadowRadius: 22,
  shadowOffset: { width: 0, height: 12 },
});

export default function LoginScreen() {
  const router = useRouter();
  const { signInWithEmail } = useShowWale();

  // Sign-in is email + password only. Phone/SMS OTP was removed from the UI
  // (no SMS provider); the unused helpers remain in ShowWaleContext.
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleEmailLogin = async () => {
    setErrorMsg(null);
    if (!email.trim() || !password) {
      setErrorMsg('Please enter both email and password.');
      return;
    }
    setSubmitting(true);
    const res = await signInWithEmail(email, password);
    setSubmitting(false);
    if (res.error && /not confirmed/i.test(res.error)) {
      router.push({ pathname: '/email-verification', params: { email: email.trim() } });
    } else if (res.error) {
      setErrorMsg(res.error);
    } else {
      router.replace('/');
    }
  };

  return (
    <SafeAreaView className="flex-1">
      <FormScrollView
        contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }}
        className="flex-1 px-4 py-6"
      >
        <View className="max-w-md w-full self-center pb-8">
          {/* Clean Brand Header Card */}
          <View className="items-center mb-5">
            <View className="mb-3 rounded-2xl shadow-md">
              <BrandLogo size={64} radius={16} />
            </View>
            <View className="flex-row items-center gap-2 rounded-full bg-[#FFF0F3] dark:bg-[#E11D48]/20 border border-[#FFC9D3] dark:border-[#E11D48]/40 px-3.5 py-1.5 mb-2.5">
              <Sparkles size={13} color="#FCB404" />
              <Text className="text-[11px] font-bold text-[#E11D48] dark:text-[#FF8FA5]">
                Punjab Live Booking & Reels
              </Text>
            </View>

            <Text className="font-display text-3xl font-extrabold text-[#1C1418] dark:text-[#F7F1F3] tracking-tight">
              Mehfil<Text className="text-[#E11D48] dark:text-[#FF8FA5]">Adda</Text>
            </Text>
            <Text className="text-xs text-[#786C72] dark:text-[#A89BA1] mt-1 text-center">
              Ludhiana · Chandigarh · Amritsar · Jalandhar · Patiala
            </Text>
          </View>

          <StageReveal delayMs={40}>
            <View className="bg-white/80 dark:bg-[#241B1F]/80 border border-white/60 dark:border-white/10 rounded-3xl p-6" style={authShadow}>
              <View className="flex-row items-center justify-between gap-3 mb-5">
                <View className="flex-1 min-w-0">
                  <Text className="font-display text-xl font-extrabold text-[#1C1418] dark:text-[#F7F1F3]">
                    Sign In
                  </Text>
                  <Text className="text-xs text-[#786C72] dark:text-[#A89BA1] mt-0.5">
                    Sign in with the email you registered with
                  </Text>
                </View>
                <View className="shrink-0">
                  <BrandLogo size={40} radius={10} />
                </View>
              </View>

              <View>
                <Text className="text-xs font-bold text-[#594E54] dark:text-[#DACFD4] mb-1.5">
                  Email Address
                </Text>
                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="email"
                  textContentType="emailAddress"
                  keyboardType="email-address"
                  returnKeyType="next"
                  placeholder="you@example.com"
                  placeholderTextColor="#A89BA1"
                  className="rounded-2xl border border-white/50 dark:border-white/10 bg-white/60 dark:bg-white/[0.07] px-4 py-3 text-sm text-[#1C1418] dark:text-[#F7F1F3] mb-3.5"
                />

                <Text className="text-xs font-bold text-[#594E54] dark:text-[#DACFD4] mb-1.5">
                  Password
                </Text>
                <TextInput
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry
                  autoComplete="current-password"
                  textContentType="password"
                  returnKeyType="go"
                  onSubmitEditing={() => void handleEmailLogin()}
                  placeholder="Enter password"
                  placeholderTextColor="#A89BA1"
                  className="rounded-2xl border border-white/50 dark:border-white/10 bg-white/60 dark:bg-white/[0.07] px-4 py-3 text-sm text-[#1C1418] dark:text-[#F7F1F3] mb-5"
                />

                <GlassPressable
                  disabled={submitting}
                  onPress={() => void handleEmailLogin()}
                  className="rounded-full bg-[#1C1418] dark:bg-[#43393E] py-3.5 flex-row items-center justify-center gap-2 active:opacity-85"
                >
                  <KeyRound size={15} color="#FFFFFF" />
                  <Text className="text-xs font-bold text-white">
                    {submitting ? 'Signing In...' : 'Sign In'}
                  </Text>
                </GlassPressable>
              </View>

              <Link href="/forgot-password" asChild>
                <Pressable hitSlop={12} className="mt-3 self-center py-2">
                  <Text className="text-xs font-bold text-[#E11D48] dark:text-[#FF8FA5]">
                    Forgot password?
                  </Text>
                </Pressable>
              </Link>

              {errorMsg && (
                <View className="mt-4 flex-row items-start gap-2 rounded-2xl bg-[#FFF3EC] dark:bg-[#F04E14]/15 border border-[#FFD3BF] dark:border-[#F04E14]/40 p-3">
                  <ShieldAlert size={16} color="#C2390A" />
                  <Text className="text-xs font-semibold text-[#C2390A] dark:text-[#FFAE8C] flex-1">
                    {errorMsg}
                  </Text>
                </View>
              )}

              <View className="flex-row items-center justify-center gap-1.5 mt-5 pt-4 border-t border-[#EEE5E8] dark:border-white/10">
                <Text className="text-xs text-[#786C72] dark:text-[#A89BA1]">
                  New to MehfilAdda?
                </Text>
                <Link href="/register" asChild>
                  <Pressable hitSlop={12} className="py-2">
                    <Text className="text-xs font-bold text-[#E11D48] dark:text-[#FF8FA5]">
                      Create Account
                    </Text>
                  </Pressable>
                </Link>
              </View>
            </View>
          </StageReveal>
        </View>
      </FormScrollView>
    </SafeAreaView>
  );
}
