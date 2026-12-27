import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  ArrowUpDown,
  BadgeCheck,
  Bell,
  CalendarDays,
  ChevronDown,
  ChevronRight,
  Clapperboard,
  Heart,
  MapPin,
  Play,
  Search,
  SlidersHorizontal,
  Sparkles,
  Star,
  X,
} from 'lucide-react-native';
import { GlassPressable } from '@/components/glass';
import { InkIcon } from '@/components/InkIcon';
import { ThemeToggle } from '@/components/ThemeToggle';
import React, { useMemo, useState } from 'react';
import {
  Image,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ARTIST_CATEGORIES,
  BUDGET_RANGES,
  EVENT_TYPES,
  subcategoriesOf,
  PUNJAB_CITIES,
  formatEventDate,
  formatINR,
  getInitials,
  type ArtistListing,
} from '@showwale/shared';
import { BrandLogo } from '@/components/BrandLogo';
import { ArtistCard, getArtistCoverUri } from '@/components/ArtistCard';
import { PulsingDot, StageReveal } from '@/components/MusicMotion';
import { extractArtistReels } from '@/components/ReelPlayer';
import { useShowWale } from '@/context/ShowWaleContext';
import { dropShadow, CONTENT_MAX_WIDTH, palette, useResponsive, useAppTheme, useTabBarSpace } from '@/theme/glass';
import { OptionList } from '@/components/SelectField';
import { MonthCalendar } from '@/components/MonthCalendar';
import { FormScrollView } from '@/components/keyboard';
import { useBusyDays } from '@/lib/useBusyDays';
import { tr } from '@/lib/i18n';

const ALL_CITIES = 'All Punjab';

const newestFirst = (a: ArtistListing, b: ArtistListing) =>
  b.created_at.localeCompare(a.created_at);
const SORTS: Record<string, (a: ArtistListing, b: ArtistListing) => number> = {
  // Artists without a review have a default score, so they come after rated ones.
  'Top rated': (a, b) =>
    Number(b.review_count > 0) - Number(a.review_count > 0) ||
    b.rating_avg - a.rating_avg ||
    Number(b.is_verified) - Number(a.is_verified) ||
    newestFirst(a, b),
  'Price: low to high': (a, b) => a.base_charge - b.base_charge || newestFirst(a, b),
  'Price: high to low': (a, b) => b.base_charge - a.base_charge || newestFirst(a, b),
  Newest: newestFirst,
};

