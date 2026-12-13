import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  BadgeCheck,
  Bell,
  ChevronDown,
  ChevronRight,
  Clapperboard,
  Heart,
  MapPin,
  Play,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Star,
  X,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ARTIST_CATEGORIES,
  BUDGET_RANGES,
  EVENT_TYPES,
  PUNJAB_CITIES,
  formatINR,
  getInitials,
} from '@showwale/shared';
import { BrandLogo } from '@/components/BrandLogo';
import { ArtistCard, getArtistCoverUri } from '@/components/ArtistCard';
import { PulsingDot, StageReveal } from '@/components/MusicMotion';
import { extractArtistReels } from '@/components/ReelPlayer';
import { useShowWale } from '@/context/ShowWaleContext';

export default function ManagerDiscoverScreen() {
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
    mode,
    shortlistIds,
    syncError,
    refreshData,
    switchDemoRole,
  } = useShowWale();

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
  const [selectedEventType, setSelectedEventType] = useState<string>('All');
  const [budgetIdx, setBudgetIdx] = useState<number>(0);
  const [onlyAvailable, setOnlyAvailable] = useState<boolean>(true);
  const [onlySaved, setOnlySaved] = useState<boolean>(false);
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

  const filteredArtists = useMemo(() => {
    const budget = BUDGET_RANGES[budgetIdx] ?? BUDGET_RANGES[0];
    const q = query.trim().toLowerCase();

    return artists.filter((artist) => {
      if (onlyAvailable && !artist.is_available) return false;
      if (onlySaved && !shortlistIds.includes(artist.artist_id)) return false;

      if (selectedCategory !== 'All' && artist.category !== selectedCategory) {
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

      if (
        artist.base_charge < budget.min ||
        artist.base_charge > budget.max
      ) {
        return false;
      }

      if (q) {
        const haystack = [
          artist.stage_name,
          artist.category,
          artist.bio,
          artist.profile?.city,
          ...(artist.cities_covered || []),
          ...(artist.event_types || []),
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });
  }, [
    artists,
    query,
    selectedCity,
    selectedCategory,
    selectedEventType,
    budgetIdx,
    onlyAvailable,
    onlySaved,
    shortlistIds,
  ]);

  const resetFilters = () => {
    setQuery('');
    setSelectedCity('All');
    setSelectedCategory('All');
    setSelectedEventType('All');
    setBudgetIdx(0);
    setOnlyAvailable(true);
    setOnlySaved(false);
  };

  const handleSwitchDemo = async () => {
    await switchDemoRole();
    router.replace('/performer');
  };

  return (
    <SafeAreaView className="flex-1 bg-[#F5F7FA]" edges={['top']}>
      {/* Clean Light Top Navigation Bar */}
      <View className="px-4 pt-2.5 pb-3 border-b border-[#E5EAF2] bg-white">
        <View className="max-w-5xl w-full self-center flex-row items-center justify-between gap-2">
          <View className="flex-row items-center gap-2.5 flex-1 min-w-0">
            <BrandLogo size={36} radius={10} />
            <Pressable
              onPress={() => setShowCityPicker((v) => !v)}
              className="flex-row items-center gap-2 rounded-full bg-[#F1F5F9] border border-[#E2E8F0] px-3.5 py-2 active:opacity-85 shrink"
            >
              <MapPin size={14} color="#1B5EFF" />
              <Text
                className="text-xs font-bold text-[#0F172A]"
                numberOfLines={1}
              >
                {selectedCity === 'All'
                  ? profile?.city || 'All Punjab'
                  : selectedCity}
              </Text>
              <ChevronDown size={14} color="#64748B" />
            </Pressable>
          </View>

          <View className="flex-row items-center gap-2 shrink-0">
            {mode === 'demo' && (
              <Pressable
                onPress={() => void handleSwitchDemo()}
                className="flex-row items-center gap-1 rounded-full bg-[#EEF4FF] border border-[#C7D7FE] px-3 py-1.5"
              >
                <RefreshCw size={11} color="#1B5EFF" />
                <Text className="text-[11px] font-bold text-[#1B5EFF]">
                  Artist Mode
                </Text>
              </Pressable>
            )}

            <Pressable
              onPress={() => router.push('/manager/sos')}
              style={{ width: 36, height: 36 }}
              className="rounded-full bg-[#F1F5F9] border border-[#E2E8F0] items-center justify-center"
            >
              <Bell size={15} color="#0F172A" />
            </Pressable>

            <Pressable
              onPress={() => router.push('/manager/profile')}
              style={{
                width: 36,
                height: 36,
                borderRadius: 18,
                overflow: 'hidden',
                borderWidth: 1,
                borderColor: '#C7D7FE',
                backgroundColor: '#EEF4FF',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {profile?.avatar_url ? (
                <Image
                  source={{ uri: profile.avatar_url }}
                  style={{ width: 36, height: 36 }}
                  resizeMode="cover"
                />
              ) : (
                <Text className="text-xs font-bold text-[#1B5EFF]">
                  {getInitials(profile?.full_name || 'SW')}
                </Text>
              )}
            </Pressable>
          </View>
        </View>
      </View>

      <ScrollView className="flex-1 px-4 pt-3.5">
        <View className="max-w-5xl w-full self-center pb-14">
          {showCityPicker && (
            <View className="rounded-3xl bg-white border border-[#E5EAF2] p-4 mb-3.5 shadow-sm">
              <Text className="text-xs font-bold text-[#475569] mb-2">
                Select Punjab Hub
              </Text>
              <View className="flex-row flex-wrap gap-2">
                {['All', ...PUNJAB_CITIES.slice(0, 7)].map((c) => (
                  <Pressable
                    key={c}
                    onPress={() => {
                      setSelectedCity(c);
                      setShowCityPicker(false);
                    }}
                    className={`rounded-full px-3 py-1.5 border ${
                      selectedCity === c
                        ? 'bg-[#1B5EFF] border-[#1B5EFF]'
                        : 'bg-[#F8FAFC] border-[#E2E8F0]'
                    }`}
                  >
                    <Text
                      className={`text-xs font-bold ${
                        selectedCity === c ? 'text-white' : 'text-[#475569]'
                      }`}
                    >
                      {c === 'All' ? 'All Punjab' : c}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
          )}

          {/* Header & Reels Quick Launch */}
          <View className="flex-row items-center justify-between mb-3">
            <View>
              <Text className="font-display text-2xl font-extrabold text-[#0F172A]">
                Discover Talent
              </Text>
              <Text className="text-xs text-[#64748B]">
                Swipe Reels or filter verified Punjab performers
              </Text>
            </View>
            <Pressable
              onPress={() => router.push('/manager/reels')}
              className="flex-row items-center gap-1.5 rounded-full bg-[#1B5EFF] px-3.5 py-2 active:opacity-90"
            >
              <Clapperboard size={14} color="#FFFFFF" />
              <Text className="text-xs font-bold text-white">Watch Reels</Text>
            </Pressable>
          </View>

          {/* Search Bar + Filter Button */}
          <View className="flex-row items-center gap-2 mb-3.5">
            <View className="flex-1 flex-row items-center gap-2.5 rounded-full bg-white border border-[#E2E8F0] px-4 py-2.5 shadow-sm">
              <Search size={17} color="#64748B" />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder="Search Singer, DJ, Dhol, Bhangra..."
                placeholderTextColor="#94A3B8"
                className="flex-1 text-sm text-[#0F172A]"
              />
              {query.length > 0 && (
                <Pressable onPress={() => setQuery('')}>
                  <X size={16} color="#94A3B8" />
                </Pressable>
              )}
            </View>

            <Pressable
              onPress={() => setShowMoreFilters((v) => !v)}
              className={`h-11 w-11 rounded-full border items-center justify-center shadow-sm ${
                showMoreFilters
                  ? 'bg-[#1B5EFF] border-[#1B5EFF]'
                  : 'bg-white border-[#E2E8F0]'
              }`}
            >
              <SlidersHorizontal
                size={17}
                color={showMoreFilters ? '#FFFFFF' : '#0F172A'}
              />
            </Pressable>
          </View>

          {/* Practical Stage Reels Swipe Gallery Rail (Matching Template 2 Card Strip) */}
          {reelPreviewItems.length > 0 && (
            <View className="mb-4">
              <View className="flex-row items-center justify-between mb-2.5">
                <Text className="font-display text-base font-extrabold text-[#0F172A]">
                  Stage Reels Feed
                </Text>
                <Pressable
                  onPress={() => router.push('/manager/reels')}
                  className="flex-row items-center gap-0.5"
                >
                  <Text className="text-xs font-bold text-[#1B5EFF]">
                    Play All Reels
                  </Text>
                  <ChevronRight size={14} color="#1B5EFF" />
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
                        className="w-32 h-48 rounded-2xl overflow-hidden bg-[#0F172A] relative border border-[#E2E8F0]"
                      >
                        <Image
                          source={{ uri: thumb }}
                          className="w-full h-full"
                          resizeMode="cover"
                        />
                        <LinearGradient
                          colors={['rgba(15,23,42,0.1)', 'rgba(15,23,42,0.88)']}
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
                            {item.artist.category}
                          </Text>
                        </View>
                        <View className="absolute top-2 right-2 h-6 w-6 rounded-full bg-white/90 items-center justify-center">
                          <Play size={11} color="#1B5EFF" fill="#1B5EFF" />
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
                              <BadgeCheck
                                size={12}
                                color="#1B5EFF"
                                fill="#FFFFFF"
                              />
                            )}
                          </View>
                          <Text className="text-[10px] text-slate-300 mt-0.5">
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

          {/* Dismissible Urgent SOS Alert Banner */}
          {!sosBannerDismissed && (
            <Pressable
              onPress={() => router.push('/manager/sos')}
              className="rounded-2xl bg-[#FEF2F2] border border-[#FECACA] px-4 py-3 mb-3.5 flex-row items-center gap-3 active:opacity-90"
            >
              <PulsingDot size={9} color="#EF4444" />
              <View className="flex-1">
                <Text className="text-xs font-bold text-[#DC2626]">
                  {openSos
                    ? `Active SOS: ${openSos.venue_address}`
                    : 'Need an urgent standby performer tonight?'}
                </Text>
                <Text className="text-xs text-[#7F1D1D] mt-0.5">
                  {openSos
                    ? `${openSos.required_category} · ${openSos.city} · ${formatINR(openSos.offered_price)}`
                    : 'Broadcast 1-tap SOS alert to nearby verified artists'}
                </Text>
              </View>
              <Pressable
                onPress={(e) => {
                  e.stopPropagation();
                  setSosBannerDismissed(true);
                }}
                className="p-1"
              >
                <X size={15} color="#EF4444" />
              </Pressable>
            </Pressable>
          )}

          {syncError && (
            <View className="rounded-2xl bg-[#FEF2F2] border border-[#FECACA] px-4 py-3 mb-3.5 flex-row items-center justify-between gap-3">
              <Text className="text-xs font-semibold text-[#DC2626] flex-1">
                {syncError}
              </Text>
              <Pressable
                onPress={() => void refreshData()}
                className="rounded-full bg-[#EF4444] px-3 py-1"
              >
                <Text className="text-[11px] font-bold text-white">Retry</Text>
              </Pressable>
            </View>
          )}

          {/* Genre + Saved Shortlist Pills */}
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
                    ? 'bg-[#EF4444] border-[#EF4444]'
                    : 'bg-white border-[#E2E8F0]'
                }`}
              >
                <Heart
                  size={12}
                  color={onlySaved ? '#FFFFFF' : '#EF4444'}
                  fill={onlySaved ? '#FFFFFF' : 'transparent'}
                />
                <Text
                  className={`text-xs font-bold ${
                    onlySaved ? 'text-white' : 'text-[#475569]'
                  }`}
                >
                  Saved ({shortlistIds.length})
                </Text>
              </Pressable>

              {['All', ...ARTIST_CATEGORIES].map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <Pressable
                    key={cat}
                    onPress={() => setSelectedCategory(cat)}
                    className={`rounded-full px-4 py-2 border ${
                      active
                        ? 'bg-[#1B5EFF] border-[#1B5EFF]'
                        : 'bg-white border-[#E2E8F0]'
                    }`}
                  >
                    <Text
                      className={`text-xs font-bold ${
                        active ? 'text-white' : 'text-[#475569]'
                      }`}
                    >
                      {cat}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </ScrollView>

          {showMoreFilters && (
            <View className="rounded-3xl bg-white border border-[#E5EAF2] p-4 mb-4 shadow-sm">
              <Text className="text-xs font-bold text-[#475569] mb-2">
                Event Format
              </Text>
              <View className="flex-row flex-wrap gap-1.5 mb-4">
                {['All', ...EVENT_TYPES].map((ev) => (
                  <Pressable
                    key={ev}
                    onPress={() => setSelectedEventType(ev)}
                    className={`rounded-full px-3 py-1.5 border ${
                      selectedEventType === ev
                        ? 'bg-[#1B5EFF] border-[#1B5EFF]'
                        : 'bg-[#F8FAFC] border-[#E2E8F0]'
                    }`}
                  >
                    <Text
                      className={`text-xs font-bold ${
                        selectedEventType === ev
                          ? 'text-white'
                          : 'text-[#475569]'
                      }`}
                    >
                      {ev}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <Text className="text-xs font-bold text-[#475569] mb-2">
                Budget Range (INR)
              </Text>
              <View className="flex-row flex-wrap gap-1.5 mb-4">
                {BUDGET_RANGES.map((range, idx) => (
                  <Pressable
                    key={range.label}
                    onPress={() => setBudgetIdx(idx)}
                    className={`rounded-full px-3 py-1.5 border ${
                      budgetIdx === idx
                        ? 'bg-[#1B5EFF] border-[#1B5EFF]'
                        : 'bg-[#F8FAFC] border-[#E2E8F0]'
                    }`}
                  >
                    <Text
                      className={`text-xs font-bold ${
                        budgetIdx === idx ? 'text-white' : 'text-[#475569]'
                      }`}
                    >
                      {range.label}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <View className="flex-row flex-wrap gap-2">
                <Pressable
                  onPress={() => setOnlyAvailable((v) => !v)}
                  className={`rounded-full px-3.5 py-1.5 border ${
                    onlyAvailable
                      ? 'bg-[#1B5EFF] border-[#1B5EFF]'
                      : 'bg-[#F8FAFC] border-[#E2E8F0]'
                  }`}
                >
                  <Text
                    className={`text-xs font-bold ${
                      onlyAvailable ? 'text-white' : 'text-[#475569]'
                    }`}
                  >
                    Available Only
                  </Text>
                </Pressable>
              </View>
            </View>
          )}

          {/* Results Summary */}
          <View className="flex-row items-center justify-between mb-3">
            <Text className="text-xs font-bold text-[#64748B]">
              {filteredArtists.length} Verified Artist
              {filteredArtists.length === 1 ? '' : 's'}
            </Text>
            {(selectedCity !== 'All' ||
              selectedCategory !== 'All' ||
              selectedEventType !== 'All' ||
              budgetIdx !== 0 ||
              query.length > 0) && (
              <Pressable onPress={resetFilters}>
                <Text className="text-xs font-bold text-[#1B5EFF]">
                  Reset Filters
                </Text>
              </Pressable>
            )}
          </View>

          {filteredArtists.length === 0 ? (
            <View className="rounded-3xl border border-dashed border-[#CBD5E1] bg-white p-8 items-center mb-6">
              <Text className="font-display text-base font-extrabold text-[#0F172A]">
                No artists match these filters
              </Text>
              <Text className="text-xs text-[#64748B] text-center mt-1">
                Clear filters or trigger an Urgent SOS Broadcast.
              </Text>
              <View className="flex-row gap-2.5 mt-4">
                <Pressable
                  onPress={resetFilters}
                  className="rounded-full bg-[#1B5EFF] px-5 py-2.5"
                >
                  <Text className="text-xs font-bold text-white">
                    Reset Filters
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => router.push('/manager/sos')}
                  className="rounded-full bg-[#EF4444] px-5 py-2.5"
                >
                  <Text className="text-xs font-bold text-white">SOS Alert</Text>
                </Pressable>
              </View>
            </View>
          ) : (
            filteredArtists.map((artist, idx) => (
              <StageReveal key={artist.id} delayMs={Math.min(idx * 45, 220)}>
                <ArtistCard
                  artist={artist}
                  index={idx}
                  onPress={() => router.push(`/artist/${artist.artist_id}`)}
                />
              </StageReveal>
            ))
          )}

          {/* Trending Lineup Strip */}
          <View className="flex-row items-center justify-between mt-3 mb-3">
            <Text className="font-display text-lg font-extrabold text-[#0F172A]">
              Trending in Punjab
            </Text>
            <Pressable onPress={resetFilters}>
              <Text className="text-xs font-bold text-[#1B5EFF]">
                View All →
              </Text>
            </Pressable>
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View className="flex-row gap-3 pr-4">
              {artists.map((artist) => {
                const imgUri = getArtistCoverUri(artist);
                return (
                  <Pressable
                    key={`trend-${artist.id}`}
                    onPress={() => router.push(`/artist/${artist.artist_id}`)}
                    className="w-40 rounded-3xl bg-white border border-[#E5EAF2] overflow-hidden active:opacity-90 shadow-sm"
                  >
                    <View className="relative h-28 bg-[#EEF3F8]">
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
                        className="font-display text-xs font-extrabold text-[#0F172A]"
                        numberOfLines={1}
                      >
                        {artist.stage_name}
                      </Text>
                      <Text className="text-xs font-bold text-[#1B5EFF] mt-1">
                        {formatINR(artist.base_charge)}
                      </Text>
                      <View className="flex-row items-center gap-1 mt-1">
                        <Star size={10} color="#F59E0B" fill="#F59E0B" />
                        <Text className="text-[11px] text-[#64748B]">
                          {artist.profile?.city || 'Punjab'} ·{' '}
                          {artist.experience_years}y
                        </Text>
                      </View>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </ScrollView>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
