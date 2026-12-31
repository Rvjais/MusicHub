import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  ArrowLeft,
  BadgeCheck,
  Calendar,
  Camera,
  CheckCircle2,
  ExternalLink,
  Film,
  Heart,
  MapPin,
  MessageSquare,
  Phone,
  Play,
  Share2,
  Star,
  X,
  Zap,
} from 'lucide-react-native';
import { useCalls } from '@/context/CallContext';
import { useCoversApp } from '@/lib/calls/covering';
import { GlassPressable } from '@/components/glass';
import { InkIcon } from '@/components/InkIcon';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { CONTENT_MAX_WIDTH, shadow, useAppTheme } from '@/theme/glass';
import {
  EVENT_TYPES,
  PUNJAB_CITIES,
  formatEventTime,
  formatINR,
  isValidFutureEventDate,
  type ArtistListing,
  type CompletedEventItem,
  type MediaItem,
  type Profile,
  type Review,
} from '@showwale/shared';
import { getArtistCoverUri } from '@/components/ArtistCard';
import { useBannerUpload } from '@/components/BannerEditor';
import { CalendarKey, DateField } from '@/components/MonthCalendar';
import { CompletedEventCard } from '@/components/CompletedEventCard';
import { PulsingDot, StageReveal } from '@/components/MusicMotion';
import { Reveal } from '@/components/motion';
import { isDirectVideoUrl } from '@/components/ReelPlayer';
import {
  useShowWale,
  type CreateBookingInput,
} from '@/context/ShowWaleContext';
import { SelectField } from '@/components/SelectField';
import { FormScrollView } from '@/components/keyboard';
import { BrandedLoader } from '@/components/GlassSkeleton';
import { shareArtist } from '@/lib/share';
import { useBusyDays } from '@/lib/useBusyDays';
import { timeAgo, tr } from '@/lib/i18n';

// From late morning, through the night, to early morning.
const START_TIMES = Array.from({ length: 48 }, (_, i) => {
  const half = (i + 20) % 48;
  return `${String(Math.floor(half / 2)).padStart(2, '0')}:${half % 2 ? '30' : '00'}`;
});
const timeLabel = (time: string) => formatEventTime(`2026-01-01T${time}:00`);

type ProfileTab = 'about' | 'videos' | 'experience' | 'reviews';

