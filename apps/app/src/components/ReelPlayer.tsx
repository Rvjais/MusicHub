import { LinearGradient } from 'expo-linear-gradient';
import { VideoView, useVideoPlayer, type VideoPlayer } from 'expo-video';
import {
  BadgeCheck,
  CalendarCheck,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Heart,
  MapPin,
  MessageSquare,
  Pause,
  Play,
  UserRound,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import {
  Image,
  Linking,
  Modal,
  Platform,
  Pressable,
  Text,
  View,
} from 'react-native';
import {
  formatINR,
  getInitials,
  type ArtistListing,
  type MediaItem,
} from '@showwale/shared';
import { useCoversApp } from '@/lib/calls/covering';
import { GlassPressable } from '@/components/glass';
import { tr } from '@/lib/i18n';

export interface ArtistReelItem {
  id: string;
  artist: ArtistListing;
  media: MediaItem;
  isDirectVideo: boolean;
}

export function isDirectVideoUrl(url: string): boolean {
  const lower = url.toLowerCase();
  if (lower.includes('youtube.com') || lower.includes('youtu.be')) {
    return false;
  }
  return (
    /\.(mp4|mov|m4v|webm)(\?|$)/i.test(lower) ||
    lower.startsWith('blob:') ||
    lower.startsWith('data:video') ||
    lower.includes('/storage/v1/object/')
  );
}

export function extractArtistReels(
  artists: ArtistListing[],
  categoryFilter = 'All'
): ArtistReelItem[] {
  const items: ArtistReelItem[] = [];
  for (const artist of artists) {
    if (!artist.is_available) continue;
    if (
      categoryFilter !== 'All' &&
      artist.category.toLowerCase() !== categoryFilter.toLowerCase()
    ) {
      continue;
    }
    const videos = (artist.media_urls || []).filter((m) => m.type === 'video');
    videos.forEach((media, idx) => {
      items.push({
        id: `${artist.artist_id}-reel-${idx}-${media.url}`,
        artist,
        media,
        isDirectVideo: isDirectVideoUrl(media.url),
      });
    });
  }
  return items;
}

// On web, expo-video calls HTMLVideoElement.play() without handling the
// promise it returns. When a reel scrolls away (or autoplay is blocked) the
// browser rejects that promise with a harmless AbortError/NotAllowedError,
// which otherwise surfaces as an "Uncaught (in promise)" error. Swallow only
// those two media-playback rejections.
if (Platform.OS === 'web' && typeof window !== 'undefined') {
  window.addEventListener('unhandledrejection', (event) => {
    const reason = event.reason as { name?: string; message?: string } | undefined;
    if (
      reason &&
      (reason.name === 'AbortError' || reason.name === 'NotAllowedError') &&
      /play\(\)|media|user didn't interact/i.test(String(reason.message ?? ''))
    ) {
      event.preventDefault();
    }
  });
}

function syncVideoPlayback(
  instance: VideoPlayer,
  muted: boolean,
  shouldPlay: boolean
) {
  Reflect.set(instance, 'muted', muted);
  if (shouldPlay) {
    try {
      instance.play();
    } catch {
      // Browser autoplay fallback before user gesture
    }
  } else {
    instance.pause();
  }
}

export function ReelVideoCard({
  reel,
  height,
  isActive,
  muted,
  isSaved = false,
  hasPrev,
  hasNext,
  onToggleMute,
  onToggleSave,
  onOpenProfile,
  onBookNow,
  onChat,
  onPrev,
  onNext,
}: {
  reel: ArtistReelItem;
  height: number;
  isActive: boolean;
  muted: boolean;
  isSaved?: boolean;
  hasPrev: boolean;
  hasNext: boolean;
  onToggleMute: () => void;
  onToggleSave?: () => void;
  onOpenProfile: () => void;
  onBookNow: () => void;
  onChat: () => void;
  onPrev: () => void;
  onNext: () => void;
}) {
  const [manuallyPaused, setManuallyPaused] = useState(false);
  const [firstFrameReady, setFirstFrameReady] = useState(false);

  const player = useVideoPlayer(
    isActive && reel.isDirectVideo ? reel.media.url : null,
    (instance) => {
      instance.loop = true;
      instance.muted = muted;
    }
  );

  useEffect(() => {
    if (!player) return;
    syncVideoPlayback(player, muted, isActive && !manuallyPaused);
  }, [player, isActive, muted, manuallyPaused]);

  const posterUri =
    reel.media.thumbnail_url ||
    reel.artist.media_urls?.find((m) => m.type === 'image')?.url ||
    reel.artist.profile?.avatar_url;

  const avatarUri = reel.artist.profile?.avatar_url;

  const handleTogglePlay = () => {
    if (!reel.isDirectVideo) {
      void Linking.openURL(reel.media.url);
      return;
    }
    setManuallyPaused((prev) => !prev);
  };

  return (
    <View
      style={{ height }}
      className="w-full relative bg-[#150F12] overflow-hidden"
    >
      {/* Video / Fallback Stage Surface */}
      {reel.isDirectVideo && isActive ? (
        <VideoView
          player={player}
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
          contentFit="cover"
          nativeControls={false}
          playsInline
          onFirstFrameRender={() => setFirstFrameReady(true)}
        />
      ) : null}

      {/* Poster layer while buffering or inactive */}
      {(!firstFrameReady || !isActive || !reel.isDirectVideo) && posterUri ? (
        <Image
          source={{ uri: posterUri }}
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
          resizeMode="cover"
        />
      ) : null}

      {/* Subtle top & bottom gradient scrims for practical readability */}
      <LinearGradient
        colors={['rgba(28,20,24,0.52)', 'transparent', 'rgba(28,20,24,0.92)']}
        locations={[0, 0.42, 1]}
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 0,
          bottom: 0,
        }}
        pointerEvents="none"
      />

      {/* Tap to Pause / Play center surface */}
      <Pressable
        onPress={handleTogglePlay}
        className="absolute inset-0 items-center justify-center"
      >
        {(manuallyPaused || !reel.isDirectVideo) && (
          <View className="h-16 w-16 rounded-full bg-white/90 items-center justify-center shadow-lg">
            {reel.isDirectVideo ? (
              <Play size={26} color="#1C1418" fill="#1C1418" />
            ) : (
              <ExternalLink size={24} color="#1C1418" />
            )}
          </View>
        )}
      </Pressable>

      {/* Top Right Quick Controls */}
      <View className="absolute top-16 right-4 items-end gap-2.5">
        {reel.isDirectVideo && (
          <Pressable
            onPress={onToggleMute}
            className={`h-10 rounded-full bg-black/55 border border-white/25 items-center justify-center flex-row gap-1.5 ${
              muted ? 'px-3' : 'w-10'
            }`}
          >
            {muted ? (
              <>
                <VolumeX size={16} color="#FFFFFF" />
                <Text className="text-[11px] font-bold text-white">{tr('Sound')}</Text>
              </>
            ) : (
              <Volume2 size={18} color="#FFFFFF" />
            )}
          </Pressable>
        )}

        <Pressable
          onPress={handleTogglePlay}
          className="h-10 w-10 rounded-full bg-black/50 border border-white/20 items-center justify-center"
        >
          {manuallyPaused ? (
            <Play size={16} color="#FFFFFF" fill="#FFFFFF" />
          ) : (
            <Pause size={16} color="#FFFFFF" />
          )}
        </Pressable>
      </View>

      {/* Right Action Rail (Profile, Save, Chat, Step Navigation) */}
      <View className="absolute right-3.5 bottom-28 items-center gap-3.5">
        <Pressable onPress={onOpenProfile} className="items-center">
          <View
            className="h-11 w-11 rounded-full border-2 border-white overflow-hidden bg-stone-800 items-center justify-center"
            style={{ width: 44, height: 44, borderRadius: 22, overflow: 'hidden', flexShrink: 0 }}
          >
            {avatarUri ? (
              <Image
                source={{ uri: avatarUri }}
                className="w-full h-full"
                style={{ width: 44, height: 44 }}
                resizeMode="cover"
              />
            ) : (
              <Text className="text-xs font-bold text-white">
                {getInitials(reel.artist.stage_name)}
              </Text>
            )}
          </View>
          <View className="bg-[#E11D48] rounded-full px-1.5 py-0.5 -mt-2 border border-white">
            <Text className="text-[9px] font-extrabold text-white">{tr('VIEW')}</Text>
          </View>
        </Pressable>

        {onToggleSave && (
          <Pressable onPress={onToggleSave} className="items-center">
            <View
              className={`h-11 w-11 rounded-full border items-center justify-center ${
                isSaved
                  ? 'bg-[#F04E14] border-[#F04E14]'
                  : 'bg-white/20 border-white/25'
              }`}
            >
              <Heart
                size={18}
                color="#FFFFFF"
                fill={isSaved ? '#FFFFFF' : 'transparent'}
              />
            </View>
            <Text className="text-[10px] font-semibold text-white mt-1">
              {isSaved ? tr('Saved') : tr('Save')}
            </Text>
          </Pressable>
        )}

        <Pressable onPress={onChat} className="items-center">
          <View className="h-11 w-11 rounded-full bg-white/20 border border-white/25 items-center justify-center">
            <MessageSquare size={18} color="#FFFFFF" />
          </View>
          <Text className="text-[10px] font-semibold text-white mt-1">{tr('Chat')}</Text>
        </Pressable>

        <View className="gap-1.5 mt-1">
          <Pressable
            disabled={!hasPrev}
            onPress={onPrev}
            className={`h-9 w-9 rounded-full border border-white/25 items-center justify-center ${
              hasPrev ? 'bg-black/55' : 'bg-black/20 opacity-40'
            }`}
          >
            <ChevronUp size={17} color="#FFFFFF" />
          </Pressable>
          <Pressable
            disabled={!hasNext}
            onPress={onNext}
            className={`h-9 w-9 rounded-full border border-white/25 items-center justify-center ${
              hasNext ? 'bg-black/55' : 'bg-black/20 opacity-40'
            }`}
          >
            <ChevronDown size={17} color="#FFFFFF" />
          </Pressable>
        </View>
      </View>

      {/* Bottom Artist Profile & Booking Action Bar */}
      <View className="absolute left-4 right-16 bottom-5">
        <Pressable
          onPress={onOpenProfile}
          className="flex-row items-center gap-2 mb-1.5"
        >
          <Text
            className="font-display text-lg font-extrabold text-white"
            numberOfLines={1}
          >
            {reel.artist.stage_name}
          </Text>
          {reel.artist.is_verified && (
            <BadgeCheck size={17} color="#E11D48" fill="#FFFFFF" />
          )}
        </Pressable>

        <View className="flex-row flex-wrap items-center gap-2 mb-2">
          <View className="rounded-full bg-white/15 border border-white/20 px-2.5 py-0.5">
            <Text className="text-[11px] font-semibold text-white">
              {tr(reel.artist.category)}
            </Text>
          </View>
          <View className="flex-row items-center gap-1">
            <MapPin size={11} color="#DACFD4" />
            <Text className="text-[11px] font-medium text-stone-200">
              {tr(reel.artist.profile?.city || 'Punjab')}
            </Text>
          </View>
          <View className="rounded-full bg-[#E11D48] px-2.5 py-0.5">
            <Text className="text-[11px] font-bold text-white">
              {tr('{0} base', formatINR(reel.artist.base_charge))}
            </Text>
          </View>
        </View>

        {reel.media.title ? (
          <Text className="text-xs text-stone-200 mb-3" numberOfLines={2}>
            {tr(reel.media.title)}
          </Text>
        ) : null}

        <View className="flex-row items-center gap-2.5">
          <Pressable
            onPress={onOpenProfile}
            className="flex-row items-center gap-1.5 rounded-full bg-white px-4 py-2.5 active:opacity-85"
          >
            <UserRound size={14} color="#1C1418" />
            <Text className="text-xs font-bold text-[#1C1418]">{tr('View Profile')}</Text>
          </Pressable>

          <GlassPressable
            onPress={onBookNow}
            className="flex-row items-center gap-1.5 rounded-full bg-[#E11D48] px-4 py-2.5 active:opacity-90"
          >
            <CalendarCheck size={14} color="#FFFFFF" />
            <Text className="text-xs font-bold text-white">{tr('Book Artist')}</Text>
          </GlassPressable>
        </View>
      </View>
    </View>
  );
}

