import { LinearGradient } from 'expo-linear-gradient';
import { VideoView, useVideoPlayer, type VideoPlayer } from 'expo-video';
import {
  BadgeCheck,
  Bookmark,
  CalendarCheck,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Heart,
  MapPin,
  MessageCircle,
  MessageSquare,
  Pause,
  Play,
  Share2,
  UserRound,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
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
  type MediaStats,
} from '@showwale/shared';
import { useCoversApp } from '@/lib/calls/covering';
import { GlassPressable } from '@/components/glass';
import { tr } from '@/lib/i18n';
import { mediaKey } from '@/lib/media';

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

/** An artist's reels, or everything in the gallery with `photos`. */
export function artistMediaItems(artist: ArtistListing, photos: boolean): ArtistReelItem[] {
  const items = new Map<string, ArtistReelItem>();
  for (const media of artist.media_urls || []) {
    if (media.type !== 'video' && !photos) continue;
    const id = mediaKey({ artistId: artist.artist_id, url: media.url });
    if (items.has(id)) continue;
    items.set(id, {
      id,
      artist,
      media,
      isDirectVideo: media.type === 'video' && isDirectVideoUrl(media.url),
    });
  }
  return [...items.values()];
}

/** The reels feed: every artist who hasn't turned their reels off. */
export function extractArtistReels(
  artists: ArtistListing[],
  categoryFilter = 'All'
): ArtistReelItem[] {
  return artists
    .filter(
      (artist) =>
        artist.show_reels !== false &&
        (categoryFilter === 'All' ||
          artist.category.toLowerCase() === categoryFilter.toLowerCase())
    )
    .flatMap((artist) => artistMediaItems(artist, false));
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

const DOUBLE_TAP_MS = 280;

function RailButton({
  icon: Icon,
  label,
  name,
  on,
  onColor = '#E11D48',
  onPress,
}: {
  icon: typeof Heart;
  /** Shown under the button. */
  label: string;
  /** Read out by screen readers. */
  name: string;
  on?: boolean;
  onColor?: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={name}
      accessibilityState={{ selected: Boolean(on) }}
      className="items-center active:opacity-75"
      style={{ width: 52 }}
    >
      <View
        className="h-11 w-11 rounded-full border items-center justify-center"
        style={{
          backgroundColor: on ? onColor : 'rgba(0,0,0,0.42)',
          borderColor: on ? onColor : 'rgba(255,255,255,0.25)',
        }}
      >
        <Icon size={19} color="#FFFFFF" fill={on ? '#FFFFFF' : 'transparent'} />
      </View>
      <Text className="text-[11px] font-bold text-white mt-1" numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

const shortCount = (count: number) =>
  count < 1000 ? String(count) : `${(count / 1000).toFixed(1).replace(/\.0$/, '')}K`;

/** One full-screen reel or photo with everything people can do with it. */
export function ReelVideoCard({
  reel,
  height,
  isActive,
  muted,
  stats,
  hasPrev,
  hasNext,
  onToggleMute,
  onLike,
  onComment,
  onSave,
  onShare,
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
  stats: MediaStats;
  hasPrev: boolean;
  hasNext: boolean;
  onToggleMute: () => void;
  onLike: () => void;
  onComment: () => void;
  onSave: () => void;
  onShare: () => void;
  onOpenProfile: () => void;
  /** Left out for people who can't book. */
  onBookNow?: () => void;
  /** Left out on someone's own reel. */
  onChat?: () => void;
  onPrev: () => void;
  onNext: () => void;
}) {
  const [manuallyPaused, setManuallyPaused] = useState(false);
  const [firstFrameReady, setFirstFrameReady] = useState(false);
  const lastTap = useRef(0);
  const isPhoto = reel.media.type === 'image';
  const small = height < 560;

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

  const posterUri = isPhoto
    ? reel.media.url
    : reel.media.thumbnail_url ||
      reel.artist.media_urls?.find((m) => m.type === 'image')?.url ||
      reel.artist.profile?.avatar_url;

  const avatarUri = reel.artist.profile?.avatar_url;

  const handleTogglePlay = () => {
    if (isPhoto) return;
    if (!reel.isDirectVideo) {
      void Linking.openURL(reel.media.url);
      return;
    }
    setManuallyPaused((prev) => !prev);
  };

  /** One tap pauses or plays, two quick ones like it. */
  const handleTap = () => {
    const now = Date.now();
    const second = now - lastTap.current < DOUBLE_TAP_MS;
    lastTap.current = second ? 0 : now;
    if (second && (isPhoto || reel.isDirectVideo)) {
      if (!isPhoto) setManuallyPaused((prev) => !prev);
      if (!stats.liked) onLike();
      return;
    }
    handleTogglePlay();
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

      {/* The photo itself, or a poster while a video is loading or inactive */}
      {(!firstFrameReady || !isActive || !reel.isDirectVideo) && posterUri ? (
        <Image
          source={{ uri: posterUri }}
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
          resizeMode={isPhoto ? 'contain' : 'cover'}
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

      <Pressable
        onPress={handleTap}
        accessibilityLabel={isPhoto ? tr('Photo') : tr('Pause or play')}
        className="absolute inset-0 items-center justify-center"
      >
        {!isPhoto && (manuallyPaused || !reel.isDirectVideo) && (
          <View className="h-16 w-16 rounded-full bg-white/90 items-center justify-center shadow-lg">
            {reel.isDirectVideo ? (
              <Play size={26} color="#1C1418" fill="#1C1418" />
            ) : (
              <ExternalLink size={24} color="#1C1418" />
            )}
          </View>
        )}
      </Pressable>

      {/* Sound and play */}
      {reel.isDirectVideo && (
        <View className="absolute top-16 right-4 items-end gap-2.5">
          <Pressable
            onPress={onToggleMute}
            accessibilityRole="button"
            accessibilityLabel={muted ? tr('Turn sound on') : tr('Turn sound off')}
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

          {!small && (
            <Pressable
              onPress={handleTogglePlay}
              accessibilityRole="button"
              accessibilityLabel={manuallyPaused ? tr('Play') : tr('Pause')}
              className="h-10 w-10 rounded-full bg-black/50 border border-white/20 items-center justify-center"
            >
              {manuallyPaused ? (
                <Play size={16} color="#FFFFFF" fill="#FFFFFF" />
              ) : (
                <Pause size={16} color="#FFFFFF" />
              )}
            </Pressable>
          )}
        </View>
      )}

      {/* Like, comment, save, share, chat */}
      <View className="absolute right-2.5 bottom-5 items-center gap-3">
        <RailButton
          icon={Heart}
          label={stats.likes > 0 ? shortCount(stats.likes) : tr('Like')}
          name={stats.liked ? tr('Remove like') : tr('Like')}
          on={stats.liked}
          onPress={onLike}
        />
        <RailButton
          icon={MessageCircle}
          label={stats.comments > 0 ? shortCount(stats.comments) : tr('Comment')}
          name={tr('Comments')}
          onPress={onComment}
        />
        <RailButton
          icon={Bookmark}
          label={stats.saved ? tr('Saved') : tr('Save')}
          name={stats.saved ? tr('Remove from saved') : tr('Save')}
          on={stats.saved}
          onColor="#F04E14"
          onPress={onSave}
        />
        <RailButton icon={Share2} label={tr('Share')} name={tr('Share')} onPress={onShare} />
        {onChat && (
          <RailButton
            icon={MessageSquare}
            label={tr('Chat')}
            name={tr('Chat with {0}', reel.artist.stage_name)}
            onPress={onChat}
          />
        )}

        {/* A mouse can't swipe; phones and short screens don't need these. */}
        {Platform.OS === 'web' && !small && (hasPrev || hasNext) && (
          <View className="gap-1.5">
            {(
              [
                [ChevronUp, hasPrev, onPrev, tr('Previous')],
                [ChevronDown, hasNext, onNext, tr('Next')],
              ] as const
            ).map(([Icon, enabled, onPress, name]) => (
              <Pressable
                key={name}
                disabled={!enabled}
                onPress={onPress}
                accessibilityRole="button"
                accessibilityLabel={name}
                className={`h-9 w-9 rounded-full border border-white/25 items-center justify-center ${
                  enabled ? 'bg-black/55' : 'bg-black/20 opacity-40'
                }`}
              >
                <Icon size={17} color="#FFFFFF" />
              </Pressable>
            ))}
          </View>
        )}
      </View>

      {/* Bottom Artist Profile & Booking Action Bar */}
      <View className="absolute left-4 bottom-5" style={{ right: 72 }}>
        <Pressable
          onPress={onOpenProfile}
          accessibilityRole="button"
          accessibilityLabel={tr('Open profile of {0}', reel.artist.stage_name)}
          className="flex-row items-center gap-2.5 mb-2 active:opacity-80"
        >
          <View
            className="border-2 border-white bg-stone-800 items-center justify-center"
            style={{ width: 40, height: 40, borderRadius: 20, overflow: 'hidden', flexShrink: 0 }}
          >
            {avatarUri ? (
              <Image
                source={{ uri: avatarUri }}
                style={{ width: 40, height: 40 }}
                resizeMode="cover"
              />
            ) : (
              <Text className="text-xs font-bold text-white">
                {getInitials(reel.artist.stage_name)}
              </Text>
            )}
          </View>
          <Text
            className="shrink font-display text-lg font-extrabold text-white"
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
          {!reel.artist.is_available && (
            <View className="rounded-full bg-black/60 border border-white/25 px-2.5 py-0.5">
              <Text className="text-[11px] font-bold text-white">
                {tr('Not available right now')}
              </Text>
            </View>
          )}
        </View>

        {reel.media.title ? (
          <Text className="text-xs text-stone-200 mb-3" numberOfLines={2}>
            {tr(reel.media.title)}
          </Text>
        ) : null}

        <View className="flex-row flex-wrap items-center gap-2.5">
          <Pressable
            onPress={onOpenProfile}
            className="flex-row items-center gap-1.5 rounded-full bg-white px-4 py-2.5 active:opacity-85"
          >
            <UserRound size={14} color="#1C1418" />
            <Text className="text-xs font-bold text-[#1C1418]">{tr('View Profile')}</Text>
          </Pressable>

          {onBookNow && reel.artist.is_available && (
            <GlassPressable
              onPress={onBookNow}
              className="flex-row items-center gap-1.5 rounded-full bg-[#E11D48] px-4 py-2.5 active:opacity-90"
            >
              <CalendarCheck size={14} color="#FFFFFF" />
              <Text className="text-xs font-bold text-white">{tr('Book Artist')}</Text>
            </GlassPressable>
          )}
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