function ArtistDetailContent({
  artist,
  profile,
  artistReviews,
  initialBookingOpen,
  initialDay,
  isSaved,
  onToggleSave,
  createBooking,
}: {
  artist: ArtistListing;
  profile: Profile | null;
  artistReviews: Review[];
  initialBookingOpen: boolean;
  /** YYYY-MM-DD, or '' */
  initialDay: string;
  isSaved: boolean;
  onToggleSave: () => Promise<{ error?: string }>;
  createBooking: (
    input: CreateBookingInput
  ) => Promise<{ error?: string }>;
}) {
  const insets = useSafeAreaInsets();
  const theme = useAppTheme();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<ProfileTab>('about');
  const isOwnPage = profile?.id === artist.artist_id;
  const takesBookings = artist.is_available && profile?.role !== 'artist';
  const [bookingModalOpen, setBookingModalOpen] = useState(initialBookingOpen && takesBookings);
  useCoversApp(bookingModalOpen);
  const [selectedCity, setSelectedCity] = useState<string>(
    artist.profile?.city || 'Ludhiana'
  );
  const [venueAddress, setVenueAddress] = useState('');
  const [eventType, setEventType] = useState<string>(
    artist.event_types?.[0] || 'Wedding'
  );
  const [eventDay, setEventDay] = useState(initialDay);
  const [startTime, setStartTime] = useState('19:30');
  const busyDays = useBusyDays(bookingModalOpen, artist.artist_id);
  const dayMarks = useMemo(
    () =>
      Object.fromEntries(
        busyDays.map((d) => [d.day, d.has_show ? ('show' as const) : ('busy' as const)])
      ),
    [busyDays]
  );
  const [offerPrice, setOfferPrice] = useState(
    String(artist.base_charge ?? 45000)
  );
  const [linkCopied, setLinkCopied] = useState(false);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [bookingSuccess, setBookingSuccess] = useState(false);
  const redirectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (redirectTimerRef.current) clearTimeout(redirectTimerRef.current);
    };
  }, []);

  const coverUri = getArtistCoverUri(artist);
  const banner = useBannerUpload();
  const avatarUri = artist.profile?.avatar_url || coverUri;
  // The database gives new artists a default score; only show earned ones.
  const ratingLabel =
    artist.review_count > 0 ? Number(artist.rating_avg).toFixed(2) : tr('New');

  const ensureSignedIn = (): boolean => {
    if (!profile) {
      router.push('/login');
      return false;
    }
    return true;
  };

  const openBookingWithPrice = (price: number) => {
    if (!artist.is_available) return;
    const allowed = ensureSignedIn();
    if (!allowed) return;
    setOfferPrice(String(price));
    setBookingError(
      profile?.role === 'artist'
        ? tr('Artist accounts cannot create manager bookings. Sign in with an Event Manager account.')
        : null
    );
    setBookingSuccess(false);
    setBookingModalOpen(true);
  };

  const handleMessageArtist = () => {
    const allowed = ensureSignedIn();
    if (!allowed) return;
    router.push(`/chat/${artist.artist_id}`);
  };

  const { startCall } = useCalls();
  const [callError, setCallError] = useState<string | null>(null);
  const handleCallArtist = async () => {
    setCallError(null);
    const { error } = await startCall({
      id: artist.artist_id,
      name: artist.stage_name,
      avatar: artist.profile?.avatar_url ?? null,
    });
    if (error) setCallError(tr(error));
  };

  const handleShare = async () => {
    if (await shareArtist(artist.artist_id, artist.stage_name)) {
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 2500);
    }
  };

  const handleOpenMedia = (media: MediaItem) => {
    router.push({
      pathname: '/media/[artistId]',
      params: { artistId: artist.artist_id, url: media.url },
    });
  };

  const handleSubmitBooking = async () => {
    setBookingError(null);
    if (profile?.role === 'artist') {
      setBookingError(
        tr('Artist accounts cannot send booking requests. Sign in with an Event Manager account.')
      );
      return;
    }
    if (!ensureSignedIn()) return;
    if (!venueAddress.trim()) {
      setBookingError(tr('Enter the venue / palace address in Punjab.'));
      return;
    }

    if (!eventDay) {
      setBookingError(tr('Choose the event date.'));
      return;
    }
    const startsAt = new Date(`${eventDay}T${startTime}:00`);
    if (!isValidFutureEventDate(startsAt)) {
      setBookingError(tr('That time has already passed. Choose a later one.'));
      return;
    }

    const priceNum = Number(offerPrice.replace(/[^0-9.]/g, ''));
    if (!Number.isFinite(priceNum) || priceNum <= 0) {
      setBookingError(tr('Enter a valid booking fee in INR.'));
      return;
    }

    setSubmitting(true);
    const res = await createBooking({
      artistId: artist.artist_id,
      eventDate: startsAt.toISOString(),
      venueAddress: venueAddress.trim(),
      city: selectedCity,
      eventType,
      agreedPrice: priceNum,
      notes: notes.trim(),
    });
    setSubmitting(false);

    if (res.error) {
      setBookingError(res.error);
      return;
    }

    setBookingSuccess(true);
    redirectTimerRef.current = setTimeout(() => {
      setBookingModalOpen(false);
      router.push('/manager/bookings');
    }, 850);
  };

  const firstReel = (artist.media_urls || []).find((m) => m.type === 'video');

  const completedEvents = useMemo<CompletedEventItem[]>(() => {
    const reviewsByBookingId = new Map(
      artistReviews.map((rev) => [rev.booking_id, rev])
    );
    return (artist.completed_events ?? []).map((ev) => {
      const rev = reviewsByBookingId.get(ev.booking_id);
      if (!rev) return ev;
      return {
        ...ev,
        manager_rating: ev.manager_rating ?? rev.rating,
        manager_feedback: ev.manager_feedback ?? rev.comment,
      };
    });
  }, [artist.completed_events, artistReviews]);

  const extraReviews = useMemo(() => {
    const eventBookingIds = new Set(
      completedEvents.map((ev) => ev.booking_id)
    );
    return artistReviews.filter((rev) => !eventBookingIds.has(rev.booking_id));
  }, [completedEvents, artistReviews]);

  const ratedServiceEvents = useMemo(
    () =>
      completedEvents.filter((ev) => typeof ev.artist_rating === 'number'),
    [completedEvents]
  );

  const artistServiceAvg = useMemo(() => {
    if (ratedServiceEvents.length === 0) return null;
    const sum = ratedServiceEvents.reduce(
      (acc, ev) => acc + (ev.artist_rating ?? 0),
      0
    );
    return (sum / ratedServiceEvents.length).toFixed(2);
  }, [ratedServiceEvents]);

  return (
    <SafeAreaView className="flex-1" edges={['top']}>
      <ScrollView className="flex-1">
        <View
          className="w-full self-center pb-28 sm:px-4 sm:pt-4"
          style={{ maxWidth: CONTENT_MAX_WIDTH }}
        >
          {/* Template 1 Inspired White Floating Showcase Card */}
          <View
            className="bg-white/80 dark:bg-[#241B1F]/80 sm:rounded-3xl overflow-hidden border-b sm:border border-white/60 dark:border-white/10"
            style={shadow.md}
          >
            {/* Hero Visual Container */}
            <View className="relative h-72 bg-[#F5EEF0] dark:bg-white/10" style={{ height: 288 }}>
              <Image
                source={{ uri: coverUri }}
                className="w-full h-full"
                style={{ width: '100%', height: 288 }}
                resizeMode="cover"
              />

              {linkCopied && (
                <View
                  accessibilityLiveRegion="polite"
                  className="absolute top-16 right-4 rounded-full bg-black/80 px-3.5 py-2"
                >
                  <Text className="text-xs font-bold text-white">{tr('Link copied')}</Text>
                </View>
              )}

              {/* Top Floating Back, Watch Reel & Message Circular Controls */}
              <View className="absolute top-4 left-4 right-4 flex-row items-center justify-between">
                <Pressable
                  onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
                  accessibilityRole="button"
                  accessibilityLabel={tr('Go back')}
                  className="h-10 w-10 rounded-full bg-white/95 dark:bg-[#1D1519] border border-[#ECE3E6] dark:border-white/10 items-center justify-center shadow-sm"
                >
                  <InkIcon icon={ArrowLeft} size={17} />
                </Pressable>

                <View className="flex-row items-center gap-2">
                  {firstReel && (
                    <Pressable
                      onPress={() => handleOpenMedia(firstReel)}
                      className="flex-row items-center gap-1.5 rounded-full bg-white/95 dark:bg-[#1D1519] border border-[#ECE3E6] dark:border-white/10 px-3.5 py-2 shadow-sm"
                    >
                      <Play size={13} color="#E11D48" fill="#E11D48" />
                      <Text className="text-xs font-bold text-[#1C1418] dark:text-[#F7F1F3]">
                        {tr('Play Reel')}
                      </Text>
                    </Pressable>
                  )}
                  <Pressable
                    onPress={() => void onToggleSave()}
                    className={`h-10 w-10 rounded-full border items-center justify-center shadow-sm ${
                      isSaved
                        ? 'bg-[#F04E14] border-[#F04E14]'
                        : 'bg-white/95 dark:bg-[#1D1519] border-[#ECE3E6] dark:border-white/10'
                    }`}
                  >
                    <Heart
                      size={16}
                      color={isSaved ? '#FFFFFF' : theme.ink}
                      fill={isSaved ? '#FFFFFF' : 'transparent'}
                    />
                  </Pressable>
                  <Pressable
                    onPress={() => void handleShare()}
                    accessibilityRole="button"
                    accessibilityLabel={tr('Share this artist')}
                    className="h-10 w-10 rounded-full bg-white/95 dark:bg-[#1D1519] border border-[#ECE3E6] dark:border-white/10 items-center justify-center shadow-sm"
                  >
                    <InkIcon icon={Share2} size={15} />
                  </Pressable>
                </View>
              </View>

              {/* Bottom Left Red SOS Pill (Template 1 Style) */}
              {artist.is_available && artist.is_sos_available && (
                <View className="absolute bottom-4 left-4 flex-row items-center gap-1.5 rounded-full bg-[#F04E14] px-3 py-1.5 shadow-sm">
                  <PulsingDot size={7} color="#FFFFFF" />
                  <Text className="text-[11px] font-bold text-white">{tr('SOS Ready')}</Text>
                </View>
              )}

              {/* Only the artist sees this, on their own page */}
              {isOwnPage && (
                <View className="absolute bottom-4 right-4 items-end gap-1.5">
                  {banner.error && (
                    <View
                      accessibilityLiveRegion="polite"
                      className="rounded-2xl bg-black/80 px-3.5 py-2"
                      style={{ maxWidth: 260 }}
                    >
                      <Text className="text-xs font-bold text-white">{banner.error}</Text>
                    </View>
                  )}
                  <Pressable
                    disabled={banner.busy}
                    onPress={() => void banner.pick()}
                    accessibilityRole="button"
                    className="flex-row items-center gap-1.5 rounded-full bg-white/95 dark:bg-[#1D1519] border border-[#ECE3E6] dark:border-white/10 px-3.5 py-2 shadow-sm active:opacity-75"
                  >
                    <InkIcon icon={Camera} size={13} />
                    <Text className="text-xs font-bold text-[#1C1418] dark:text-[#F7F1F3]">
                      {banner.busy
                        ? tr('Uploading...')
                        : artist.cover_url
                          ? tr('Change Banner')
                          : tr('Upload Banner')}
                    </Text>
                  </Pressable>
                </View>
              )}
            </View>

            <StageReveal delayMs={30}>
              <View className="px-5 pt-5 pb-6">
                {/* Identity Row with Verified Badge & Amber Star Rating */}
                <View className="flex-row items-center justify-between mb-2">
                  <View className="flex-row items-center gap-2 flex-1 pr-3">
                    <Image
                      source={{ uri: avatarUri }}
                      className="h-9 w-9 rounded-full border border-[#ECE3E6] dark:border-white/10 bg-[#F5EEF0] dark:bg-white/10"
                      style={{ width: 36, height: 36, borderRadius: 18, flexShrink: 0 }}
                      resizeMode="cover"
                    />
                    <Text className="text-xs font-bold text-[#594E54] dark:text-[#DACFD4]">
                      {artist.profile?.full_name || artist.stage_name}
                    </Text>
                    {artist.is_verified && (
                      <BadgeCheck size={16} color="#E11D48" fill="#FFF0F3" />
                    )}
                  </View>

                  <View className="flex-row items-center gap-1 rounded-full bg-[#FFF8E1] dark:bg-[#FCB404]/15 border border-[#FFE08A] dark:border-[#FCB404]/40 px-2.5 py-1">
                    <Star size={12} color="#FCB404" fill="#FCB404" />
                    <Text className="text-xs font-bold text-[#1C1418] dark:text-[#F7F1F3]">
                      {ratingLabel}
                    </Text>
                  </View>
                </View>

                {/* Stage Title & Bold Price (Template 1 Split Row) */}
                <View className="flex-row items-start justify-between gap-3">
                  <View className="flex-1">
                    <Text className="font-display text-2xl font-extrabold text-[#1C1418] dark:text-[#F7F1F3] tracking-tight">
                      {artist.stage_name}
                    </Text>
                    <View className="flex-row items-center gap-1.5 mt-1">
                      <Text className="text-xs font-semibold text-[#E11D48] dark:text-[#FF8FA5]">
                        {tr(artist.category)}
                      </Text>
                      <Text className="text-xs text-[#A89BA1] dark:text-[#786C72]">·</Text>
                      <MapPin size={12} color="#786C72" />
                      <Text className="text-xs text-[#786C72] dark:text-[#A89BA1]">
                        {tr('{0}, Punjab', tr(artist.profile?.city || 'Ludhiana'))}
                      </Text>
                    </View>
                    {(artist.subcategories?.length ?? 0) > 0 && (
                      <Text className="text-xs font-semibold text-[#594E54] dark:text-[#DACFD4] mt-1 leading-5">
                        {artist.subcategories?.join(' · ')}
                      </Text>
                    )}
                  </View>

                  <View className="items-end">
                    <Text className="text-[11px] font-medium text-[#786C72] dark:text-[#A89BA1]">
                      {tr('Starting fee')}
                    </Text>
                    <Text className="font-display text-xl font-extrabold text-[#1C1418] dark:text-[#F7F1F3]">
                      {formatINR(artist.base_charge)}
                    </Text>
                  </View>
                </View>

                {/* Quick Event Type Selector Pills (Pill Picker) */}
                <View className="flex-row flex-wrap gap-2 mt-4">
                    {(artist.event_types || ['Wedding', 'Sangeet']).map(
                      (ev) => {
                        const selected = eventType === ev;
                        return (
                          <Pressable
                            key={ev}
                            onPress={() => setEventType(ev)}
                            className={`rounded-full px-4 py-2 border ${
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
                              {tr(ev)}
                            </Text>
                          </Pressable>
                        );
                      }
                    )}
                </View>

                {/* 4-Column Telemetry Strip (Clean Soft Tiles) */}
                <View className="mt-4 rounded-2xl bg-white/60 dark:bg-white/[0.07] border border-white/50 dark:border-white/10 py-3 px-2 flex-row items-center">
                  <View className="flex-1 items-center border-r border-white/60 dark:border-white/10">
                    <View className="flex-row items-center gap-1">
                      <Star size={12} color="#FCB404" fill="#FCB404" />
                      <Text className="text-sm font-extrabold text-[#1C1418] dark:text-[#F7F1F3]">
                        {ratingLabel}
                      </Text>
                    </View>
                    <Text className="text-[11px] text-[#786C72] dark:text-[#A89BA1] mt-0.5">
                      {tr('Rating')}
                    </Text>
                  </View>

                  <View className="flex-1 items-center border-r border-white/60 dark:border-white/10">
                    <Text className="text-sm font-extrabold text-[#1C1418] dark:text-[#F7F1F3]">
                      {completedEvents.length > 0
                        ? completedEvents.length
                        : artist.review_count}
                    </Text>
                    <Text className="text-[11px] text-[#786C72] dark:text-[#A89BA1] mt-0.5">
                      {tr('Events')}
                    </Text>
                  </View>

                  <View className="flex-1 items-center border-r border-white/60 dark:border-white/10">
                    <Text className="text-sm font-extrabold text-[#1C1418] dark:text-[#F7F1F3]">
                      {tr('{0} Yrs', artist.experience_years)}
                    </Text>
                    <Text className="text-[11px] text-[#786C72] dark:text-[#A89BA1] mt-0.5">
                      {tr('Exp')}
                    </Text>
                  </View>

                  <View className="flex-1 items-center">
                    <Text className="text-sm font-extrabold text-[#E11D48] dark:text-[#FF8FA5]">
                      {(artist.media_urls || []).filter((m) => m.type === 'video').length}
                    </Text>
                    <Text className="text-[11px] text-[#786C72] dark:text-[#A89BA1] mt-0.5">
                      {tr('Reels')}
                    </Text>
                  </View>
                </View>

                {/* 4-Tab Section Bar */}
                <View className="flex-row border-b border-white/60 dark:border-white/10 mt-5 mb-4">
                  {(
                    [
                      { key: 'about', label: tr('About') },
                      { key: 'videos', label: tr('Reels') },
                      { key: 'experience', label: tr('Packages') },
                      { key: 'reviews', label: tr('Reviews') },
                    ] as { key: ProfileTab; label: string }[]
                  ).map((tab) => {
                    const active = activeTab === tab.key;
                    return (
                      <Pressable
                        key={tab.key}
                        onPress={() => setActiveTab(tab.key)}
                        accessibilityRole="tab"
                        accessibilityState={{ selected: active }}
                        className={`flex-1 pt-2.5 pb-3 items-center border-b-2 active:opacity-70 ${
                          active ? 'border-[#E11D48]' : 'border-transparent'
                        }`}
                      >
                        <Text
                          className={`text-xs font-bold ${
                            active ? 'text-[#E11D48] dark:text-[#FF8FA5]' : 'text-[#786C72] dark:text-[#A89BA1]'
                          }`}
                          numberOfLines={1}
                        >
                          {tr(tab.label)}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                {/* Tab Panels: each one fades up as it is chosen */}
                <Reveal key={activeTab}>
                {activeTab === 'about' && (
                  <View>
                    <Text className="text-sm text-[#594E54] dark:text-[#DACFD4] leading-6 mb-5">
                      {artist.bio}
                    </Text>

                    <Text className="text-xs font-bold text-[#1C1418] dark:text-[#F7F1F3] mb-2.5">
                      {tr('Punjab Coverage Cities')}
                    </Text>
                    <View className="flex-row flex-wrap gap-2 mb-6">
                      {(artist.cities_covered || []).map((city) => (
                        <View
                          key={city}
                          className="rounded-full bg-[#FFF0F3] dark:bg-[#E11D48]/20 border border-[#FFC9D3] dark:border-[#E11D48]/40 px-3.5 py-1.5"
                        >
                          <Text className="text-xs font-bold text-[#E11D48] dark:text-[#FF8FA5]">
                            {tr(city)}
                          </Text>
                        </View>
                      ))}
                    </View>

                    <Text className="text-xs font-bold text-[#1C1418] dark:text-[#F7F1F3] mb-2.5">
                      {tr('Reels')}
                    </Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                      <View className="flex-row gap-3 pb-2">
                        {(artist.media_urls || []).map((media, idx) => (
                          <Pressable
                            key={`${media.url}-${idx}`}
                            onPress={() => handleOpenMedia(media)}
                            accessibilityRole="button"
                            accessibilityLabel={media.type === 'image' ? tr('Open photo') : tr('Play Reel')}
                            className={`relative rounded-2xl overflow-hidden bg-[#1C1418] dark:bg-[#43393E] border border-[#ECE3E6] dark:border-white/10 ${
                              media.type === 'video' ? 'w-32 h-52' : 'w-44 h-52'
                            }`}
                            style={{
                              width: media.type === 'video' ? 128 : 176,
                              height: 208,
                              flexShrink: 0,
                            }}
                          >
                            <Image
                              source={{
                                uri:
                                  media.type === 'image'
                                    ? media.url
                                    : media.thumbnail_url || coverUri,
                              }}
                              className="w-full h-full"
                              style={{
                                width: media.type === 'video' ? 128 : 176,
                                height: 208,
                              }}
                              resizeMode="cover"
                            />
                            {media.type === 'video' && (
                              <View className="absolute inset-0 bg-black/30 items-center justify-center">
                                <View className="h-10 w-10 rounded-full bg-white/95 dark:bg-[#1D1519] items-center justify-center shadow">
                                  <Play
                                    size={16}
                                    color="#E11D48"
                                    fill="#E11D48"
                                  />
                                </View>
                                <View className="absolute bottom-2 left-2 right-2">
                                  <Text
                                    className="text-[11px] font-bold text-white"
                                    numberOfLines={1}
                                  >
                                    {tr(media.title || tr('Stage Reel'))}
                                  </Text>
                                </View>
                              </View>
                            )}
                          </Pressable>
                        ))}
                      </View>
                    </ScrollView>

                    <View className="flex-row items-center justify-between mt-6 mb-2.5">
                      <Text className="text-xs font-bold text-[#1C1418] dark:text-[#F7F1F3]">
                        {tr('Completed Events Portfolio ({0})', completedEvents.length)}
                      </Text>
                      {completedEvents.length > 0 && (
                        <Pressable onPress={() => setActiveTab('reviews')}>
                          <Text className="text-xs font-bold text-[#E11D48] dark:text-[#FF8FA5]">
                            {tr('See all & feedback →')}
                          </Text>
                        </Pressable>
                      )}
                    </View>
                    {completedEvents.length === 0 ? (
                      <View className="rounded-2xl bg-white/60 dark:bg-white/[0.07] border border-white/50 dark:border-white/10 p-4">
                        <Text className="text-xs text-[#786C72] dark:text-[#A89BA1]">
                          {tr(
                            'Completed bookings automatically appear here with organizer reviews and artist service feedback.'
                          )}
                        </Text>
                      </View>
                    ) : (
                      completedEvents.slice(0, 2).map((ev) => (
                        <CompletedEventCard key={ev.booking_id} event={ev} />
                      ))
                    )}
                  </View>
                )}

                {activeTab === 'videos' && (
                  <View>
                    {(artist.media_urls || []).map((media, idx) =>
                      media.type === 'image' ? (
                        <Pressable
                          key={`${media.url}-${idx}`}
                          onPress={() => handleOpenMedia(media)}
                          accessibilityRole="button"
                          accessibilityLabel={tr('Open photo')}
                          className="mb-3.5 rounded-2xl overflow-hidden border border-white/50 dark:border-white/10 bg-white/60 dark:bg-white/[0.07] p-2"
                        >
                          <Image
                            source={{ uri: media.url }}
                            className="w-full h-48 rounded-xl bg-[#F5EEF0] dark:bg-white/10"
                            resizeMode="cover"
                          />
                          {media.title ? (
                            <Text className="text-xs font-semibold text-[#594E54] dark:text-[#DACFD4] mt-2 px-1">
                              {tr(media.title)}
                            </Text>
                          ) : null}
                        </Pressable>
                      ) : (
                        <Pressable
                          key={`${media.url}-${idx}`}
                          onPress={() => handleOpenMedia(media)}
                          className="flex-row items-center justify-between rounded-2xl bg-white/60 dark:bg-white/[0.07] border border-white/50 dark:border-white/10 p-4 mb-2.5 active:opacity-85"
                        >
                          <View className="flex-row items-center gap-3 flex-1">
                            <View className="h-10 w-10 rounded-xl bg-[#FFF0F3] dark:bg-[#E11D48]/20 border border-[#FFC9D3] dark:border-[#E11D48]/40 items-center justify-center">
                              <Film size={18} color="#E11D48" />
                            </View>
                            <View className="flex-1">
                              <Text className="text-xs font-extrabold text-[#1C1418] dark:text-[#F7F1F3]">
                                {tr(media.title || tr('Live Stage Reel'))}
                              </Text>
                              <Text
                                className="text-[11px] text-[#786C72] dark:text-[#A89BA1] mt-0.5"
                                numberOfLines={1}
                              >
                                {isDirectVideoUrl(media.url)
                                  ? tr('Tap to play vertical stage reel')
                                  : media.url}
                              </Text>
                            </View>
                          </View>
                          {isDirectVideoUrl(media.url) ? (
                            <Play size={16} color="#E11D48" fill="#E11D48" />
                          ) : (
                            <ExternalLink size={16} color="#E11D48" />
                          )}
                        </Pressable>
                      )
                    )}
                  </View>
                )}

                {activeTab === 'experience' && (
                  <View>
                    <Text className="text-xs font-bold text-[#594E54] dark:text-[#DACFD4] mb-3">
                      {tr('Packages')}
                    </Text>
                    {(artist.pricing_tiers && artist.pricing_tiers.length > 0
                      ? artist.pricing_tiers
                      : [
                          {
                            name: tr('Standard Live Performance'),
                            price: artist.base_charge,
                            description: tr('Full live appearance within Punjab'),
                          },
                        ]
                    ).map((tier, idx) => (
                      <Pressable
                        key={`${tier.name}-${idx}`}
                        onPress={() => openBookingWithPrice(tier.price)}
                        className="flex-row items-center justify-between rounded-2xl border border-white/50 dark:border-white/10 bg-white/60 dark:bg-white/[0.07] p-4 mb-2.5 active:opacity-85"
                      >
                        <View className="flex-1 pr-3">
                          <Text className="text-sm font-extrabold text-[#1C1418] dark:text-[#F7F1F3]">
                            {tr(tier.name)}
                          </Text>
                          {tier.description ? (
                            <Text className="text-xs text-[#786C72] dark:text-[#A89BA1] mt-0.5">
                              {tr(tier.description)}
                            </Text>
                          ) : null}
                        </View>
                        <View className="items-end">
                          <Text className="text-base font-extrabold text-[#E11D48] dark:text-[#FF8FA5]">
                            {formatINR(tier.price)}
                          </Text>
                          <Text className="text-[11px] font-semibold text-[#786C72] dark:text-[#A89BA1] mt-0.5">
                            {tr('Select tier')}
                          </Text>
                        </View>
                      </Pressable>
                    ))}
                  </View>
                )}

                {activeTab === 'reviews' && (
                  <View>
                    {/* Hiring Track-Record Summary */}
                    <View className="rounded-2xl bg-white/60 dark:bg-white/[0.07] border border-white/50 dark:border-white/10 p-3.5 mb-3.5 flex-row items-center">
                      <View className="flex-1 items-center border-r border-white/60 dark:border-white/10">
                        <View className="flex-row items-center gap-1">
                          <Star size={12} color="#FCB404" fill="#FCB404" />
                          <Text className="text-sm font-extrabold text-[#1C1418] dark:text-[#F7F1F3]">
                            {ratingLabel}
                          </Text>
                        </View>
                        <Text className="text-[10px] text-[#786C72] dark:text-[#A89BA1] mt-0.5">
                          {tr('Client Rating ({0})', artist.review_count)}
                        </Text>
                      </View>
                      <View className="flex-1 items-center border-r border-white/60 dark:border-white/10">
                        <Text className="text-sm font-extrabold text-[#E11D48] dark:text-[#FF8FA5]">
                          {artistServiceAvg ? `${artistServiceAvg} ★` : '—'}
                        </Text>
                        <Text className="text-[10px] text-[#786C72] dark:text-[#A89BA1] mt-0.5">
                          {tr('Artist Service ({0})', ratedServiceEvents.length)}
                        </Text>
                      </View>
                      <View className="flex-1 items-center">
                        <Text className="text-sm font-extrabold text-[#1C1418] dark:text-[#F7F1F3]">
                          {completedEvents.length}
                        </Text>
                        <Text className="text-[10px] text-[#786C72] dark:text-[#A89BA1] mt-0.5">
                          {tr('Portfolio Events')}
                        </Text>
                      </View>
                    </View>

                    {completedEvents.map((ev) => (
                      <CompletedEventCard key={ev.booking_id} event={ev} />
                    ))}

                    {extraReviews.length > 0 && (
                      <View className="rounded-2xl bg-white/60 dark:bg-white/[0.07] border border-white/50 dark:border-white/10 p-4">
                        {extraReviews.map((rev) => (
                          <View
                            key={rev.id}
                            className="border-b border-white/60 dark:border-white/10 pb-3 mb-3 last:border-b-0 last:mb-0 last:pb-0"
                          >
                            <View className="flex-row items-center justify-between">
                              <Text className="text-xs font-extrabold text-[#1C1418] dark:text-[#F7F1F3]">
                                {rev.manager?.full_name || tr('Punjab Event Host')} ·{' '}
                                {tr(rev.manager?.city || 'Punjab')}
                              </Text>
                              <View className="flex-row items-center gap-1 rounded-full bg-[#FFF8E1] dark:bg-[#FCB404]/15 px-2 py-0.5">
                                <Star size={11} color="#FCB404" fill="#FCB404" />
                                <Text className="text-[11px] font-bold text-[#1C1418] dark:text-[#F7F1F3]">
                                  {rev.rating}.0
                                </Text>
                              </View>
                            </View>
                            <Text className="text-xs text-[#594E54] dark:text-[#DACFD4] mt-1.5 leading-5">
                              {rev.comment}
                            </Text>
                            <Text className="text-[10px] text-[#A89BA1] dark:text-[#786C72] mt-1.5">
                              {timeAgo(rev.created_at)}
                            </Text>
                          </View>
                        ))}
                      </View>
                    )}

                    {completedEvents.length === 0 && extraReviews.length === 0 && (
                      <View className="rounded-2xl bg-white/60 dark:bg-white/[0.07] border border-white/50 dark:border-white/10 p-4">
                        <Text className="text-xs text-[#786C72] dark:text-[#A89BA1]">
                          {tr(
                            'Completed events and organizer ratings will appear here after shows wrap up.'
                          )}
                        </Text>
                      </View>
                    )}
                  </View>
                )}
                </Reveal>
              </View>
            </StageReveal>
          </View>
        </View>
      </ScrollView>

      {/* Bottom Dual Pill Bar matching Template 1 (Charcoal + Royal Blue) */}
      {!isOwnPage && (
        <View
          className="border-t border-white/60 dark:border-white/10 bg-white/70 dark:bg-white/[0.08] px-4 pt-3"
          style={{ paddingBottom: Math.max(insets.bottom + 6, 12) }}
        >
          {callError && (
            <Text className="mb-2.5 text-center text-xs font-bold text-[#C2390A] dark:text-[#FFAE8C]">
              {callError}
            </Text>
          )}
          {!artist.is_available && (
            <Text className="mb-2.5 text-center text-xs font-bold text-[#594E54] dark:text-[#DACFD4]">
              {tr('{0} is not taking bookings right now.', artist.stage_name)}
            </Text>
          )}
          <View
            className="w-full self-center flex-row items-center gap-3"
            style={{ maxWidth: CONTENT_MAX_WIDTH }}
          >
            <GlassPressable
              onPress={() => handleMessageArtist()}
              className="flex-1 flex-row items-center justify-center gap-2 rounded-full bg-[#1A1417] py-3.5 active:opacity-85"
            >
              <MessageSquare size={16} color="#FFFFFF" />
              <Text className="text-xs font-bold text-white">{tr('Message')}</Text>
            </GlassPressable>

            {profile?.role === 'artist' && (
              <GlassPressable
                onPress={() => void handleCallArtist()}
                accessibilityRole="button"
                className="flex-1 flex-row items-center justify-center gap-2 rounded-full bg-[#E11D48] py-3.5 active:opacity-90"
              >
                <Phone size={15} color="#FFFFFF" />
                <Text className="text-xs font-bold text-white">{tr('Voice call')}</Text>
              </GlassPressable>
            )}
            {takesBookings && (
              <GlassPressable
                onPress={() => openBookingWithPrice(artist.base_charge)}
                className="flex-1 flex-row items-center justify-center gap-2 rounded-full bg-[#E11D48] py-3.5 active:opacity-90"
                style={shadow.brand}
              >
                <Zap size={15} color="#FFFFFF" fill="#FFFFFF" />
                <Text className="text-xs font-bold text-white">{tr('Book Artist')}</Text>
              </GlassPressable>
            )}
          </View>
        </View>
      )}

      {/* Booking Modal */}
      <Modal
        visible={bookingModalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setBookingModalOpen(false)}
      >
        <View className="flex-1 bg-stone-950/55 justify-end sm:justify-center p-4">
          <View
            className="bg-white/90 dark:bg-[#1D1519]/95 border border-white/60 dark:border-white/10 rounded-3xl p-6 max-w-lg w-full self-center max-h-[90%]"
            style={shadow.lg}
          >
            <View className="flex-row items-center justify-between mb-4">
              <View className="flex-1 pr-3">
                <Text className="font-display text-lg font-extrabold text-[#1C1418] dark:text-[#F7F1F3]">
                  {tr('Book {0}', artist.stage_name)}
                </Text>
              </View>
              <GlassPressable
                onPress={() => setBookingModalOpen(false)}
                className="h-9 w-9 rounded-full bg-white dark:bg-[#2D2428] items-center justify-center"
              >
                <InkIcon icon={X} size={16} />
              </GlassPressable>
            </View>

            <FormScrollView showsVerticalScrollIndicator={false}>
              <SelectField
                label={tr('Event city')}
                placeholder={tr('Choose a city')}
                options={PUNJAB_CITIES}
                selected={[selectedCity]}
                onChange={([next]) => setSelectedCity(next)}
              />

              <Text className="text-xs font-bold text-[#594E54] dark:text-[#DACFD4] mb-1">
                {tr('Venue / Resort Address')}
              </Text>
              <TextInput
                value={venueAddress}
                onChangeText={setVenueAddress}
                placeholder={tr('e.g., Imperial Manor Resort, Ferozepur Rd')}
                placeholderTextColor="#A89BA1"
                className="rounded-2xl border border-[#E6DADF] dark:border-white/15 bg-white dark:bg-white/[0.07] px-4 py-3 text-sm text-[#1C1418] dark:text-[#F7F1F3] mb-3"
                style={
                  Platform.OS === 'web'
                    ? ({ outlineStyle: 'none' } as object)
                    : undefined
                }
              />

              <DateField
                label={tr('Event date')}
                value={eventDay}
                onChange={setEventDay}
                marks={dayMarks}
                isBlocked={(day) => dayMarks[day] === 'busy'}
              >
                <CalendarKey
                  marks={[
                    { mark: 'busy', label: tr('Artist is busy') },
                    { mark: 'show', label: tr('Has a show, but you can still ask') },
                  ]}
                />
              </DateField>
              <SelectField
                label={tr('Start time')}
                placeholder={tr('Choose a time')}
                options={START_TIMES.map(timeLabel)}
                selected={[timeLabel(startTime)]}
                onChange={([next]) =>
                  setStartTime(START_TIMES.find((time) => timeLabel(time) === next) ?? startTime)
                }
              />

              <Text className="text-xs font-bold text-[#594E54] dark:text-[#DACFD4] mb-1.5">
                {tr('Event Format')}
              </Text>
              <View className="flex-row flex-wrap gap-1.5 mb-3">
                {EVENT_TYPES.map((ev) => (
                  <Pressable
                    key={ev}
                    onPress={() => setEventType(ev)}
                    className={`rounded-full px-3 py-1.5 border ${
                      eventType === ev
                        ? 'bg-[#E11D48] border-[#E11D48]'
                        : 'bg-white/60 dark:bg-white/[0.07] border-white/50 dark:border-white/10'
                    }`}
                  >
                    <Text
                      className={`text-xs font-bold ${
                        eventType === ev ? 'text-white' : 'text-[#594E54] dark:text-[#DACFD4]'
                      }`}
                    >
                      {tr(ev)}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <Text className="text-xs font-bold text-[#594E54] dark:text-[#DACFD4] mb-1">
                {tr('Offered Fee (INR)')}
              </Text>
              <TextInput
                value={offerPrice}
                onChangeText={setOfferPrice}
                keyboardType="numeric"
                className="rounded-2xl border border-[#E6DADF] dark:border-white/15 bg-white dark:bg-white/[0.07] px-4 py-3 text-sm font-extrabold text-[#E11D48] dark:text-[#FF8FA5] mb-3"
                style={
                  Platform.OS === 'web'
                    ? ({ outlineStyle: 'none' } as object)
                    : undefined
                }
              />

              <Text className="text-xs font-bold text-[#594E54] dark:text-[#DACFD4] mb-1">
                {tr('Stage & Soundcheck Notes')}
              </Text>
              <TextInput
                value={notes}
                onChangeText={setNotes}
                multiline
                textAlignVertical="top"
                numberOfLines={3}
                placeholder={tr('Stage soundcheck timing, bridal entry tracks...')}
                placeholderTextColor="#A89BA1"
                className="rounded-2xl border border-[#E6DADF] dark:border-white/15 bg-white dark:bg-white/[0.07] p-3.5 text-sm text-[#1C1418] dark:text-[#F7F1F3] min-h-20 mb-4"
                style={
                  Platform.OS === 'web'
                    ? ({ outlineStyle: 'none' } as object)
                    : undefined
                }
              />

              {bookingError && (
                <Text className="text-xs font-bold text-[#C2390A] dark:text-[#FFAE8C] mb-3">
                  {tr(bookingError)}
                </Text>
              )}

              {bookingSuccess && (
                <View className="flex-row items-center gap-2 rounded-2xl bg-[#ECFDF5] dark:bg-[#10B981]/15 border border-[#A7F3D0] dark:border-[#10B981]/40 p-3 mb-3">
                  <CheckCircle2 size={16} color="#047857" />
                  <Text className="text-xs font-bold text-[#047857] dark:text-[#6EE7B7]">
                    {tr('Booking request sent! Opening your bookings dashboard...')}
                  </Text>
                </View>
              )}

              <GlassPressable
                disabled={submitting}
                onPress={() => void handleSubmitBooking()}
                className="flex-row items-center justify-center gap-2 rounded-full bg-[#E11D48] py-4 active:opacity-90"
              >
                <Calendar size={16} color="#FFFFFF" />
                <Text className="text-xs font-bold text-white">
                  {submitting ? tr('Sending Request...') : tr('Send Booking Request')}
                </Text>
              </GlassPressable>
            </FormScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

export default function ArtistProfileDetailScreen() {
  const router = useRouter();
  const { id, book, date } = useLocalSearchParams<{ id: string; book?: string; date?: string }>();
  const {
    artists,
    profile,
    reviewsByArtist,
    shortlistIds,
    toggleShortlist,
    createBooking,
    loadArtistReviews,
    loading,
  } = useShowWale();

  const artist = useMemo(
    () =>
      artists.find((a) => a.artist_id === id || a.id === id) ?? null,
    [artists, id]
  );

  const artistId = artist?.artist_id;
  useEffect(() => {
    if (artistId) void loadArtistReviews(artistId);
  }, [artistId, loadArtistReviews]);

  const artistReviews = useMemo(
    () => (artist ? reviewsByArtist[artist.artist_id] ?? [] : []),
    [artist, reviewsByArtist]
  );

  if (!artist && loading) return <BrandedLoader />;
  if (!artist) {
    return (
      <SafeAreaView className="flex-1">
        <View className="flex-1 items-center justify-center p-6">
          <Text className="font-display text-lg font-extrabold text-[#1C1418] dark:text-[#F7F1F3]">
            {tr('Artist not found')}
          </Text>
          <GlassPressable
            onPress={() => router.replace('/')}
            className="mt-4 rounded-full bg-[#E11D48] px-5 py-2.5"
          >
            <Text className="text-xs font-bold text-white">{tr('Return Home')}</Text>
          </GlassPressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <ArtistDetailContent
      key={`${artist.id}-${book ?? ''}`}
      artist={artist}
      profile={profile}
      artistReviews={artistReviews}
      initialBookingOpen={book === '1'}
      initialDay={/^\d{4}-\d{2}-\d{2}$/.test(date ?? '') ? (date as string) : ''}
      isSaved={shortlistIds.includes(artist.artist_id)}
      onToggleSave={() => toggleShortlist(artist.artist_id)}
      createBooking={createBooking}
    />
  );
}
