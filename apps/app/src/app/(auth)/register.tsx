import { Link, useLocalSearchParams, useRouter } from 'expo-router';
import {
  ArrowLeft,
  Briefcase,
  Music2,
  ShieldAlert,
  UserPlus,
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
import {
  ARTIST_CATEGORIES,
  PUNJAB_CITIES,
  type UserRole,
} from '@showwale/shared';
import { useShowWale } from '@/context/ShowWaleContext';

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

  const handleRegister = async () => {
    setErrorMsg(null);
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

    if (res.error) {
      setErrorMsg(res.error);
    } else {
      router.replace('/');
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-[#F5F7FA]">
      <ScrollView className="flex-1 px-4 py-6">
        <View className="max-w-md w-full self-center pb-12">
          <Pressable
            onPress={() => router.back()}
            className="flex-row items-center gap-2 mb-4 self-start rounded-full border border-[#E2E8F0] bg-white px-4 py-2"
          >
            <ArrowLeft size={15} color="#0F172A" />
            <Text className="text-xs font-bold text-[#0F172A]">
              Back to Sign In
            </Text>
          </Pressable>

          <View className="bg-white border border-[#E5EAF2] rounded-3xl p-6 shadow-sm">
            <View className="flex-row items-center gap-3 mb-1">
              <BrandLogo size={40} radius={10} />
              <Text className="font-display text-2xl font-extrabold text-[#0F172A]">
                Join Show<Text className="text-[#1B5EFF]">Wale</Text>
              </Text>
            </View>
            <Text className="text-xs text-[#64748B] mt-0.5 mb-5">
              Choose your role to discover artists, Reels, and bookings in Punjab.
            </Text>

            <View className="flex-row gap-2.5 mb-5">
              <Pressable
                onPress={() => setRole('manager')}
                className={`flex-1 rounded-2xl p-3.5 border ${
                  role === 'manager'
                    ? 'border-[#1B5EFF] bg-[#EEF4FF]'
                    : 'border-[#E2E8F0] bg-[#F8FAFC]'
                }`}
              >
                <Briefcase
                  size={18}
                  color={role === 'manager' ? '#1B5EFF' : '#64748B'}
                />
                <Text className="font-display text-xs font-extrabold text-[#0F172A] mt-2">
                  Event Manager
                </Text>
                <Text className="text-[11px] text-[#64748B] mt-0.5">
                  Reels, booking & SOS
                </Text>
              </Pressable>

              <Pressable
                onPress={() => setRole('artist')}
                className={`flex-1 rounded-2xl p-3.5 border ${
                  role === 'artist'
                    ? 'border-[#1B5EFF] bg-[#EEF4FF]'
                    : 'border-[#E2E8F0] bg-[#F8FAFC]'
                }`}
              >
                <Music2
                  size={18}
                  color={role === 'artist' ? '#1B5EFF' : '#64748B'}
                />
                <Text className="font-display text-xs font-extrabold text-[#0F172A] mt-2">
                  Artist
                </Text>
                <Text className="text-[11px] text-[#64748B] mt-0.5">
                  Reels, gigs & radar
                </Text>
              </Pressable>
            </View>

            <Text className="text-xs font-bold text-[#475569] mb-1">
              Full Name
            </Text>
            <TextInput
              value={fullName}
              onChangeText={setFullName}
              placeholder="e.g., Gurpreet Sandhu"
              placeholderTextColor="#94A3B8"
              className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-sm text-[#0F172A] mb-3"
            />

            {role === 'artist' && (
              <>
                <Text className="text-xs font-bold text-[#475569] mb-1">
                  Stage / Band Name
                </Text>
                <TextInput
                  value={stageName}
                  onChangeText={setStageName}
                  placeholder="e.g., Sandhu Live"
                  placeholderTextColor="#94A3B8"
                  className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-sm text-[#0F172A] mb-3"
                />

                <Text className="text-xs font-bold text-[#475569] mb-1.5">
                  Category
                </Text>
                <View className="flex-row flex-wrap gap-1.5 mb-3">
                  {ARTIST_CATEGORIES.map((cat) => (
                    <Pressable
                      key={cat}
                      onPress={() => setCategory(cat)}
                      className={`rounded-full px-3 py-1.5 border ${
                        category === cat
                          ? 'bg-[#1B5EFF] border-[#1B5EFF]'
                          : 'bg-[#F8FAFC] border-[#E2E8F0]'
                      }`}
                    >
                      <Text
                        className={`text-xs font-bold ${
                          category === cat ? 'text-white' : 'text-[#475569]'
                        }`}
                      >
                        {cat}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </>
            )}

            <Text className="text-xs font-bold text-[#475569] mb-1">
              Phone Number
            </Text>
            <TextInput
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
              placeholder="+91 98761 44556"
              placeholderTextColor="#94A3B8"
              className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-sm text-[#0F172A] mb-3"
            />

            <Text className="text-xs font-bold text-[#475569] mb-1.5">
              Home City (Punjab)
            </Text>
            <View className="flex-row flex-wrap gap-1.5 mb-3">
              {PUNJAB_CITIES.slice(0, 6).map((c) => (
                <Pressable
                  key={c}
                  onPress={() => setCity(c)}
                  className={`rounded-full px-3 py-1.5 border ${
                    city === c
                      ? 'bg-[#1B5EFF] border-[#1B5EFF]'
                      : 'bg-[#F8FAFC] border-[#E2E8F0]'
                  }`}
                >
                  <Text
                    className={`text-xs font-bold ${
                      city === c ? 'text-white' : 'text-[#475569]'
                    }`}
                  >
                    {c}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Text className="text-xs font-bold text-[#475569] mb-1">
              Email Address
            </Text>
            <TextInput
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
              placeholder="name@example.com"
              placeholderTextColor="#94A3B8"
              className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-sm text-[#0F172A] mb-3"
            />

            <Text className="text-xs font-bold text-[#475569] mb-1">
              Password (min 6 characters)
            </Text>
            <TextInput
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              placeholder="••••••••"
              placeholderTextColor="#94A3B8"
              className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-sm text-[#0F172A] mb-5"
            />

            {errorMsg && (
              <View className="mb-4 flex-row items-start gap-2 rounded-2xl bg-[#FEF2F2] border border-[#FECACA] p-3">
                <ShieldAlert size={16} color="#DC2626" />
                <Text className="text-xs font-semibold text-[#DC2626] flex-1">
                  {errorMsg}
                </Text>
              </View>
            )}

            <Pressable
              disabled={submitting}
              onPress={() => void handleRegister()}
              className="rounded-full bg-[#1B5EFF] py-4 flex-row items-center justify-center gap-2 active:opacity-90"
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
              <Text className="text-xs font-bold text-[#1B5EFF]">
                Or preview {role === 'artist' ? 'Artist' : 'Manager'} Demo →
              </Text>
            </Pressable>

            <View className="flex-row items-center justify-center gap-1.5 mt-3 pt-4 border-t border-[#E5EAF2]">
              <Text className="text-xs text-[#64748B]">
                Already registered?
              </Text>
              <Link href="/login" asChild>
                <Pressable>
                  <Text className="text-xs font-bold text-[#0F172A]">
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
