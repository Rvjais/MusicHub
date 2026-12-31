import { useIsFocused, useRouter } from 'expo-router';
import { ArrowLeft, Check, ChevronDown, Film, SlidersHorizontal } from 'lucide-react-native';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Dimensions,
  FlatList,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ARTIST_CATEGORIES, type ArtistListing } from '@showwale/shared';
import { CommentsSheet } from '@/components/CommentsSheet';
import { GlassPressable } from '@/components/glass';
import {
  ReelVideoCard,
  artistMediaItems,
  extractArtistReels,
  type ArtistReelItem,
} from '@/components/ReelPlayer';
import { useShowWale } from '@/context/ShowWaleContext';
import { tr } from '@/lib/i18n';
import { mediaKey, toggleLike, toggleSave, useMediaStats, type MediaRef } from '@/lib/media';
import { shareMedia } from '@/lib/share';

const VIEWABILITY_CONFIG = { itemVisiblePercentThreshold: 60 };
const SAVED = 'Saved';

const refOf = (item: ArtistReelItem): MediaRef => ({
  artistId: item.artist.artist_id,
  url: item.media.url,
});

/**
 * Full-screen reels to swipe through, with likes, comments, saves and sharing.
 * With `artist` it shows that artist's own reels and photos; otherwise everyone's
 * reels, with categories and what the person saved.
 */
