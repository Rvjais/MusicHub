import { Redirect, useRouter } from 'expo-router';
import { ArrowLeft, ExternalLink } from 'lucide-react-native';
import React, { useCallback, useEffect, useState } from 'react';
import { Image, Linking, Pressable, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { type ArtistListing, type VerificationRequest } from '@showwale/shared';
import { GlassPressable } from '@/components/glass';
import { BrandedLoader } from '@/components/GlassSkeleton';
import { InkIcon } from '@/components/InkIcon';
import { FormScrollView } from '@/components/keyboard';
import { useShowWale } from '@/context/ShowWaleContext';
import {
  answerVerification,
  loadPendingVerifications,
  openVerificationFiles,
} from '@/lib/verification';
import { CONTENT_MAX_WIDTH, shadow } from '@/theme/glass';
import { timeAgo, tr } from '@/lib/i18n';

function RequestCard({
  request,
  artist,
  onAnswered,
}: {
  request: VerificationRequest;
  artist?: ArtistListing;
  onAnswered: (note: string | null) => void;
}) {
  const router = useRouter();
  const [files, setFiles] = useState<{ idUrl?: string; videoUrl?: string } | null>(null);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const showFiles = async () => {
    setError(null);
    const next = await openVerificationFiles(request);
    if (next.idUrl && next.videoUrl) setFiles(next);
    else setError(tr('Could not open the files. Please try again.'));
  };

  const answer = async (approve: boolean) => {
    setBusy(true);
    setError(null);
    const res = await answerVerification(request, approve, reason);
    setBusy(false);
    if (res.error) {
      setError(res.error);
      return;
    }
    onAnswered(
      res.filesLeft
        ? tr('Your answer is saved, but the ID files could not be deleted. Remove them under Storage > verification in Supabase.')
        : null
    );
  };

  return (
    <View
      className="mb-4 rounded-3xl border border-white/60 dark:border-white/10 bg-white/80 dark:bg-[#241B1F]/80 p-5"
      style={shadow.md}
    >
      <Text className="font-display text-base font-extrabold text-[#1C1418] dark:text-[#F7F1F3]">
        {artist?.stage_name ?? tr('Artist')}
      </Text>
      <Text className="mt-0.5 text-xs text-[#786C72] dark:text-[#A89BA1]">
        {[artist?.profile?.full_name, tr(artist?.category ?? ''), tr('Sent {0}', timeAgo(request.created_at))]
          .filter(Boolean)
          .join(' · ')}
      </Text>

      {files ? (
        <>
          <Image
            source={{ uri: files.idUrl }}
            accessibilityLabel={tr("Photo of the artist's ID")}
            resizeMode="contain"
            className="mt-3 w-full rounded-2xl bg-[#F5EEF0] dark:bg-white/10"
            style={{ height: 240 }}
          />
          <Pressable
            onPress={() => files.videoUrl && void Linking.openURL(files.videoUrl)}
            accessibilityRole="link"
            className="mt-3 flex-row items-center gap-2 self-start active:opacity-70"
          >
            <ExternalLink size={14} color="#E11D48" />
            <Text className="text-xs font-bold text-[#E11D48] dark:text-[#FF8FA5]">
              {tr('Watch the video')}
            </Text>
          </Pressable>
          <TextInput
            value={reason}
            onChangeText={setReason}
            maxLength={300}
            accessibilityLabel={tr('Reason, if you decline')}
            placeholder={tr('Reason, if you decline (the artist sees it)')}
            placeholderTextColor="#A89BA1"
            className="mt-4 rounded-2xl border border-[#E6DADF] dark:border-white/15 bg-white dark:bg-white/[0.07] px-4 py-3 text-sm text-[#1C1418] dark:text-[#F7F1F3]"
          />
          <View className="mt-3 flex-row gap-2">
            <GlassPressable
              disabled={busy}
              onPress={() => void answer(true)}
              className="rounded-full bg-[#047857] px-5 py-3 active:opacity-85"
            >
              <Text className="text-xs font-bold text-white">{tr('Approve')}</Text>
            </GlassPressable>
            <Pressable
              disabled={busy}
              onPress={() => void answer(false)}
              accessibilityRole="button"
              className="rounded-full border border-[#ECE3E6] dark:border-white/10 px-5 py-3 active:opacity-80"
            >
              <Text className="text-xs font-bold text-[#594E54] dark:text-[#DACFD4]">
                {tr('Decline')}
              </Text>
            </Pressable>
          </View>
        </>
      ) : (
        <View className="mt-3 flex-row flex-wrap gap-2">
          <GlassPressable
            onPress={() => void showFiles()}
            className="rounded-full bg-[#E11D48] px-5 py-3 active:opacity-85"
          >
            <Text className="text-xs font-bold text-white">{tr('Show ID and video')}</Text>
          </GlassPressable>
          <Pressable
            onPress={() => router.push(`/artist/${request.artist_id}`)}
            accessibilityRole="button"
            className="rounded-full border border-[#ECE3E6] dark:border-white/10 px-5 py-3 active:opacity-80"
          >
            <Text className="text-xs font-bold text-[#594E54] dark:text-[#DACFD4]">
              {tr('Open profile')}
            </Text>
          </Pressable>
        </View>
      )}

      {error && (
        <Text
          accessibilityRole="alert"
          className="mt-3 text-xs font-semibold text-[#C2390A] dark:text-[#FFAE8C]"
        >
          {tr(error)}
        </Text>
      )}
    </View>
  );
}

/** Where the MehfilAdda team checks who gets the verified badge. */
export default function ReviewArtistsScreen() {
  const router = useRouter();
  const { loading, profile, artists } = useShowWale();
  const userId = profile?.id;
  const [requests, setRequests] = useState<VerificationRequest[] | null>(null);
  const [note, setNote] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await loadPendingVerifications();
    setRequests(res.requests);
    if (res.error) setNote(res.error);
  }, []);

  useEffect(() => {
    if (!userId) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [userId, load]);

  if (loading) return <BrandedLoader />;
  if (!profile) return <Redirect href="/login" />;

  return (
    <SafeAreaView className="flex-1" edges={['top']}>
      <FormScrollView className="flex-1 px-4 pt-3">
        <View className="w-full self-center pb-10" style={{ maxWidth: CONTENT_MAX_WIDTH }}>
          <View className="mb-5 flex-row items-center gap-3">
            <Pressable
              onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
              accessibilityRole="button"
              accessibilityLabel={tr('Go back')}
              className="h-10 w-10 items-center justify-center rounded-full border border-[#ECE3E6] dark:border-white/10 active:opacity-80"
            >
              <InkIcon icon={ArrowLeft} size={18} />
            </Pressable>
            <Text className="font-display text-xl font-extrabold text-[#1C1418] dark:text-[#F7F1F3]">
              {tr('Check artists')}
            </Text>
          </View>

          {note && (
            <Text
              accessibilityRole="alert"
              className="mb-4 text-xs font-semibold leading-5 text-[#C2390A] dark:text-[#FFAE8C]"
            >
              {tr(note)}
            </Text>
          )}
          {requests?.length === 0 && !note && (
            <Text className="text-sm text-[#786C72] dark:text-[#A89BA1]">
              {tr('Nobody is waiting to be checked.')}
            </Text>
          )}
          {requests?.map((request) => (
            <RequestCard
              key={request.id}
              request={request}
              artist={artists.find((a) => a.artist_id === request.artist_id)}
              onAnswered={(next) => {
                setNote(next);
                void load();
              }}
            />
          ))}
        </View>
      </FormScrollView>
    </SafeAreaView>
  );
}
