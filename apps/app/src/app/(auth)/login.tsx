import { Link, useRouter } from 'expo-router';
import {
  Briefcase,
  KeyRound,
  Mail,
  Music2,
  Phone,
  ShieldAlert,
  Sparkles,
} from 'lucide-react-native';
import React, { useState } from 'react';
import {
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BrandLogo } from '@/components/BrandLogo';
import { StageReveal } from '@/components/MusicMotion';
import { useShowWale } from '@/context/ShowWaleContext';

export default function LoginScreen() {
  const router = useRouter();
  const {
    mode,
    signInWithEmail,
    sendPhoneOtp,
    verifyPhoneOtp,
    enterDemoAs,
  } = useShowWale();

  const [authMethod, setAuthMethod] = useState<'email' | 'otp'>('email');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('+91 ');
  const [otpCode, setOtpCode] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const handleEmailLogin = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    if (!email.trim() || !password) {
      setErrorMsg('Please enter both email and password.');
      return;
    }
    setSubmitting(true);
    const res = await signInWithEmail(email, password);
    setSubmitting(false);
    if (res.error) {
      setErrorMsg(res.error);
    } else {
      router.replace('/');
    }
  };

  const handleSendOtp = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    if (phone.trim().length < 10) {
      setErrorMsg('Enter a valid phone number with +91 country code.');
      return;
    }
    setSubmitting(true);
    const res = await sendPhoneOtp(phone);
    setSubmitting(false);
    if (res.error) {
      setErrorMsg(res.error);
    } else {
      setOtpSent(true);
      setInfoMsg('6-digit OTP sent via SMS.');
    }
  };

  const handleVerifyOtp = async () => {
    setErrorMsg(null);
    if (!otpCode.trim()) {
      setErrorMsg('Enter the OTP received on your phone.');
      return;
    }
    setSubmitting(true);
    const res = await verifyPhoneOtp(phone, otpCode);
    setSubmitting(false);
    if (res.error) {
      setErrorMsg(res.error);
    } else {
      router.replace('/');
    }
  };

  const handleDemoEnter = async (role: 'manager' | 'artist') => {
    await enterDemoAs(role);
    router.replace(role === 'manager' ? '/manager' : '/performer');
  };

  return (
    <SafeAreaView className="flex-1 bg-[#F5F7FA]">
      <ScrollView
        contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }}
        className="flex-1 px-4 py-6"
      >
        <View className="max-w-md w-full self-center pb-8">
          {/* Clean Brand Header Card */}
          <View className="items-center mb-5">
            <View className="mb-3 shadow-md">
              <BrandLogo size={64} radius={16} />
            </View>
            <View className="flex-row items-center gap-2 rounded-full bg-[#EEF4FF] border border-[#C7D7FE] px-3.5 py-1.5 mb-2.5">
              <Sparkles size={13} color="#1B5EFF" />
              <Text className="text-[11px] font-bold text-[#1B5EFF]">
                Punjab Live Booking & Reels
              </Text>
            </View>

            <Text className="font-display text-3xl font-extrabold text-[#0F172A] tracking-tight">
              Show<Text className="text-[#1B5EFF]">Wale</Text>
            </Text>
            <Text className="text-xs text-[#64748B] mt-1 text-center">
              Ludhiana · Chandigarh · Amritsar · Jalandhar · Patiala
            </Text>
          </View>

          <StageReveal delayMs={40}>
            {/* Instant Preview Card */}
            <View className="mb-4 rounded-3xl border border-[#E5EAF2] bg-white p-5 shadow-sm">
              <View className="flex-row items-center justify-between mb-2">
                <Text className="font-display text-sm font-extrabold text-[#0F172A]">
                  {mode === 'demo' ? 'Quick Demo Access' : 'Instant Preview'}
                </Text>
                <View className="rounded-full bg-[#EEF4FF] px-2.5 py-0.5">
                  <Text className="text-[10px] font-bold text-[#1B5EFF]">
                    1-Tap Launch
                  </Text>
                </View>
              </View>
              <Text className="text-xs text-[#64748B] leading-5 mb-4">
                {mode === 'demo'
                  ? 'Explore artist Reels, profile discovery, direct booking, or urgent SOS rescue:'
                  : 'Preview either role immediately or sign in with your account below:'}
              </Text>

              <View className="flex-row gap-2.5">
                <Pressable
                  onPress={() => void handleDemoEnter('manager')}
                  className="flex-1 rounded-2xl bg-[#1B5EFF] p-3.5 active:opacity-90"
                >
                  <Briefcase size={16} color="#FFFFFF" />
                  <Text className="font-display text-xs font-extrabold text-white mt-2">
                    Event Manager
                  </Text>
                  <Text className="text-[11px] text-white/80 mt-0.5">
                    Reels, Book & SOS
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => void handleDemoEnter('artist')}
                  className="flex-1 rounded-2xl bg-[#0F172A] p-3.5 active:opacity-90"
                >
                  <Music2 size={16} color="#FFFFFF" />
                  <Text className="font-display text-xs font-extrabold text-white mt-2">
                    Artist Studio
                  </Text>
                  <Text className="text-[11px] text-slate-300 mt-0.5">
                    Reels, Photo & SOS
                  </Text>
                </Pressable>
              </View>
            </View>
          </StageReveal>

          <StageReveal delayMs={100}>
            <View className="bg-white border border-[#E5EAF2] rounded-3xl p-6 shadow-sm">
              <View className="flex-row items-center justify-between mb-4">
                <View>
                  <Text className="font-display text-xl font-extrabold text-[#0F172A]">
                    Sign In
                  </Text>
                  <Text className="text-xs text-[#64748B] mt-0.5">
                    Access your Organizer or Performing Artist workspace
                  </Text>
                </View>
                <BrandLogo size={40} radius={10} />
              </View>

              <View className="flex-row bg-[#F1F5F9] rounded-full p-1 mb-5">
                <Pressable
                  onPress={() => {
                    setAuthMethod('email');
                    setErrorMsg(null);
                  }}
                  className={`flex-1 flex-row items-center justify-center gap-1.5 py-2.5 rounded-full ${
                    authMethod === 'email' ? 'bg-[#1B5EFF]' : ''
                  }`}
                >
                  <Mail
                    size={13}
                    color={authMethod === 'email' ? '#FFFFFF' : '#64748B'}
                  />
                  <Text
                    className={`text-xs font-bold ${
                      authMethod === 'email' ? 'text-white' : 'text-[#64748B]'
                    }`}
                  >
                    Email
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    setAuthMethod('otp');
                    setErrorMsg(null);
                  }}
                  className={`flex-1 flex-row items-center justify-center gap-1.5 py-2.5 rounded-full ${
                    authMethod === 'otp' ? 'bg-[#1B5EFF]' : ''
                  }`}
                >
                  <Phone
                    size={13}
                    color={authMethod === 'otp' ? '#FFFFFF' : '#64748B'}
                  />
                  <Text
                    className={`text-xs font-bold ${
                      authMethod === 'otp' ? 'text-white' : 'text-[#64748B]'
                    }`}
                  >
                    Phone OTP
                  </Text>
                </Pressable>
              </View>

              {authMethod === 'email' ? (
                <View>
                  <Text className="text-xs font-bold text-[#475569] mb-1.5">
                    Email Address
                  </Text>
                  <TextInput
                    value={email}
                    onChangeText={setEmail}
                    autoCapitalize="none"
                    keyboardType="email-address"
                    placeholder="harpreet.events@showwale.in"
                    placeholderTextColor="#94A3B8"
                    className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-sm text-[#0F172A] mb-3.5"
                  />

                  <Text className="text-xs font-bold text-[#475569] mb-1.5">
                    Password
                  </Text>
                  <TextInput
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry
                    placeholder="Enter password"
                    placeholderTextColor="#94A3B8"
                    className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-sm text-[#0F172A] mb-5"
                  />

                  <Pressable
                    disabled={submitting}
                    onPress={() => void handleEmailLogin()}
                    className="rounded-full bg-[#0F172A] py-3.5 flex-row items-center justify-center gap-2 active:opacity-85"
                  >
                    <KeyRound size={15} color="#FFFFFF" />
                    <Text className="text-xs font-bold text-white">
                      {submitting ? 'Signing In...' : 'Sign In'}
                    </Text>
                  </Pressable>
                </View>
              ) : (
                <View>
                  <Text className="text-xs font-bold text-[#475569] mb-1.5">
                    Mobile Number
                  </Text>
                  <TextInput
                    value={phone}
                    onChangeText={setPhone}
                    keyboardType="phone-pad"
                    placeholder="+91 98140 11223"
                    placeholderTextColor="#94A3B8"
                    className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-sm text-[#0F172A] mb-3.5"
                  />

                  {otpSent && (
                    <>
                      <Text className="text-xs font-bold text-[#475569] mb-1.5">
                        6-Digit SMS OTP
                      </Text>
                      <TextInput
                        value={otpCode}
                        onChangeText={setOtpCode}
                        keyboardType="number-pad"
                        placeholder="123456"
                        placeholderTextColor="#94A3B8"
                        className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-sm text-[#0F172A] mb-4"
                      />
                    </>
                  )}

                  <Pressable
                    disabled={submitting}
                    onPress={() =>
                      void (otpSent ? handleVerifyOtp() : handleSendOtp())
                    }
                    className="rounded-full bg-[#0F172A] py-3.5 items-center active:opacity-85"
                  >
                    <Text className="text-xs font-bold text-white">
                      {submitting
                        ? 'Please wait...'
                        : otpSent
                          ? 'Verify & Sign In'
                          : 'Send OTP'}
                    </Text>
                  </Pressable>
                </View>
              )}

              {errorMsg && (
                <View className="mt-4 flex-row items-start gap-2 rounded-2xl bg-[#FEF2F2] border border-[#FECACA] p-3">
                  <ShieldAlert size={16} color="#DC2626" />
                  <Text className="text-xs font-semibold text-[#DC2626] flex-1">
                    {errorMsg}
                  </Text>
                </View>
              )}

              {infoMsg && (
                <View className="mt-4 rounded-2xl bg-[#EEF4FF] border border-[#C7D7FE] p-3">
                  <Text className="text-xs font-semibold text-[#1B5EFF]">
                    {infoMsg}
                  </Text>
                </View>
              )}

              <View className="flex-row items-center justify-center gap-1.5 mt-5 pt-4 border-t border-[#E5EAF2]">
                <Text className="text-xs text-[#64748B]">
                  New to ShowWale?
                </Text>
                <Link href="/register" asChild>
                  <Pressable>
                    <Text className="text-xs font-bold text-[#1B5EFF]">
                      Create Account
                    </Text>
                  </Pressable>
                </Link>
              </View>
            </View>
          </StageReveal>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