export function InlineReelModal({
  visible,
  videoUrl,
  title,
  onClose,
}: {
  visible: boolean;
  videoUrl: string | null;
  title?: string;
  onClose: () => void;
}) {
  useCoversApp(visible);
  const direct = videoUrl ? isDirectVideoUrl(videoUrl) : false;
  const player = useVideoPlayer(visible && direct ? videoUrl : null, (inst) => {
    inst.loop = true;
    inst.muted = false;
  });

  useEffect(() => {
    if (!player) return;
    if (visible && direct) {
      try {
        player.play();
      } catch {
        // Ignore browser autoplay gate
      }
    } else {
      player.pause();
    }
  }, [player, visible, direct]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View className="flex-1 bg-black/85 items-center justify-center p-4">
        <View className="w-full max-w-sm rounded-3xl overflow-hidden bg-[#1C1418] border border-white/15">
          <View className="flex-row items-center justify-between px-4 py-3 bg-[#1C1418] border-b border-white/10">
            <Text
              className="text-xs font-bold text-white flex-1 pr-3"
              numberOfLines={1}
            >
              {tr(title || tr('Stage Reel'))}
            </Text>
            <Pressable
              onPress={onClose}
              className="h-8 w-8 rounded-full bg-white/10 items-center justify-center"
            >
              <X size={16} color="#FFFFFF" />
            </Pressable>
          </View>

          <View className="w-full aspect-[9/16] bg-black items-center justify-center">
            {direct ? (
              <VideoView
                player={player}
                style={{ width: '100%', height: '100%' }}
                contentFit="cover"
                nativeControls
                playsInline
              />
            ) : (
              <View className="p-6 items-center">
                <Text className="text-xs text-stone-300 text-center mb-4">
                  {tr('This reel is hosted on an external platform.')}
                </Text>
                {videoUrl ? (
                  <GlassPressable
                    onPress={() => void Linking.openURL(videoUrl)}
                    className="rounded-full bg-[#E11D48] px-5 py-2.5"
                  >
                    <Text className="text-xs font-bold text-white">{tr('Open Video Link')}</Text>
                  </GlassPressable>
                ) : null}
              </View>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
}