export function ReelsFeed({
  artist,
  initialId,
  openComments = false,
  bottomSpace = 0,
}: {
  artist?: ArtistListing;
  /** The reel to start with, as made by mediaKey(). */
  initialId?: string;
  openComments?: boolean;
  bottomSpace?: number;
}) {
  const router = useRouter();
  const focused = useIsFocused();
  const { artists, profile } = useShowWale();
  const userId = profile?.id ?? null;

  const [category, setCategory] = useState('All');
  const [menuOpen, setMenuOpen] = useState(false);
  // What was saved when "Saved" was opened, so that undoing a save there doesn't
  // pull the reel away from under the person's finger.
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [muted, setMuted] = useState(Platform.OS === 'web');
  const [notice, setNotice] = useState<string | null>(null);
  const [viewportHeight, setViewportHeight] = useState(() =>
    Math.max(460, Dimensions.get('window').height - 96)
  );
  const listRef = useRef<FlatList<ArtistReelItem>>(null);

  // Photos too: people can save those on an artist's page.
  const everything = useMemo(
    () => (artist ? [artist] : artists).flatMap((a) => artistMediaItems(a, true)),
    [artist, artists]
  );
  const statRefs = useMemo(() => everything.map(refOf), [everything]);
  const statsOf = useMediaStats(statRefs, userId, focused);

  const reels = useMemo(() => {
    if (artist) return everything;
    if (category === SAVED) return everything.filter((item) => savedIds.includes(item.id));
    return extractArtistReels(artists, category);
  }, [artist, artists, everything, category, savedIds]);

  const [startIndex] = useState(() =>
    Math.max(0, initialId ? reels.findIndex((item) => item.id === initialId) : 0)
  );
  const [activeIndex, setActiveIndex] = useState(startIndex);
  const [commentsOn, setCommentsOn] = useState<MediaRef | null>(() =>
    openComments && userId && reels[startIndex] ? refOf(reels[startIndex]) : null
  );
  const clampedIndex = Math.max(0, Math.min(activeIndex, reels.length - 1));

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 2500);
    return () => clearTimeout(timer);
  }, [notice]);

  const handleViewableItemsChanged = useCallback(
    ({
      viewableItems,
    }: {
      viewableItems: { index?: number | null; isViewable: boolean }[];
    }) => {
      const top = viewableItems.find((item) => item.isViewable);
      if (top && typeof top.index === 'number') setActiveIndex(top.index);
    },
    []
  );

  const handleMomentumScrollEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (viewportHeight <= 0) return;
    const next = Math.round(event.nativeEvent.contentOffset.y / viewportHeight);
    if (next >= 0 && next < reels.length) setActiveIndex(next);
  };

  const selectCategory = (next: string) => {
    if (next === SAVED) {
      setSavedIds(everything.filter((item) => statsOf(refOf(item)).saved).map((item) => item.id));
    }
    setCategory(next);
    setMenuOpen(false);
    setActiveIndex(0);
    listRef.current?.scrollToOffset({ offset: 0, animated: false });
  };

  const scrollToReel = (index: number) => {
    if (index < 0 || index >= reels.length) return;
    setActiveIndex(index);
    listRef.current?.scrollToIndex({ index, animated: true });
  };

  /** Runs `action` for signed-in people and sends the others to sign in. */
  const signedIn = (action: (id: string) => Promise<{ error?: string }> | void) => {
    if (!userId) {
      router.push('/login');
      return;
    }
    void Promise.resolve(action(userId)).then((res) => {
      if (res?.error) setNotice(tr(res.error));
    });
  };

  const share = async (item: ArtistReelItem) => {
    if (await shareMedia(refOf(item), item.artist.stage_name)) setNotice(tr('Link copied'));
  };

  const options = ['All', ...(userId ? [SAVED] : []), ...ARTIST_CATEGORIES];

  return (
    <SafeAreaView className="flex-1" edges={['top']} style={{ paddingBottom: bottomSpace }}>
      {/* Desktop-friendly vertical 9:16 stage column; edge-to-edge on mobile */}
      <View
        className="flex-1 w-full max-w-[440px] self-center sm:my-3 sm:rounded-3xl overflow-hidden bg-[#1C1418] relative sm:border sm:border-white/60 shadow-xl"
        onLayout={(e) => {
          const h = e.nativeEvent.layout.height;
          if (h > 180) setViewportHeight(h);
        }}
      >
        <View className="absolute top-3 left-0 right-0 z-20 px-3" pointerEvents="box-none">
          {artist ? (
            <Pressable
              onPress={() =>
                router.canGoBack() ? router.back() : router.replace(`/artist/${artist.artist_id}`)
              }
              accessibilityRole="button"
              accessibilityLabel={tr('Go back')}
              className="h-10 w-10 rounded-full bg-black/55 border border-white/25 items-center justify-center active:opacity-75"
            >
              <ArrowLeft size={18} color="#FFFFFF" />
            </Pressable>
          ) : (
            <View className="flex-row">
              <Pressable
                onPress={() => setMenuOpen(true)}
                accessibilityRole="button"
                accessibilityLabel={`${tr('Category')}: ${tr(category)}`}
                accessibilityState={{ expanded: menuOpen }}
                className={`h-10 flex-row items-center gap-2 rounded-full border pl-3.5 pr-3 active:opacity-75 ${
                  category === 'All'
                    ? 'bg-black/55 border-white/25'
                    : 'bg-[#E11D48] border-[#E11D48]'
                }`}
              >
                <SlidersHorizontal size={15} color="#FFFFFF" />
                <Text className="text-xs font-bold text-white">{tr(category)}</Text>
                <ChevronDown size={15} color="#FFFFFF" />
              </Pressable>
            </View>
          )}
        </View>

        {/* The category list. It fills the stage so that a tap anywhere else closes
            it, and so that Android, which ignores touches outside a parent, sees its rows. */}
        {menuOpen && (
          <View className="absolute inset-0 z-30">
            <Pressable
              onPress={() => setMenuOpen(false)}
              accessibilityRole="button"
              accessibilityLabel={tr('Close')}
              className="absolute inset-0 bg-black/35"
            />
            <View
              accessibilityRole="radiogroup"
              accessibilityLabel={tr('Category')}
              className="absolute left-3 w-56 rounded-2xl border border-white/15 bg-[#1C1418] overflow-hidden"
              style={{ top: 58, maxHeight: Math.max(200, viewportHeight - 140) }}
            >
              <ScrollView showsVerticalScrollIndicator={false}>
                <View className="py-1.5">
                  {options.map((option) => {
                    const active = category === option;
                    return (
                      <React.Fragment key={option}>
                        {option === ARTIST_CATEGORIES[0] && (
                          <View className="my-1.5 h-px bg-white/10" />
                        )}
                        <Pressable
                          onPress={() => selectCategory(option)}
                          accessibilityRole="radio"
                          accessibilityLabel={tr(option)}
                          accessibilityState={{ checked: active }}
                          className="flex-row items-center gap-3 px-4 py-2.5 active:bg-white/10"
                        >
                          <Text
                            className={`flex-1 text-sm ${
                              active ? 'font-bold text-[#FF8FA5]' : 'text-white'
                            }`}
                          >
                            {tr(option)}
                          </Text>
                          {active && <Check size={16} color="#FF8FA5" strokeWidth={3} />}
                        </Pressable>
                      </React.Fragment>
                    );
                  })}
                </View>
              </ScrollView>
            </View>
          </View>
        )}

        {notice && (
          <View
            pointerEvents="none"
            accessibilityLiveRegion="polite"
            className="absolute top-16 left-4 z-20 rounded-full bg-black/80 px-3.5 py-2"
            style={{ maxWidth: '70%' }}
          >
            <Text className="text-xs font-bold text-white">{notice}</Text>
          </View>
        )}

        {reels.length === 0 ? (
          <View className="flex-1 items-center justify-center p-6">
            <View className="h-14 w-14 rounded-2xl bg-white/10 items-center justify-center mb-3">
              <Film size={26} color="#FFFFFF" />
            </View>
            <Text className="font-display text-base font-bold text-white text-center">
              {category === SAVED
                ? tr('Nothing saved yet')
                : tr('No reels uploaded for {0} yet', tr(category))}
            </Text>
            <Text className="text-xs text-stone-300 text-center mt-1 mb-4">
              {category === SAVED
                ? tr('Tap Save on a reel or photo to find it here.')
                : tr('Switch category or explore all live Punjab artists directly.')}
            </Text>
            {category !== 'All' && (
              <GlassPressable
                onPress={() => selectCategory('All')}
                className="rounded-full bg-[#E11D48] px-5 py-2.5"
              >
                <Text className="text-xs font-bold text-white">{tr('Show All Reels')}</Text>
              </GlassPressable>
            )}
          </View>
        ) : (
          <FlatList
            // Its first position only counts when it is new.
            key={`${category}-${viewportHeight}`}
            ref={listRef}
            data={reels}
            keyExtractor={(item) => item.id}
            pagingEnabled
            snapToInterval={viewportHeight}
            snapToAlignment="start"
            decelerationRate="fast"
            showsVerticalScrollIndicator={false}
            initialScrollIndex={clampedIndex > 0 ? clampedIndex : undefined}
            getItemLayout={(_, index) => ({
              length: viewportHeight,
              offset: viewportHeight * index,
              index,
            })}
            viewabilityConfig={VIEWABILITY_CONFIG}
            onViewableItemsChanged={handleViewableItemsChanged}
            onMomentumScrollEnd={handleMomentumScrollEnd}
            renderItem={({ item, index }) => {
              const media = refOf(item);
              const own = media.artistId === userId;
              return (
                <ReelVideoCard
                  key={mediaKey(media)}
                  reel={item}
                  height={viewportHeight}
                  // Silent once another tab or page is open.
                  isActive={focused && index === clampedIndex}
                  muted={muted}
                  stats={statsOf(media)}
                  hasPrev={index > 0}
                  hasNext={index < reels.length - 1}
                  onToggleMute={() => setMuted((m) => !m)}
                  onLike={() => signedIn((id) => toggleLike(media, id))}
                  onComment={() => signedIn(() => setCommentsOn(media))}
                  onSave={() => signedIn((id) => toggleSave(media, id))}
                  onShare={() => void share(item)}
                  onOpenProfile={() => router.push(`/artist/${media.artistId}`)}
                  onBookNow={
                    profile?.role === 'artist'
                      ? undefined
                      : () => router.push(`/artist/${media.artistId}?book=1`)
                  }
                  onChat={
                    own ? undefined : () => signedIn(() => router.push(`/chat/${media.artistId}`))
                  }
                  onPrev={() => scrollToReel(index - 1)}
                  onNext={() => scrollToReel(index + 1)}
                />
              );
            }}
          />
        )}
      </View>

      {commentsOn && userId && (
        <CommentsSheet
          key={mediaKey(commentsOn)}
          media={commentsOn}
          userId={userId}
          onClose={() => setCommentsOn(null)}
        />
      )}
    </SafeAreaView>
  );
}
