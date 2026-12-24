import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import {
  BellRing,
  Camera,
  CheckCircle2,
  LogOut,
  MapPin,
  Trash2,
} from 'lucide-react-native';
import { GlassPressable } from '@/components/glass';
import { InkIcon } from '@/components/InkIcon';
import { SocialLinks } from '@/components/SocialLinks';
import React, { useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { PUNJAB_CITIES, getInitials, type Profile } from '@showwale/shared';
import { AppHeader } from '@/components/AppHeader';
import { useShowWale } from '@/context/ShowWaleContext';
import { CONTENT_MAX_WIDTH, shadow, useTabBarSpace } from '@/theme/glass';

function ProfileForm({
  profile,
  pushStatus,
  updateMyProfile,
  uploadProfileAvatar,
  enablePushNotifications,
  onSignOut,
  onDeleteAccount,
}: {
  profile: Profile | null;
  pushStatus: string;
  updateMyProfile: (patch: Partial<Profile>) => Promise<{ error?: string }>;
  uploadProfileAvatar: (
    uri: string,
    mimeType: string
  ) => Promise<{ url?: string; error?: string }>;
  enablePushNotifications: () => Promise<string>;
  onSignOut: () => Promise<void>;
  onDeleteAccount: () => Promise<{ error?: string }>;
}) {
  const tabBarSpace = useTabBarSpace();
  const [fullName, setFullName] = useState(profile?.full_name ?? '');
  const [phone, setPhone] = useState(profile?.phone ?? '');
  const [city, setCity] = useState(profile?.city ?? 'Ludhiana');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(
    null
  );

  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const handleDelete = async () => {
    setDeleting(true);
    setDeleteError(null);
    const res = await onDeleteAccount();
    setDeleting(false);
    if (res.error) setDeleteError(res.error);
  };

  const handlePickAvatar = async () => {
    setFeedback(null);
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      setFeedback({
        ok: false,
        msg: 'Photo library permission is needed to update your profile picture.',
      });
      return;
    }

    const picked = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.85,
    });

    if (picked.canceled || !picked.assets?.[0]) return;
    const asset = picked.assets[0];
    setUploadingPhoto(true);
    const res = await uploadProfileAvatar(
      asset.uri,
      asset.mimeType || 'image/jpeg'
    );
    setUploadingPhoto(false);

    setFeedback(
      res.error
        ? { ok: false, msg: res.error }
        : { ok: true, msg: 'Profile photo updated!' }
    );
  };

  const handleSave = async () => {
    setSaving(true);
    setFeedback(null);
    const res = await updateMyProfile({
      full_name: fullName.trim(),
      // Only when edited, so a number that failed to load is never wiped.
      ...(phone.trim() !== (profile?.phone ?? '')
        ? { phone: phone.trim() || null }
        : {}),
      city,
    });
    setSaving(false);
    setFeedback(
      res.error
        ? { ok: false, msg: res.error }
        : { ok: true, msg: 'Profile details saved.' }
    );
  };

  return (
    <ScrollView className="flex-1 px-4 pt-4">
      <View
        className="w-full self-center"
        style={{ paddingBottom: tabBarSpace + 24, maxWidth: CONTENT_MAX_WIDTH }}
      >
        {/* Clean Account Pass Card */}
        <View
          className="rounded-3xl bg-white/80 dark:bg-[#241B1F]/80 border border-white/60 dark:border-white/10 p-5 mb-4"
          style={shadow.md}
        >
          <View className="flex-row items-center gap-4">
            <Pressable
              disabled={uploadingPhoto}
              onPress={() => void handlePickAvatar()}
              className="relative"
            >
              {profile?.avatar_url ? (
                <Image
                  source={{ uri: profile.avatar_url }}
                  className="h-20 w-20 rounded-full bg-[#F7F1F3] dark:bg-white/10 border-2 border-[#E11D48]"
                  style={{ width: 80, height: 80, borderRadius: 40, flexShrink: 0 }}
                  resizeMode="cover"
                />
              ) : (
                <View className="h-20 w-20 rounded-full bg-[#FFF0F3] dark:bg-[#E11D48]/20 border-2 border-[#E11D48] items-center justify-center">
                  <Text className="font-display text-xl font-extrabold text-[#E11D48] dark:text-[#FF8FA5]">
                    {getInitials(profile?.full_name || 'SW')}
                  </Text>
                </View>
              )}
              <View className="absolute bottom-0 right-0 h-7 w-7 rounded-full bg-[#E11D48] border-2 border-white items-center justify-center">
                <Camera size={13} color="#FFFFFF" />
              </View>
            </Pressable>

            <View className="flex-1">
              <View className="self-start rounded-full bg-[#FFF0F3] dark:bg-[#E11D48]/20 px-2.5 py-0.5 mb-1">
                <Text className="text-[11px] font-bold text-[#E11D48] dark:text-[#FF8FA5]">
                  {profile?.role === 'artist'
                    ? 'Performing Artist'
                    : 'Event Manager'}
                </Text>
              </View>
              <Text className="font-display text-xl font-extrabold text-[#1C1418] dark:text-[#F7F1F3]">
                {profile?.full_name || 'MehfilAdda Member'}
              </Text>
              <View className="flex-row items-center gap-1.5 mt-0.5">
                <MapPin size={12} color="#786C72" />
                <Text className="text-xs font-medium text-[#786C72] dark:text-[#A89BA1]">
                  {profile?.city || 'Punjab'}
                </Text>
              </View>
            </View>
          </View>

          <Pressable
            disabled={uploadingPhoto}
            onPress={() => void handlePickAvatar()}
            className="mt-4 flex-row items-center justify-center gap-2 rounded-full border border-white/50 dark:border-white/10 bg-white/60 dark:bg-white/[0.07] py-2.5 active:opacity-80"
          >
            <InkIcon icon={Camera} size={14} />
            <Text className="text-xs font-bold text-[#1C1418] dark:text-[#F7F1F3]">
              {uploadingPhoto ? 'Uploading Photo...' : 'Change Profile Picture'}
            </Text>
          </Pressable>
        </View>

        <View
          className="rounded-3xl bg-white/80 dark:bg-[#241B1F]/80 border border-white/60 dark:border-white/10 p-5 mb-4"
          style={shadow.md}
        >
          <Text className="font-display text-base font-extrabold text-[#1C1418] dark:text-[#F7F1F3] mb-4">
            Personal Details
          </Text>

          <Text className="text-xs font-bold text-[#594E54] dark:text-[#DACFD4] mb-1.5">
            Full Name
          </Text>
          <TextInput
            value={fullName}
            onChangeText={setFullName}
            placeholder="e.g., Harpreet Singh Gill"
            placeholderTextColor="#A89BA1"
            className="rounded-2xl border border-white/50 dark:border-white/10 bg-white/60 dark:bg-white/[0.07] px-4 py-3 text-sm text-[#1C1418] dark:text-[#F7F1F3] mb-3"
          />

          <Text className="text-xs font-bold text-[#594E54] dark:text-[#DACFD4] mb-1.5">
            Phone Number (India)
          </Text>
          <TextInput
            value={phone}
            onChangeText={setPhone}
            placeholder="+91 98140 11223"
            placeholderTextColor="#A89BA1"
            keyboardType="phone-pad"
            className="rounded-2xl border border-white/50 dark:border-white/10 bg-white/60 dark:bg-white/[0.07] px-4 py-3 text-sm text-[#1C1418] dark:text-[#F7F1F3] mb-3"
          />

          <Text className="text-xs font-bold text-[#594E54] dark:text-[#DACFD4] mb-2">
            Primary Punjab City
          </Text>
          <View className="flex-row flex-wrap gap-2 mb-4">
            {PUNJAB_CITIES.slice(0, 7).map((item) => {
              const selected = city === item;
              return (
                <Pressable
                  key={item}
                  onPress={() => setCity(item)}
                  className={`rounded-full px-3.5 py-1.5 border ${
                    selected
                      ? 'bg-[#E11D48] border-[#E11D48]'
                      : 'bg-white/60 dark:bg-white/[0.07] border-white/50 dark:border-white/10'
                  }`}
                >
                  <Text
                    className={`text-xs font-bold ${
                      selected ? 'text-white' : 'text-[#594E54] dark:text-[#DACFD4]'
                    }`}
                  >
                    {item}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {feedback && (
            <View
              className={`flex-row items-center gap-2 rounded-2xl border px-3 py-2.5 mb-3 ${
                feedback.ok
                  ? 'bg-[#ECFDF5] dark:bg-[#10B981]/15 border-[#A7F3D0] dark:border-[#10B981]/40'
                  : 'bg-[#FFF3EC] dark:bg-[#F04E14]/15 border-[#FFD3BF] dark:border-[#F04E14]/40'
              }`}
            >
              <CheckCircle2
                size={15}
                color={feedback.ok ? '#047857' : '#C2390A'}
              />
              <Text
                className={`text-xs font-semibold flex-1 ${
                  feedback.ok ? 'text-[#047857] dark:text-[#6EE7B7]' : 'text-[#C2390A] dark:text-[#FFAE8C]'
                }`}
              >
                {feedback.msg}
              </Text>
            </View>
          )}

          <GlassPressable
            disabled={saving}
            onPress={() => void handleSave()}
            className="rounded-full bg-[#1C1418] dark:bg-[#43393E] py-3.5 items-center active:opacity-85"
          >
            <Text className="text-xs font-bold text-white">
              {saving ? 'Saving...' : 'Save Account Details'}
            </Text>
          </GlassPressable>
        </View>

        <View
          className="rounded-3xl bg-white/80 dark:bg-[#241B1F]/80 border border-white/60 dark:border-white/10 p-5 mb-4"
          style={shadow.md}
        >
          <View className="flex-row items-center gap-2">
            <BellRing size={18} color="#F04E14" />
            <Text className="font-display text-base font-extrabold text-[#1C1418] dark:text-[#F7F1F3]">
              SOS Alerts & Notifications
            </Text>
          </View>
          <Text className="mt-1.5 text-xs text-[#786C72] dark:text-[#A89BA1] leading-5">
            Notifications:{' '}
            <Text className="font-bold text-[#1C1418] dark:text-[#F7F1F3]">{pushStatus}</Text>
          </Text>
          <Pressable
            onPress={() => void enablePushNotifications()}
            className="mt-3 rounded-full border border-[#FFC9D3] dark:border-[#E11D48]/40 bg-[#FFF0F3] dark:bg-[#E11D48]/20 py-2.5 items-center active:opacity-80"
          >
            <Text className="text-xs font-bold text-[#E11D48] dark:text-[#FF8FA5]">
              Turn On Notifications
            </Text>
          </Pressable>
        </View>

        <SocialLinks />

        <Pressable
          onPress={() => void onSignOut()}
          className="flex-row items-center justify-center gap-2 rounded-full border border-[#FFD3BF] dark:border-[#F04E14]/40 bg-[#FFF3EC] dark:bg-[#F04E14]/15 py-3.5 active:opacity-80"
        >
          <LogOut size={16} color="#C2390A" />
          <Text className="text-xs font-bold text-[#C2390A] dark:text-[#FFAE8C]">Sign Out</Text>
        </Pressable>

        {confirmingDelete ? (
          <View className="mt-4 rounded-3xl border border-[#FFD3BF] dark:border-[#F04E14]/40 bg-white/80 dark:bg-[#241B1F]/80 p-5">
            <Text className="font-display text-base font-extrabold text-[#1C1418] dark:text-[#F7F1F3]">
              Delete your account?
            </Text>
            <Text className="mt-1.5 text-xs leading-5 text-[#786C72] dark:text-[#A89BA1]">
              This removes your profile, photos, videos, bookings, reviews and
              chats for good. It can’t be undone.
            </Text>
            {deleteError && (
              <Text className="mt-3 text-xs font-semibold text-[#C2390A] dark:text-[#FFAE8C]">
                {deleteError}
              </Text>
            )}
            <View className="mt-4 flex-row gap-2.5">
              <Pressable
                disabled={deleting}
                onPress={() => {
                  setConfirmingDelete(false);
                  setDeleteError(null);
                }}
                accessibilityRole="button"
                className="flex-1 items-center rounded-full border border-[#ECE3E6] dark:border-white/10 py-3 active:opacity-80"
              >
                <Text className="text-xs font-bold text-[#1C1418] dark:text-[#F7F1F3]">
                  Keep account
                </Text>
              </Pressable>
              <Pressable
                disabled={deleting}
                onPress={() => void handleDelete()}
                accessibilityRole="button"
                className="flex-1 items-center rounded-full bg-[#C2390A] py-3 active:opacity-85"
              >
                <Text className="text-xs font-bold text-white">
                  {deleting ? 'Deleting...' : 'Delete for good'}
                </Text>
              </Pressable>
            </View>
          </View>
        ) : (
          <Pressable
            onPress={() => setConfirmingDelete(true)}
            accessibilityRole="button"
            className="mt-2 flex-row items-center justify-center gap-2 py-3 active:opacity-70"
          >
            <Trash2 size={14} color="#786C72" />
            <Text className="text-xs font-bold text-[#786C72] dark:text-[#A89BA1]">
              Delete account
            </Text>
          </Pressable>
        )}
      </View>
    </ScrollView>
  );
}

export function ProfileSettingsView() {
  const router = useRouter();
  const {
    profile,
    pushStatus,
    updateMyProfile,
    uploadProfileAvatar,
    enablePushNotifications,
    signOut,
    deleteMyAccount,
  } = useShowWale();

  const handleSignOut = async () => {
    await signOut();
    router.replace('/login');
  };

  const handleDeleteAccount = async () => {
    const res = await deleteMyAccount();
    if (!res.error) router.replace('/login');
    return res;
  };

  return (
    <View className="flex-1">
      <AppHeader
        title="Profile & Settings"
        subtitle={
          profile?.role === 'artist' ? 'Performing Artist' : 'Event Manager'
        }
      />
      <ProfileForm
        key={`${profile?.id ?? 'anon'}-${profile?.role ?? 'none'}-${profile?.avatar_url ?? ''}`}
        profile={profile}
        pushStatus={pushStatus}
        updateMyProfile={updateMyProfile}
        uploadProfileAvatar={uploadProfileAvatar}
        enablePushNotifications={enablePushNotifications}
        onSignOut={handleSignOut}
        onDeleteAccount={handleDeleteAccount}
      />
    </View>
  );
}