export default function ManagerDiscoverScreen() {
  const insets = useSafeAreaInsets();
  const tabBarSpace = useTabBarSpace();
  const theme = useAppTheme();
  const glassPill = {
    backgroundColor: theme.fill.card,
    borderWidth: 1,
    borderColor: theme.hairline,
  } as const;
  const router = useRouter();
  const params = useLocalSearchParams<{
    q?: string;
    city?: string;
    category?: string;
  }>();
  const {
    artists,
    profile,
    sosAlerts,
    shortlistIds,
    syncError,
    refreshData,
  } = useShowWale();
  const { isDesktop, columns, width, height } = useResponsive();
  // What is left between the header (about 70) and the tab bar.
  const cityListHeight = Math.max(height - insets.top - 70 - tabBarSpace, 120);
  const compact = width < 520;
  // Small phones: drop the logo (and below 380px the bell, which duplicates
  // the SOS tab) so the city pill keeps room for the city name.
  const showHeaderLogo = !isDesktop && width >= 400;
  const showBell = width >= 380;

  const [query, setQuery] = useState(
    typeof params.q === 'string' ? params.q : ''
  );
  const [selectedCity, setSelectedCity] = useState<string>(() =>
    typeof params.city === 'string' && params.city.length > 0
      ? params.city
      : 'All'
  );
  const [selectedCategory, setSelectedCategory] = useState<string>(() =>
    typeof params.category === 'string' && params.category.length > 0
      ? params.category
      : 'All'
  );
  const [selectedSubcategory, setSelectedSubcategory] = useState<string>('All');
  const [selectedEventType, setSelectedEventType] = useState<string>('All');
  const [budgetIdx, setBudgetIdx] = useState<number>(0);
  const [onlyAvailable, setOnlyAvailable] = useState<boolean>(true);
  const [onlySaved, setOnlySaved] = useState<boolean>(false);
  const [eventDay, setEventDay] = useState('');
  const [sortBy, setSortBy] = useState('Top rated');
  const [openPicker, setOpenPicker] = useState<'date' | 'sort' | null>(null);
  const busyDays = useBusyDays(eventDay !== '');
  const [showCityPicker, setShowCityPicker] = useState<boolean>(false);
  const [showMoreFilters, setShowMoreFilters] = useState<boolean>(false);
  const [sosBannerDismissed, setSosBannerDismissed] = useState<boolean>(false);

  const openSos = useMemo(
    () => sosAlerts.find((s) => s.status === 'open') ?? null,
    [sosAlerts]
  );

  const reelPreviewItems = useMemo(
    () => extractArtistReels(artists, 'All').slice(0, 8),
    [artists]
  );

  const freeArtists = useMemo(() => {
    const taken = new Set(busyDays.filter((d) => d.day === eventDay).map((d) => d.artist_id));
    return artists.filter((artist) => !taken.has(artist.artist_id));
  }, [artists, busyDays, eventDay]);

  const filteredArtists = useMemo(() => {
    const budget = BUDGET_RANGES[budgetIdx] ?? BUDGET_RANGES[0];
    const q = query.trim().toLowerCase();

    return freeArtists.filter((artist) => {
      if (onlyAvailable && !artist.is_available) return false;
      if (onlySaved && !shortlistIds.includes(artist.artist_id)) return false;

      if (selectedCategory !== 'All' && artist.category !== selectedCategory) {
        return false;
      }

      if (
        selectedSubcategory !== 'All' &&
        !(artist.subcategories || []).includes(selectedSubcategory)
      ) {
        return false;
      }

      if (
        selectedCity !== 'All' &&
        artist.profile?.city !== selectedCity &&
        !(artist.cities_covered || []).includes(selectedCity)
      ) {
        return false;
      }

      if (
        selectedEventType !== 'All' &&
        !(artist.event_types || []).includes(selectedEventType)
      ) {
        return false;
      }

      if (artist.base_charge < budget.min || artist.base_charge > budget.max) {
        return false;
      }

      if (q) {
        const haystack = [
          artist.stage_name,
          artist.bio,
          // Found by their English name and by the one on screen.
          ...[
            artist.category,
            ...(artist.subcategories || []),
            artist.profile?.city ?? '',
            ...(artist.cities_covered || []),
            ...(artist.event_types || []),
          ].flatMap((name) => [name, tr(name)]),
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    }).sort(SORTS[sortBy]);
  }, [
    freeArtists,
    sortBy,
    query,
    selectedCity,
    selectedCategory,
    selectedSubcategory,
    selectedEventType,
    budgetIdx,
    onlyAvailable,
    onlySaved,
    shortlistIds,
  ]);

  const resetFilters = () => {
    setQuery('');
    setSelectedCity('All');
    setEventDay('');
    setSelectedCategory('All');
    setSelectedSubcategory('All');
    setSelectedEventType('All');
    setBudgetIdx(0);
    setOnlyAvailable(true);
    setOnlySaved(false);
  };

  const filtersActive =
    selectedCity !== 'All' ||
    eventDay !== '' ||
    selectedCategory !== 'All' ||
    selectedEventType !== 'All' ||
    budgetIdx !== 0 ||
    query.length > 0;

  const cardWidthPct =
    columns === 1 ? '100%' : columns === 2 ? '48.8%' : '31.9%';

  return (
    <View className="flex-1">
      {/* Glass top bar */}
      <BlurView
        intensity={Platform.OS === 'android' ? 0 : 36}
        tint={theme.blurTint}
        style={{
          backgroundColor: theme.bar,
          paddingTop: insets.top,
          borderBottomWidth: 0.5,
          borderBottomColor: theme.hairline,
        }}
      >
        <View
          className="px-4 pt-2.5 pb-3 w-full self-center flex-row items-center justify-between gap-2"
          style={{ maxWidth: CONTENT_MAX_WIDTH }}
        >
          <View className="flex-row items-center gap-2.5 flex-1 min-w-0">
            {showHeaderLogo && <BrandLogo size={36} radius={11} />}
            <Pressable
              onPress={() => setShowCityPicker((v) => !v)}
              accessibilityRole="button"
              accessibilityLabel={tr('City: {0}', tr(selectedCity === 'All' ? ALL_CITIES : selectedCity))}
              accessibilityState={{ expanded: showCityPicker }}
              className="flex-row items-center gap-2 rounded-full bg-white/70 dark:bg-white/[0.08] border border-white/60 dark:border-white/10 px-3.5 py-2 active:opacity-85 shrink"
              style={glassPill}
            >
              <MapPin size={14} color={palette.brandStrong} />
              <Text
                className="text-xs font-bold text-[#1C1418] dark:text-[#F7F1F3]"
                style={{ flexShrink: 1 }}
                numberOfLines={1}
              >
                {tr(selectedCity === 'All' ? ALL_CITIES : selectedCity)}
              </Text>
              <ChevronDown size={14} color="#786C72" />
            </Pressable>
          </View>

          <View className="flex-row items-center gap-2 shrink-0">
            <ThemeToggle />

            {showBell && (
              <Pressable
                onPress={() => router.push('/manager/sos')}
                accessibilityRole="button"
                accessibilityLabel={tr('SOS alerts')}
                style={[{ width: 38, height: 38 }, glassPill]}
                className="rounded-full items-center justify-center"
              >
                <InkIcon icon={Bell} size={16} />
              </Pressable>
            )}

            <Pressable
              onPress={() => router.push('/manager/profile')}
              style={{
                width: 38,
                height: 38,
                borderRadius: 19,
                overflow: 'hidden',
                borderWidth: 1,
                borderColor: theme.brandSoftBorder,
                backgroundColor: theme.brandSoft,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {profile?.avatar_url ? (
                <Image
                  source={{ uri: profile.avatar_url }}
                  style={{ width: 38, height: 38 }}
                  resizeMode="cover"
                />
              ) : (
                <Text className="text-xs font-bold text-[#E11D48] dark:text-[#FF8FA5]">
                  {getInitials(profile?.full_name || 'SW')}
                </Text>
              )}
            </Pressable>
          </View>
        </View>
      </BlurView>

      {/* Outside the page's scroll, so it shows however far down people are. */}
      {showCityPicker && (
        <View
          className="w-full self-center px-4 pt-1"
          style={{ maxWidth: CONTENT_MAX_WIDTH }}
        >
          <ScrollView style={{ flexGrow: 0, maxWidth: 300, maxHeight: cityListHeight }}>
            <OptionList
              options={[ALL_CITIES, ...PUNJAB_CITIES]}
              selected={[selectedCity === 'All' ? ALL_CITIES : selectedCity]}
              onPick={(next) => {
                setSelectedCity(next === ALL_CITIES ? 'All' : next);
                setShowCityPicker(false);
              }}
            />
          </ScrollView>
        </View>
      )}

      <FormScrollView className="flex-1" contentContainerStyle={{ paddingHorizontal: 16 }}>
        <View
          className="w-full self-center pt-4"
          style={{ paddingBottom: tabBarSpace + 24, maxWidth: CONTENT_MAX_WIDTH }}
        >
          {/* Hero heading — the Reels button drops below the copy on phones */}
          <View
            className={`mb-4 ${compact ? '' : 'flex-row items-end justify-between'}`}
          >
            <View className={compact ? '' : 'flex-1 pr-3'}>
              <View className="flex-row items-center gap-2 mb-1.5">
                <View className="flex-row items-center gap-1.5 rounded-full bg-[#FFF0F3] dark:bg-[#E11D48]/20 border border-[#FFDDE4] dark:border-[#E11D48]/40 px-2.5 py-1">
                  <Sparkles size={11} color={palette.gold} />
                  <Text className="text-[10.5px] font-bold text-[#E11D48] dark:text-[#FF8FA5]">
                    {tr('Live acts across Punjab')}
                  </Text>
                </View>
              </View>
              <Text
                className="font-display font-extrabold text-[#1C1418] dark:text-[#F7F1F3]"
                style={{ fontSize: isDesktop ? 34 : 26, letterSpacing: -0.6 }}
              >{tr('Book the stage.')}</Text>
              <Text className="text-sm text-[#786C72] dark:text-[#A89BA1] mt-1 max-w-xl">
                {tr(
                  'Discover singers, DJs, dhol players & bands — watch real stage reels, compare pricing, and book or SOS-rescue in minutes.'
                )}
              </Text>
            </View>
            <GlassPressable
              onPress={() => router.push('/manager/reels')}
              className={`flex-row items-center gap-1.5 rounded-full bg-[#E11D48] px-4 py-2.5 active:opacity-90 ${
                compact ? 'self-start mt-3' : ''
              }`}
              style={brandShadow}
            >
              <Clapperboard size={15} color="#FFFFFF" />
              <Text className="text-xs font-bold text-white">{tr('Watch Reels')}</Text>
            </GlassPressable>
          </View>

          {/* Search Bar + Filter Button */}
          <View className="flex-row items-center gap-2 mb-4">
            <View
              className="flex-1 flex-row items-center gap-2.5 rounded-full bg-white/80 dark:bg-[#241B1F]/80 border border-white/70 dark:border-white/10 px-4 py-3"
              style={glassCardStyle}
            >
              <Search size={17} color="#786C72" />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder={tr('Search Singer, DJ, Dhol, Bhangra…')}
                placeholderTextColor="#A89BA1"
                className="flex-1 py-0 text-sm text-[#1C1418] dark:text-[#F7F1F3]"
                style={Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : undefined}
              />
              {query.length > 0 && (
                <Pressable onPress={() => setQuery('')}>
                  <X size={16} color="#A89BA1" />
                </Pressable>
              )}
            </View>

            <Pressable
              onPress={() => setShowMoreFilters((v) => !v)}
              className={`h-12 w-12 rounded-full border items-center justify-center ${
                showMoreFilters
                  ? 'bg-[#E11D48] border-[#E11D48]'
                  : 'bg-white/80 dark:bg-[#241B1F]/80 border-white/70 dark:border-white/10'
              }`}
              style={showMoreFilters ? brandShadow : glassCardStyle}
            >
              <SlidersHorizontal
                size={17}
                color={showMoreFilters ? '#FFFFFF' : theme.ink}
              />
            </Pressable>
          </View>

          {/* Stage Reels rail */}
          {reelPreviewItems.length > 0 && (
            <View className="mb-5">
              <View className="flex-row items-center justify-between mb-2.5">
                <Text className="font-display text-base font-extrabold text-[#1C1418] dark:text-[#F7F1F3]">
                  {tr('Stage Reels Feed')}
                </Text>
                <Pressable
                  onPress={() => router.push('/manager/reels')}
                  className="flex-row items-center gap-0.5"
                >
                  <Text className="text-xs font-bold text-[#E11D48] dark:text-[#FF8FA5]">
                    {tr('Play All Reels')}
                  </Text>
                  <ChevronRight size={14} color={palette.brandStrong} />
                </Pressable>
              </View>

              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View className="flex-row gap-2.5 pr-4">
                  {reelPreviewItems.map((item) => {
                    const thumb = getArtistCoverUri(item.artist);
                    return (
                      <Pressable
                        key={`reel-card-${item.id}`}
                        onPress={() =>
                          router.push({
                            pathname: '/manager/reels',
                            params: { reelId: item.id },
                          })
                        }
                        className="w-32 h-48 rounded-2xl overflow-hidden bg-[#1C1418] dark:bg-[#43393E] relative border border-white/40"
                        style={glassCardStyle}
                      >
                        <Image
                          source={{ uri: thumb }}
                          className="w-full h-full"
                          resizeMode="cover"
                        />
                        <LinearGradient
                          colors={['rgba(28,20,24,0.1)', 'rgba(28,20,24,0.88)']}
                          style={{
                            position: 'absolute',
                            left: 0,
                            right: 0,
                            top: 0,
                            bottom: 0,
                          }}
                        />
                        <View className="absolute top-2 left-2 rounded-full bg-black/55 px-2 py-0.5">
                          <Text className="text-[10px] font-bold text-white">
                            {tr(item.artist.category)}
                          </Text>
                        </View>
                        <View className="absolute top-2 right-2 h-6 w-6 rounded-full bg-white/90 dark:bg-[#1D1519]/95 items-center justify-center">
                          <Play size={11} color={palette.brandStrong} fill={palette.brandStrong} />
                        </View>
                        <View className="absolute bottom-2.5 left-2.5 right-2.5">
                          <View className="flex-row items-center gap-1">
                            <Text
                              className="text-xs font-bold text-white flex-1"
                              numberOfLines={1}
                            >
                              {item.artist.stage_name}
                            </Text>
                            {item.artist.is_verified && (
                              <BadgeCheck size={12} color="#E11D48" fill="#FFFFFF" />
                            )}
                          </View>
                          <Text className="text-[10px] text-stone-300 mt-0.5">
                            {formatINR(item.artist.base_charge)}
                          </Text>
                        </View>
                      </Pressable>
                    );
                  })}
                </View>
              </ScrollView>
            </View>
          )}

          {/* Urgent SOS banner */}
          {!sosBannerDismissed && (
            <Pressable
              onPress={() => router.push('/manager/sos')}
              className="rounded-2xl bg-[#FFF3EC]/90 dark:bg-[#3A180C]/90 border border-[#FFD3BF] dark:border-[#F04E14]/40 px-4 py-3 mb-4 flex-row items-center gap-3 active:opacity-90"
              style={glassCardStyle}
            >
              <PulsingDot size={9} color={palette.sos} />
              <View className="flex-1">
                <Text className="text-xs font-bold text-[#C2390A] dark:text-[#FFAE8C]">
                  {openSos
                    ? tr('Active SOS: {0}', openSos.venue_address)
                    : tr('Need an urgent standby performer tonight?')}
                </Text>
                <Text className="text-xs text-[#7A2607] dark:text-[#FFD3BF] mt-0.5">
                  {openSos
                    ? `${tr(openSos.required_category)} · ${tr(openSos.city)} · ${formatINR(openSos.offered_price)}`
                    : tr('Broadcast a 1-tap SOS alert to nearby artists')}
                </Text>
              </View>
              <Pressable
                onPress={(e) => {
                  e.stopPropagation();
                  setSosBannerDismissed(true);
                }}
                className="p-1"
              >
                <X size={15} color={palette.sos} />
              </Pressable>
            </Pressable>
          )}

          {syncError && (
            <View className="rounded-2xl bg-[#FFF3EC]/90 dark:bg-[#3A180C]/90 border border-[#FFD3BF] dark:border-[#F04E14]/40 px-4 py-3 mb-3.5 flex-row items-center justify-between gap-3">
              <Text className="text-xs font-semibold text-[#C2390A] dark:text-[#FFAE8C] flex-1">
                {tr(syncError)}
              </Text>
              <GlassPressable
                onPress={() => void refreshData()}
                className="rounded-full bg-[#F04E14] px-3 py-1"
              >
                <Text className="text-[11px] font-bold text-white">{tr('Retry')}</Text>
              </GlassPressable>
            </View>
          )}

          {/* Category + saved pills */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            className="mb-4"
          >
            <View className="flex-row items-center gap-2 pr-4">
              <Pressable
                onPress={() => setOnlySaved((v) => !v)}
                className={`rounded-full px-3.5 py-2 border flex-row items-center gap-1.5 ${
                  onlySaved
                    ? 'bg-[#F04E14] border-[#F04E14]'
                    : 'bg-white/80 dark:bg-[#241B1F]/80 border-white/70 dark:border-white/10'
                }`}
                style={onlySaved ? undefined : glassCardStyle}
              >
                <Heart
                  size={12}
                  color={onlySaved ? '#FFFFFF' : palette.sos}
                  fill={onlySaved ? '#FFFFFF' : 'transparent'}
                />
                <Text
                  className={`text-xs font-bold ${
                    onlySaved ? 'text-white' : 'text-[#594E54] dark:text-[#DACFD4]'
                  }`}
                >{tr('Saved ({0})', shortlistIds.length)}</Text>
              </Pressable>

              {['All', ...ARTIST_CATEGORIES].map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <Pressable
                    key={cat}
                    onPress={() => {
                      setSelectedCategory(cat);
                      setSelectedSubcategory('All');
                    }}
                    className={`rounded-full px-4 py-2 border ${
                      active
                        ? 'bg-[#E11D48] border-[#E11D48]'
                        : 'bg-white/80 dark:bg-[#241B1F]/80 border-white/70 dark:border-white/10'
                    }`}
                    style={active ? brandShadow : glassCardStyle}
                  >
                    <Text
                      className={`text-xs font-bold ${
                        active ? 'text-white' : 'text-[#594E54] dark:text-[#DACFD4]'
                      }`}
                    >
                      {tr(cat)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </ScrollView>

          {subcategoriesOf(selectedCategory).length > 0 && (
            <View className="flex-row flex-wrap gap-1.5 mb-4">
              {['All', ...subcategoriesOf(selectedCategory)].map((sub) => {
                const active = selectedSubcategory === sub;
                return (
                  <Pressable
                    key={sub}
                    onPress={() => setSelectedSubcategory(sub)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    className={`rounded-full px-3 py-1.5 border ${
                      active
                        ? 'bg-[#FFF0F3] dark:bg-[#E11D48]/20 border-[#E11D48]'
                        : 'bg-white/60 dark:bg-white/[0.07] border-[#ECE3E6] dark:border-white/10'
                    }`}
                  >
                    <Text
                      className={`text-xs font-bold ${
                        active
                          ? 'text-[#E11D48] dark:text-[#FF8FA5]'
                          : 'text-[#594E54] dark:text-[#DACFD4]'
                      }`}
                    >
                      {sub === 'All' ? tr('All {0}', tr(selectedCategory)) : tr(sub)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          )}

          {showMoreFilters && (
            <View className="rounded-3xl bg-white/75 dark:bg-white/[0.08] border border-white/60 dark:border-white/10 p-4 mb-4" style={glassCardStyle}>
              <Text className="text-xs font-bold text-[#594E54] dark:text-[#DACFD4] mb-2">
                {tr('Event Format')}
              </Text>
              <View className="flex-row flex-wrap gap-1.5 mb-4">
                {['All', ...EVENT_TYPES].map((ev) => (
                  <Pressable
                    key={ev}
                    onPress={() => setSelectedEventType(ev)}
                    className={`rounded-full px-3 py-1.5 border ${
                      selectedEventType === ev
                        ? 'bg-[#E11D48] border-[#E11D48]'
                        : 'bg-white/60 dark:bg-white/[0.07] border-[#ECE3E6] dark:border-white/10'
                    }`}
                  >
                    <Text
                      className={`text-xs font-bold ${
                        selectedEventType === ev ? 'text-white' : 'text-[#594E54] dark:text-[#DACFD4]'
                      }`}
                    >
                      {tr(ev)}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <Text className="text-xs font-bold text-[#594E54] dark:text-[#DACFD4] mb-2">
                {tr('Budget Range (INR)')}
              </Text>
              <View className="flex-row flex-wrap gap-1.5 mb-4">
                {BUDGET_RANGES.map((range, idx) => (
                  <Pressable
                    key={range.label}
                    onPress={() => setBudgetIdx(idx)}
                    className={`rounded-full px-3 py-1.5 border ${
                      budgetIdx === idx
                        ? 'bg-[#E11D48] border-[#E11D48]'
                        : 'bg-white/60 dark:bg-white/[0.07] border-[#ECE3E6] dark:border-white/10'
                    }`}
                  >
                    <Text
                      className={`text-xs font-bold ${
                        budgetIdx === idx ? 'text-white' : 'text-[#594E54] dark:text-[#DACFD4]'
                      }`}
                    >
                      {tr(range.label)}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <View className="flex-row flex-wrap gap-2">
                <Pressable
                  onPress={() => setOnlyAvailable((v) => !v)}
                  className={`rounded-full px-3.5 py-1.5 border ${
                    onlyAvailable
                      ? 'bg-[#E11D48] border-[#E11D48]'
                      : 'bg-white/60 dark:bg-white/[0.07] border-[#ECE3E6] dark:border-white/10'
                  }`}
                >
                  <Text
                    className={`text-xs font-bold ${
                      onlyAvailable ? 'text-white' : 'text-[#594E54] dark:text-[#DACFD4]'
                    }`}
                  >{tr('Available Only')}</Text>
                </Pressable>
              </View>
            </View>
          )}

          {/* Date and order */}
          <View className="mb-3 flex-row flex-wrap gap-2">
            {(
              [
                [
                  'date',
                  CalendarDays,
                  eventDay ? tr('Free on {0}', formatEventDate(`${eventDay}T12:00:00`)) : tr('Any date'),
                ],
                ['sort', ArrowUpDown, sortBy],
              ] as const
            ).map(([kind, Icon, text]) => (
              <Pressable
                key={kind}
                onPress={() => setOpenPicker((v) => (v === kind ? null : kind))}
                accessibilityRole="button"
                accessibilityLabel={`${kind === 'date' ? tr('Event date') : tr('Sort by')}: ${tr(text)}`}
                accessibilityState={{ expanded: openPicker === kind }}
                className={`flex-row items-center gap-1.5 rounded-full border bg-white/80 dark:bg-white/[0.08] px-3.5 py-2 active:opacity-80 ${
                  openPicker === kind || (kind === 'date' && eventDay)
                    ? 'border-[#E11D48]'
                    : 'border-[#ECE3E6] dark:border-white/10'
                }`}
              >
                <Icon size={13} color={palette.brandStrong} />
                <Text className="text-xs font-bold text-[#594E54] dark:text-[#DACFD4]">
                  {tr(text)}
                </Text>
                <ChevronDown size={13} color="#A89BA1" />
              </Pressable>
            ))}
          </View>
          {openPicker === 'sort' && (
            <View className="mb-3" style={{ maxWidth: 300 }}>
              <OptionList
                options={Object.keys(SORTS)}
                selected={[sortBy]}
                onPick={(next) => {
                  setSortBy(next);
                  setOpenPicker(null);
                }}
              />
            </View>
          )}
          {openPicker === 'date' && (
            <View
              className="mb-3 rounded-2xl border border-[#ECE3E6] dark:border-white/10 bg-white dark:bg-[#2A2024] p-3"
              style={{ maxWidth: 420 }}
            >
              <Text className="mb-3 text-xs text-[#786C72] dark:text-[#A89BA1]">
                {tr('Choose your event date to see only the artists who are free.')}
              </Text>
              <MonthCalendar
                selected={eventDay || undefined}
                onPick={(day) => {
                  setEventDay(day);
                  setOpenPicker(null);
                }}
              />
              {eventDay !== '' && (
                <Pressable
                  onPress={() => {
                    setEventDay('');
                    setOpenPicker(null);
                  }}
                  accessibilityRole="button"
                  className="mt-2 items-center rounded-full border border-[#FFC9D3] dark:border-[#E11D48]/40 bg-[#FFF0F3] dark:bg-[#E11D48]/20 py-2.5 active:opacity-80"
                >
                  <Text className="text-xs font-bold text-[#E11D48] dark:text-[#FF8FA5]">
                    {tr('Any date')}
                  </Text>
                </Pressable>
              )}
            </View>
          )}

          {/* Results summary */}
          <View className="flex-row items-center justify-between mb-3">
            <Text className="text-xs font-bold text-[#786C72] dark:text-[#A89BA1]">
              {filteredArtists.length === 1 ? tr('1 Artist') : tr('{0} Artists', filteredArtists.length)}
            </Text>
            {filtersActive && (
              <Pressable onPress={resetFilters}>
                <Text className="text-xs font-bold text-[#E11D48] dark:text-[#FF8FA5]">
                  {tr('Reset Filters')}
                </Text>
              </Pressable>
            )}
          </View>

          {filteredArtists.length === 0 ? (
            <View className="rounded-3xl border border-dashed border-[#DACFD4] dark:border-white/15 bg-white/70 dark:bg-white/[0.08] p-8 items-center mb-6" style={glassCardStyle}>
              <Text className="font-display text-base font-extrabold text-[#1C1418] dark:text-[#F7F1F3]">
                {tr('No artists match these filters')}
              </Text>
              <Text className="text-xs text-[#786C72] dark:text-[#A89BA1] text-center mt-1">
                {tr('Clear filters or trigger an Urgent SOS Broadcast.')}
              </Text>
              <View className="flex-row gap-2.5 mt-4">
                <GlassPressable
                  onPress={resetFilters}
                  className="rounded-full bg-[#E11D48] px-5 py-2.5"
                >
                  <Text className="text-xs font-bold text-white">{tr('Reset Filters')}</Text>
                </GlassPressable>
                <GlassPressable
                  onPress={() => router.push('/manager/sos')}
                  className="rounded-full bg-[#F04E14] px-5 py-2.5"
                >
                  <Text className="text-xs font-bold text-white">{tr('SOS Alert')}</Text>
                </GlassPressable>
              </View>
            </View>
          ) : (
            <View
              style={{
                flexDirection: 'row',
                flexWrap: 'wrap',
                justifyContent: columns === 1 ? 'flex-start' : 'space-between',
              }}
            >
              {filteredArtists.map((artist, idx) => (
                <View key={artist.id} style={{ width: cardWidthPct }}>
                  <StageReveal delayMs={Math.min(idx * 45, 220)}>
                    <ArtistCard
                      artist={artist}
                      index={idx}
                      onPress={() =>
                        router.push({
                          pathname: '/artist/[id]',
                          params: { id: artist.artist_id, ...(eventDay ? { date: eventDay } : {}) },
                        })
                      }
                    />
                  </StageReveal>
                </View>
              ))}
            </View>
          )}

          {/* Trending rail */}
          <View className="flex-row items-center justify-between mt-3 mb-3">
            <Text className="font-display text-lg font-extrabold text-[#1C1418] dark:text-[#F7F1F3]">
              {tr('Trending in Punjab')}
            </Text>
            <Pressable onPress={resetFilters}>
              <Text className="text-xs font-bold text-[#E11D48] dark:text-[#FF8FA5]">
                {tr('View All →')}
              </Text>
            </Pressable>
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View className="flex-row gap-3 pr-4">
              {freeArtists.map((artist) => {
                const imgUri = getArtistCoverUri(artist);
                return (
                  <Pressable
                    key={`trend-${artist.id}`}
                    onPress={() => router.push(`/artist/${artist.artist_id}`)}
                    className="w-40 rounded-3xl bg-white/80 dark:bg-[#241B1F]/80 border border-white/60 dark:border-white/10 overflow-hidden active:opacity-90"
                    style={glassCardStyle}
                  >
                    <View className="relative h-28 bg-[#F5EEF0] dark:bg-white/10">
                      <Image
                        source={{ uri: imgUri }}
                        className="w-full h-full"
                        resizeMode="cover"
                      />
                      {artist.profile?.avatar_url && (
                        <Image
                          source={{ uri: artist.profile.avatar_url }}
                          className="h-8 w-8 rounded-full border-2 border-white absolute bottom-2 left-2"
                        />
                      )}
                    </View>
                    <View className="p-3">
                      <Text
                        className="font-display text-xs font-extrabold text-[#1C1418] dark:text-[#F7F1F3]"
                        numberOfLines={1}
                      >
                        {artist.stage_name}
                      </Text>
                      <Text className="text-xs font-bold text-[#E11D48] dark:text-[#FF8FA5] mt-1">
                        {formatINR(artist.base_charge)}
                      </Text>
                      <View className="flex-row items-center gap-1 mt-1">
                        <Star size={10} color={palette.gold} fill={palette.gold} />
                        <Text className="text-[11px] text-[#786C72] dark:text-[#A89BA1]">
                          {tr('{0} · {1}y', tr(artist.profile?.city || 'Punjab'), artist.experience_years)}
                        </Text>
                      </View>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </ScrollView>
        </View>
      </FormScrollView>
    </View>
  );
}

const glassCardStyle = dropShadow({
  shadowColor: '#2D2428',
  shadowOpacity: 0.06,
  shadowRadius: 12,
  shadowOffset: { width: 0, height: 5 },
});

const brandShadow = dropShadow({
  shadowColor: '#E11D48',
  shadowOpacity: 0.3,
  shadowRadius: 14,
  shadowOffset: { width: 0, height: 8 },
});
