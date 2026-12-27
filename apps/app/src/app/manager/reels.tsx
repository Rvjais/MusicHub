import { useLocalSearchParams, useRouter } from 'expo-router';
import { Film } from 'lucide-react-native';
import React, { useCallback, useMemo, useRef, useState } from 'react';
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
import { useTabBarSpace } from '@/theme/glass';
import { GlassPressable } from '@/components/glass';
import {
  ReelVideoCard,
  extractArtistReels,
  type ArtistReelItem,
} from '@/components/ReelPlayer';
import { useShowWale } from '@/context/ShowWaleContext';
import { tr } from '@/lib/i18n';

const VIEWABILITY_CONFIG = { itemVisiblePercentThreshold: 60 };

function ReelsFeedContent({
  artists,
  shortlistIds,
  toggleShortlist,
  initialReelId,
  initialCategory,
}: {
  artists: ArtistListing[];
  shortlistIds: string[];
  toggleShortlist: (artistId: string) => Promise<{ error?: string }>;
  initialReelId?: string;
  initialCategory?: string;
}) {
  const tabBarSpace = useTabBarSpace();
  const router = useRouter();
  const [category, setCategory] = useState(initialCategory || 'All');

  const initialReels = useMemo(
    () => extractArtistReels(artists, initialCategory || 'All'),
    [artists, initialCategory]
  );

  const startingIndex = useMemo(() => {
    if (!initialReelId) return 0;
    const found = initialReels.findIndex((r) => r.id === initialReelId);
    return found >= 0 ? found : 0;
  }, [initialReels, initialReelId]);

  const [activeIndex, setActiveIndex] = useState(startingIndex);
  const [muted, setMuted] = useState(Platform.OS === 'web');
  const [viewportHeight, setViewportHeight] = useState(() =>
    Math.max(460, Dimensions.get('window').height - 96)
  );

  const listRef = useRef<FlatList<ArtistReelItem>>(null);

  const reels = useMemo(
    () => extractArtistReels(artists, category),
    [artists, category]
  );

  const clampedIndex =
    reels.length === 0 ? 0 : Math.min(activeIndex, reels.length - 1);

  const handleViewableItemsChanged = useCallback(
    ({
      viewableItems,
    }: {
      viewableItems: { index?: number | null; isViewable: boolean }[];
    }) => {
      const top = viewableItems.find((item) => item.isViewable);
      if (top && typeof top.index === 'number') {
        setActiveIndex(top.index);
      }
    },
    []
  );

  const handleMomentumScrollEnd = (
    event: NativeSyntheticEvent<NativeScrollEvent>
  ) => {
    if (viewportHeight <= 0) return;
    const nextIdx = Math.round(
      event.nativeEvent.contentOffset.y / viewportHeight
    );
    if (nextIdx >= 0 && nextIdx < reels.length) {
      setActiveIndex(nextIdx);
    }
  };

  const handleSelectCategory = (nextCat: string) => {
    setCategory(nextCat);
    setActiveIndex(0);
    listRef.current?.scrollToOffset({ offset: 0, animated: false });
  };

  const scrollToReel = (index: number) => {
    if (index < 0 || index >= reels.length) return;
    setActiveIndex(index);
    listRef.current?.scrollToIndex({ index, animated: true });
  };

  return (
    <SafeAreaView
      className="flex-1"
      edges={['top']}
      style={{ paddingBottom: tabBarSpace }}
    >
      {/* Desktop-friendly vertical 9:16 stage column; edge-to-edge on mobile */}
      <View
        className="flex-1 w-full max-w-[440px] self-center sm:my-3 sm:rounded-3xl overflow-hidden bg-[#1C1418] relative sm:border sm:border-white/60 shadow-xl"
        onLayout={(e) => {
          const h = e.nativeEvent.layout.height;
          if (h > 180) setViewportHeight(h);
        }}
      >
        {/* Floating Category Pill Strip */}
        <View className="absolute top-3 left-0 right-0 z-20 px-3">
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View className="flex-row items-center gap-1.5 pr-4">
              {['All', ...ARTIST_CATEGORIES].map((cat) => {
                const active = category === cat;
                return (
                  <Pressable
                    key={cat}
                    onPress={() => handleSelectCategory(cat)}
                    className={`rounded-full px-3.5 py-1.5 border ${
                      active
                        ? 'bg-[#E11D48] border-[#E11D48]'
                        : 'bg-black/45 border-white/25'
                    }`}
                  >
                    <Text className="text-xs font-bold text-white">{tr(cat)}</Text>
                  </Pressable>
                );
              })}
            </View>
          </ScrollView>
        </View>

        {reels.length === 0 ? (
          <View className="flex-1 items-center justify-center p-6">
            <View className="h-14 w-14 rounded-2xl bg-white/10 items-center justify-center mb-3">
              <Film size={26} color="#FFFFFF" />
            </View>
            <Text className="font-display text-base font-bold text-white text-center">
              {tr('No reels uploaded for {0} yet', tr(category))}
            </Text>
            <Text className="text-xs text-stone-300 text-center mt-1 mb-4">
              {tr('Switch category or explore all live Punjab artists directly.')}
            </Text>
            <GlassPressable
              onPress={() => handleSelectCategory('All')}
              className="rounded-full bg-[#E11D48] px-5 py-2.5"
            >
              <Text className="text-xs font-bold text-white">{tr('Show All Reels')}</Text>
            </GlassPressable>
          </View>
        ) : (
          <FlatList
            ref={listRef}
            data={reels}
            keyExtractor={(item) => item.id}
            pagingEnabled
            snapToInterval={viewportHeight}
            snapToAlignment="start"
            decelerationRate="fast"
            showsVerticalScrollIndicator={false}
            initialScrollIndex={
              startingIndex > 0 && startingIndex < reels.length
                ? startingIndex
                : undefined
            }
            getItemLayout={(_, index) => ({
              length: viewportHeight,
              offset: viewportHeight * index,
              index,
            })}
            viewabilityConfig={VIEWABILITY_CONFIG}
            onViewableItemsChanged={handleViewableItemsChanged}
            onMomentumScrollEnd={handleMomentumScrollEnd}
            renderItem={({ item, index }) => (
              <ReelVideoCard
                key={item.id}
                reel={item}
                height={viewportHeight}
                isActive={index === clampedIndex}
                muted={muted}
                isSaved={shortlistIds.includes(item.artist.artist_id)}
                hasPrev={index > 0}
                hasNext={index < reels.length - 1}
                onToggleMute={() => setMuted((m) => !m)}
                onToggleSave={() =>
                  void toggleShortlist(item.artist.artist_id)
                }
                onOpenProfile={() =>
                  router.push(`/artist/${item.artist.artist_id}`)
                }
                onBookNow={() =>
                  router.push(`/artist/${item.artist.artist_id}?book=1`)
                }
                onChat={() => router.push(`/chat/${item.artist.artist_id}`)}
                onPrev={() => scrollToReel(index - 1)}
                onNext={() => scrollToReel(index + 1)}
              />
            )}
          />
        )}
      </View>
    </SafeAreaView>
  );
}

export default function ManagerReelsFeedScreen() {
  const { reelId, category } = useLocalSearchParams<{
    reelId?: string;
    category?: string;
  }>();
  const { artists, shortlistIds, toggleShortlist } = useShowWale();

  return (
    <ReelsFeedContent
      key={`${reelId ?? 'default'}-${category ?? 'All'}`}
      artists={artists}
      shortlistIds={shortlistIds}
      toggleShortlist={toggleShortlist}
      initialReelId={reelId}
      initialCategory={category}
    />
  );
}
