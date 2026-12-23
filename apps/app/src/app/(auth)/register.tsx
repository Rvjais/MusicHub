import { Link, useLocalSearchParams, useRouter } from 'expo-router';
import {
  ArrowLeft,
  Briefcase,
  MailCheck,
  Music2,
  ShieldAlert,
  UserPlus,
} from 'lucide-react-native';
import { InkIcon } from '@/components/InkIcon';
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
import {
  ARTIST_CATEGORIES,
  PUNJAB_CITIES,
  type UserRole,
} from '@showwale/shared';
import { useShowWale } from '@/context/ShowWaleContext';

const regShadow = {
  shadowColor: '#2D2428',
  shadowOpacity: 0.1,
  shadowRadius: 22,
  shadowOffset: { width: 0, height: 12 },
  elevation: 4,
} as const;

export default function RegisterScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ role?: string }>();
  const initialRole: UserRole =
    params.role === 'artist' ? 'artist' : 'manager';

  const { signUpWithEmail, enterDemoAs } = useShowWale();

  const [role, setRole] = useState<UserRole>(initialRole);
  const [fullName, setFullName] = useState('');
  const [stageName, setStageName] = useState('');
  const [category, setCategory] = useState<string>(ARTIST_CATEGORIES[0]);
  const [phone, setPhone] = useState('+91 ');
  const [city, setCity] = useState<string>('Ludhiana');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const handleRegister = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    if (!fullName.trim() || !email.trim() || password.length < 6) {
      setErrorMsg(
        'Enter your full name, valid email, and a password of at least 6 characters.'
      );
      return;
    }

    setSubmitting(true);
    const res = await signUpWithEmail({
      email,
      password,
      fullName,
      phone,
      city,
      role,
      stageName: role === 'artist' ? stageName || fullName : undefined,
      category: role === 'artist' ? category : undefined,
    });
    setSubmitting(false);

    if (res.error?.startsWith('Account created')) {
      // Email confirmation is on: the account exists, the user just has to
      // click the link in their inbox. That's a success, not an error.
      setInfoMsg(res.error);
    } else if (res.error) {
      setErrorMsg(res.error);
    } else {
      router.replace('/');
    }
  };

  return (
    <SafeAreaView className="flex-1">
      <ScrollView className="flex-1 px-4 py-6">
        <View className="max-w-md w-full self-center pb-12">
          <Pressable
            onPress={() => router.back()}
            className="flex-row items-center gap-2 mb-4 self-start rounded-full border border-white/60 dark:border-white/10 bg-white/70 dark:bg-white/[0.08] px-4 py-2"
          >
            <InkIcon icon={ArrowLeft} size={15} />
            <Text className="text-xs font-bold text-[#1C1418] dark:text-[#F7F1F3]">
              Back to Sign In
            </Text>
          </Pressable>

          <View className="bg-white/80 dark:bg-[#241B1F]/80 border border-white/60 dark:border-white/10 rounded-3xl p-6" style={regShadow}>
            <View className="flex-row items-center gap-3 mb-1">
              <BrandLogo size={40} radius={10} />
              <Text className="font-display text-2xl font-extrabold text-[#1C1418] dark:text-[#F7F1F3]">
                Join Mehfil<Text className="text-[#E11D48] dark:text-[#FF8FA5]">Adda</Text>
              </Text>
            </View>
            <Text className="text-xs text-[#786C72] dark:text-[#A89BA1] mt-0.5 mb-5">
              Choose your role to discover artists, Reels, and bookings in Punjab.
            </Text>

            <View className="flex-row gap-2.5 mb-5">
              <Pressable
                onPress={() => setRole('manager')}
                className={`flex-1 rounded-2xl p-3.5 border ${
                  role === 'manager'
                    ? 'border-[#E11D48] bg-[#FFF0F3] dark:bg-[#E11D48]/20'
                    : 'border-white/50 dark:border-white/10 bg-white/60 dark:bg-white/[0.07]'
                }`}
              >
                <Briefcase
                  size={18}
                  color={role === 'manager' ? '#E11D48' : '#786C72'}
                />
                <Text className="font-display text-xs font-extrabold text-[#1C1418] dark:text-[#F7F1F3] mt-2">
                  Event Manager
                </Text>
                <Text className="text-[11px] text-[#786C72] dark:text-[#A89BA1] mt-0.5">
                  Reels, booking & SOS
                </Text>
              </Pressable>

              <Pressable
                onPress={() => setRole('artist')}
                className={`flex-1 rounded-2xl p-3.5 border ${
                  role === 'artist'
                    ? 'border-[#E11D48] bg-[#FFF0F3] dark:bg-[#E11D48]/20'
                    : 'border-white/50 dark:border-white/10 bg-white/60 dark:bg-white/[0.07]'
                }`}
              >
                <Music2
                  size={18}
                  color={role === 'artist' ? '#E11D48' : '#786C72'}
                />
                <Text className="font-display text-xs font-extrabold text-[#1C1418] dark:text-[#F7F1F3] mt-2">
                  Artist
                </Text>
                <Text className="text-[11px] text-[#786C72] dark:text-[#A89BA1] mt-0.5">
                  Reels, gigs & radar
                </Text>
              </Pressable>
            </View>

            <Text className="text-xs font-bold text-[#594E54] dark:text-[#DACFD4] mb-1">
              Full Name
            </Text>
            <TextInput
              value={fullName}
              onChangeText={setFullName}
              placeholder="e.g., Gurpreet Sandhu"
              placeholderTextColor="#A89BA1"
              className="rounded-2xl border border-white/50 dark:border-white/10 bg-white/60 dark:bg-white/[0.07] px-4 py-3 text-sm text-[#1C1418] dark:text-[#F7F1F3] mb-3"
            />

            {role === 'artist' && (
              <>
                <Text className="text-xs font-bold text-[#594E54] dark:text-[#DACFD4] mb-1">
                  Stage / Band Name
                </Text>
                <TextInput
                  value={stageName}
                  onChangeText={setStageName}
                  placeholder="e.g., Sandhu Live"
                  placeholderTextColor="#A89BA1"
                  className="rounded-2xl border border-white/50 dark:border-white/10 bg-white/60 dark:bg-white/[0.07] px-4 py-3 text-sm text-[#1C1418] dark:text-[#F7F1F3] mb-3"
                />

                <Text className="text-xs font-bold text-[#594E54] dark:text-[#DACFD4] mb-1.5">
                  Category
                </Text>
                <View className="flex-row flex-wrap gap-1.5 mb-3">
                  {ARTIST_CATEGORIES.map((cat) => (
                    <Pressable
                      key={cat}
                      onPress={() => setCategory(cat)}
                      className={`rounded-full px-3 py-1.5 border ${
                        category === cat
                          ? 'bg-[#E11D48] border-[#E11D48]'
                          : 'bg-white/60 dark:bg-white/[0.07] border-white/50 dark:border-white/10'
                      }`}
                    >
                      <Text
                        className={`text-xs font-bold ${
                          category === cat ? 'text-white' : 'text-[#594E54] dark:text-[#DACFD4]'
                        }`}
                      >
                        {cat}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </>
            )}

            <Text className="text-xs font-bold text-[#594E54] dark:text-[#DACFD4] mb-1">
              Phone Number (optional)
            </Text>
            <TextInput
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
              placeholder="+91 98761 44556"
              placeholderTextColor="#A89BA1"
              className="rounded-2xl border border-white/50 dark:border-white/10 bg-white/60 dark:bg-white/[0.07] px-4 py-3 text-sm text-[#1C1418] dark:text-[#F7F1F3] mb-3"
            />

            <Text className="text-xs font-bold text-[#594E54] dark:text-[#DACFD4] mb-1.5">
              Home City (Punjab)
            </Text>
            <View className="flex-row flex-wrap gap-1.5 mb-3">
              {PUNJAB_CITIES.slice(0, 6).map((c) => (
                <Pressable
                  key={c}
                  onPress={() => setCity(c)}
                  className={`rounded-full px-3 py-1.5 border ${
                    city === c
                      ? 'bg-[#E11D48] border-[#E11D48]'
                      : 'bg-white/60 dark:bg-white/[0.07] border-white/50 dark:border-white/10'
                  }`}
                >
                  <Text
                    className={`text-xs font-bold ${
                      city === c ? 'text-white' : 'text-[#594E54] dark:text-[#DACFD4]'
                    }`}
                  >
                    {c}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Text className="text-xs font-bold text-[#594E54] dark:text-[#DACFD4] mb-1">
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
              placeholder="name@example.com"
              placeholderTextColor="#A89BA1"
              className="rounded-2xl border border-white/50 dark:border-white/10 bg-white/60 dark:bg-white/[0.07] px-4 py-3 text-sm text-[#1C1418] dark:text-[#F7F1F3] mb-3"
            />

            <Text className="text-xs font-bold text-[#594E54] dark:text-[#DACFD4] mb-1">
              Password (min 6 characters)
            </Text>
            <TextInput
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoComplete="new-password"
              textContentType="newPassword"
              placeholder="••••••••"
              placeholderTextColor="#A89BA1"
              className="rounded-2xl border border-white/50 dark:border-white/10 bg-white/60 dark:bg-white/[0.07] px-4 py-3 text-sm text-[#1C1418] dark:text-[#F7F1F3] mb-5"
            />

            {infoMsg && (
              <View className="mb-4 flex-row items-start gap-2 rounded-2xl bg-[#ECFDF5] dark:bg-[#10B981]/15 border border-[#A7F3D0] dark:border-[#10B981]/40 p-3">
                <MailCheck size={16} color="#047857" />
                <Text className="text-xs font-semibold text-[#047857] dark:text-[#6EE7B7] flex-1">
                  {infoMsg}
                </Text>
              </View>
            )}

            {errorMsg && (
              <View className="mb-4 flex-row items-start gap-2 rounded-2xl bg-[#FFF3EC] dark:bg-[#F04E14]/15 border border-[#FFD3BF] dark:border-[#F04E14]/40 p-3">
                <ShieldAlert size={16} color="#C2390A" />
                <Text className="text-xs font-semibold text-[#C2390A] dark:text-[#FFAE8C] flex-1">
                  {errorMsg}
                </Text>
              </View>
            )}

            <Pressable
              disabled={submitting}
              onPress={() => void handleRegister()}
              className="rounded-full bg-[#E11D48] py-4 flex-row items-center justify-center gap-2 active:opacity-90"
            >
              <UserPlus size={16} color="#FFFFFF" />
              <Text className="text-xs font-bold text-white">
                {submitting
                  ? 'Creating Account...'
                  : `Sign Up as ${role === 'artist' ? 'Artist' : 'Event Manager'}`}
              </Text>
            </Pressable>

            <Pressable
              onPress={async () => {
                await enterDemoAs(role);
                router.replace(role === 'artist' ? '/performer' : '/manager');
              }}
              className="mt-4 items-center py-2"
            >
              <Text className="text-xs font-bold text-[#E11D48] dark:text-[#FF8FA5]">
                Or preview {role === 'artist' ? 'Artist' : 'Manager'} Demo →
              </Text>
            </Pressable>

            <View className="flex-row items-center justify-center gap-1.5 mt-3 pt-4 border-t border-white/60 dark:border-white/10">
              <Text className="text-xs text-[#786C72] dark:text-[#A89BA1]">
                Already registered?
              </Text>
              <Link href="/login" asChild>
                <Pressable hitSlop={12} className="py-2">
                  <Text className="text-xs font-bold text-[#1C1418] dark:text-[#F7F1F3]">
                    Sign In
                  </Text>
                </Pressable>
              </Link>
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
