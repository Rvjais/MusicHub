import * as ImagePicker from 'expo-image-picker';
import { BadgeCheck, Check, ChevronDown, ChevronUp, IdCard, Video } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import type { VerificationRequest } from '@showwale/shared';
import { GlassPressable } from '@/components/glass';
import { useShowWale } from '@/context/ShowWaleContext';
import { loadMyVerification, sendVerification, type PickedFile } from '@/lib/verification';
import { shadow } from '@/theme/glass';
import { tr } from '@/lib/i18n';

/** Where artists ask for the verified badge. */
export function VerificationCard({ verified }: { verified: boolean }) {
  const { profile } = useShowWale();
  const artistId = profile?.id;
  const [latest, setLatest] = useState<VerificationRequest | null>(null);
  const [open, setOpen] = useState(false);
  const [idPhoto, setIdPhoto] = useState<PickedFile | null>(null);
  const [video, setVideo] = useState<PickedFile | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!artistId) return;
    let mounted = true;
    void loadMyVerification(artistId).then((found) => {
      if (mounted) setLatest(found);
    });
    return () => {
      mounted = false;
    };
  }, [artistId]);

  const isVerified = verified || latest?.status === 'approved';
  const isPending = !isVerified && latest?.status === 'pending';
  const canAsk = !isVerified && !isPending;
  const Chevron = open ? ChevronUp : ChevronDown;

  const pick = async (kind: 'images' | 'videos') => {
    setError(null);
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      setError(tr('Allow access to your photos to choose a file.'));
      return;
    }
    const picked = await ImagePicker.launchImageLibraryAsync({ mediaTypes: [kind], quality: 0.85 });
    const asset = picked.canceled ? null : picked.assets?.[0];
    if (!asset) return;
    const file = {
      uri: asset.uri,
      mimeType: asset.mimeType || (kind === 'images' ? 'image/jpeg' : 'video/mp4'),
    };
    if (kind === 'images') setIdPhoto(file);
    else setVideo(file);
  };

  const send = async () => {
    if (!artistId) return;
    if (!idPhoto || !video) {
      setError(tr('Add both the ID photo and the video.'));
      return;
    }
    setSending(true);
    setError(null);
    const res = await sendVerification(artistId, idPhoto, video);
    if (res.error) setError(res.error);
    else {
      setLatest(await loadMyVerification(artistId));
      setOpen(false);
      setIdPhoto(null);
      setVideo(null);
    }
    setSending(false);
  };

  const subtitle = isVerified
    ? tr('Event managers see the badge on your profile.')
    : isPending
      ? tr('We’re checking your ID and video. You’ll get a notification.')
      : latest?.status === 'declined'
        ? latest.reason
          ? tr('Not approved: {0}. You can send new files.', latest.reason)
          : tr('Not approved. You can send new files.')
        : tr('Show event managers that you’re really you.');

  const files = [
    {
      kind: 'images' as const,
      Icon: IdCard,
      file: idPhoto,
      title: tr('Photo of your ID'),
      hint: tr('Aadhaar, driving licence or passport'),
    },
    {
      kind: 'videos' as const,
      Icon: Video,
      file: video,
      title: tr('Short video of you'),
      hint: tr('Say your name and stage name, up to 30 seconds'),
    },
  ];

  return (
    <View
      className="mb-4 rounded-3xl border border-white/60 dark:border-white/10 bg-white/80 dark:bg-[#241B1F]/80 p-5"
      style={shadow.md}
    >
      <Pressable
        disabled={!canAsk}
        onPress={() => setOpen((v) => !v)}
        accessibilityRole="button"
        accessibilityState={{ expanded: open, disabled: !canAsk }}
        className="flex-row items-center gap-3 active:opacity-80"
      >
        <BadgeCheck size={24} color={isVerified ? '#047857' : '#E11D48'} />
        <View className="flex-1">
          <Text className="font-display text-sm font-extrabold text-[#1C1418] dark:text-[#F7F1F3]">
            {isVerified ? tr('You’re verified') : isPending ? tr('Request sent') : tr('Get the verified badge')}
          </Text>
          <Text className="mt-0.5 text-xs leading-5 text-[#786C72] dark:text-[#A89BA1]">
            {tr(subtitle)}
          </Text>
        </View>
        {canAsk && <Chevron size={18} color="#A89BA1" />}
      </Pressable>

      {open && canAsk && (
        <View className="mt-4">
          {files.map(({ kind, Icon, file, title, hint }) => (
            <Pressable
              key={kind}
              disabled={sending}
              onPress={() => void pick(kind)}
              accessibilityRole="button"
              className="mb-2.5 flex-row items-center gap-3 rounded-2xl border border-[#E6DADF] dark:border-white/15 bg-white dark:bg-white/[0.07] px-4 py-3 active:opacity-80"
            >
              <Icon size={18} color="#E11D48" />
              <View className="flex-1">
                <Text className="text-sm font-bold text-[#1C1418] dark:text-[#F7F1F3]">
                  {tr(title)}
                </Text>
                <Text className="mt-0.5 text-xs text-[#786C72] dark:text-[#A89BA1]">
                  {file ? tr('Added. Tap to change it.') : hint}
                </Text>
              </View>
              {file && <Check size={18} color="#047857" />}
            </Pressable>
          ))}
          <Text className="mb-3 text-xs leading-5 text-[#786C72] dark:text-[#A89BA1]">
            {tr(
              'Only the MehfilAdda team can open these files. They’re deleted once we’ve checked them.'
            )}
          </Text>
          {error && (
            <Text
              accessibilityRole="alert"
              className="mb-3 text-xs font-semibold text-[#C2390A] dark:text-[#FFAE8C]"
            >
              {tr(error)}
            </Text>
          )}
          <GlassPressable
            disabled={sending}
            onPress={() => void send()}
            className="items-center rounded-full bg-[#E11D48] py-3.5 active:opacity-85"
          >
            <Text className="text-xs font-bold text-white">
              {sending ? tr('Sending...') : tr('Send for checking')}
            </Text>
          </GlassPressable>
        </View>
      )}
    </View>
  );
}
