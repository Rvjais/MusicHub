import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  ArrowLeft,
  BadgeCheck,
  Calendar,
  CheckCircle2,
  ExternalLink,
  Film,
  Heart,
  MapPin,
  MessageSquare,
  Play,
  Share2,
  Star,
  X,
  Zap,
} from 'lucide-react-native';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Image,
  Linking,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  EVENT_TYPES,
  PUNJAB_CITIES,
  formatINR,
  formatRelativeTime,
  isValidFutureEventDate,
  type ArtistListing,
  type CompletedEventItem,
  type MediaItem,
  type Profile,
  type Review,
} from '@showwale/shared';
import { getArtistCoverUri } from '@/components/ArtistCard';
import { CompletedEventCard } from '@/components/CompletedEventCard';
import { PulsingDot, StageReveal } from '@/components/MusicMotion';
import { InlineReelModal, isDirectVideoUrl } from '@/components/ReelPlayer';
import {
  useShowWale,
  type CreateBookingInput,
} from '@/context/ShowWaleContext';

type ProfileTab = 'about' | 'videos' | 'experience' | 'reviews';

function ArtistDetailContent({
  artist,
  profile,
  mode,
  artistReviews,
  initialBookingOpen,
  isSaved,
  onToggleSave,
  createBooking,
  enterDemoAs,
}: {
  artist: ArtistListing;
  profile: Profile | null;
  mode: 'supabase' | 'demo';
  artistReviews: Review[];
  initialBookingOpen: boolean;
  isSaved: boolean;
  onToggleSave: () => Promise<{ error?: string }>;
  createBooking: (
    input: CreateBookingInput
  ) => Promise<{ error?: string }>;
  enterDemoAs: (role: 'manager' | 'artist') => Promise<void>;
}) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<ProfileTab>('about');
  const [bookingModalOpen, setBookingModalOpen] = useState(initialBookingOpen);
  const [activeReelPreview, setActiveReelPreview] = useState<MediaItem | null>(
    null
  );
  const [selectedCity, setSelectedCity] = useState<string>(
    artist.profile?.city || 'Ludhiana'
  );
  const [venueAddress, setVenueAddress] = useState('');
  const [eventType, setEventType] = useState<string>(
    artist.event_types?.[0] || 'Wedding'
  );
  const [eventDateInput, setEventDateInput] = useState(() => {
    const future = new Date(Date.now() + 7 * 86400000);
    return future.toISOString().slice(0, 10);
  });
  const [eventTimeInput, setEventTimeInput] = useState('19:30');
  const [offerPrice, setOfferPrice] = useState(
    String(artist.base_charge ?? 45000)
  );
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
  const avatarUri = artist.profile?.avatar_url || coverUri;

  const ensureManagerAccess = async (): Promise<boolean> => {
    if (!profile) {
      if (mode === 'supabase') {
        router.push('/login');
        return false;
      }
      await enterDemoAs('manager');
      return true;
    }
    return true;
  };

  const openBookingWithPrice = async (price: number) => {
    const allowed = await ensureManagerAccess();
    if (!allowed) return;
    setOfferPrice(String(price));
    setBookingError(
      profile?.role === 'artist'
        ? 'Artist accounts cannot create manager bookings. Switch to an Event Manager account.'
        : null
    );
    setBookingSuccess(false);
    setBookingModalOpen(true);
  };

  const handleMessageArtist = async () => {
    const allowed = await ensureManagerAccess();
    if (!allowed) return;
    router.push(`/chat/${artist.artist_id}`);
  };

  const handleOpenMedia = (media: MediaItem) => {
    if (media.type === 'video') {
      if (isDirectVideoUrl(media.url)) {
        setActiveReelPreview(media);
      } else {
        void Linking.openURL(media.url);
      }
    }
  };

  const handleSubmitBooking = async () => {
    setBookingError(null);
    if (profile?.role === 'artist') {
      setBookingError(
        'Artist accounts cannot send booking requests. Switch to an Event Manager account.'
      );
      return;
    }
    if (!profile && mode === 'demo') {
      await enterDemoAs('manager');
    }
    if (!venueAddress.trim()) {
      setBookingError('Enter the venue / palace address in Punjab.');
      return;
    }

    const isoCandidate = new Date(
      `${eventDateInput.trim()}T${eventTimeInput.trim() || '19:30'}:00`
    );
    if (!isValidFutureEventDate(isoCandidate)) {
      setBookingError(
        'Enter an upcoming date as YYYY-MM-DD (e.g. 2026-12-20).'
      );
      return;
    }

    const priceNum = Number(offerPrice.replace(/[^0-9.]/g, ''));
    if (!Number.isFinite(priceNum) || priceNum <= 0) {
      setBookingError('Enter a valid booking fee in INR.');
      return;
    }

    setSubmitting(true);
    const res = await createBooking({
      artistId: artist.artist_id,
      eventDate: isoCandidate.toISOString(),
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
        manager_name:
          ev.manager_name ||
          rev.manager?.full_name ||
          rev.reviewer_name ||
          'Event Organizer',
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
    <SafeAreaView className="flex-1 bg-[#F5F7FA]" edges={['top']}>
      <ScrollView className="flex-1">
        <View className="max-w-4xl w-full self-center pb-28 sm:px-4 sm:pt-4">
          {/* Template 1 Inspired White Floating Showcase Card */}
          <View className="bg-white sm:rounded-3xl overflow-hidden border-b sm:border border-[#E5EAF2] shadow-sm">
            {/* Hero Visual Container */}
            <View className="relative h-72 bg-[#EEF3F8]" style={{ height: 288 }}>
              <Image
                source={{ uri: coverUri }}
                className="w-full h-full"
                style={{ width: '100%', height: 288 }}
                resizeMode="cover"
              />

              {/* Top Floating Back, Watch Reel & Message Circular Controls */}
              <View className="absolute top-4 left-4 right-4 flex-row items-center justify-between">
                <Pressable
                  onPress={() => router.back()}
                  className="h-10 w-10 rounded-full bg-white/95 border border-[#E2E8F0] items-center justify-center shadow-sm"
                >
                  <ArrowLeft size={17} color="#0F172A" />
                </Pressable>

                <View className="flex-row items-center gap-2">
                  {firstReel && (
                    <Pressable
                      onPress={() => handleOpenMedia(firstReel)}
                      className="flex-row items-center gap-1.5 rounded-full bg-white/95 border border-[#E2E8F0] px-3.5 py-2 shadow-sm"
                    >
                      <Play size={13} color="#1B5EFF" fill="#1B5EFF" />
                      <Text className="text-xs font-bold text-[#0F172A]">
                        Play Reel
                      </Text>
                    </Pressable>
                  )}
                  <Pressable
                    onPress={() => void onToggleSave()}
                    className={`h-10 w-10 rounded-full border items-center justify-center shadow-sm ${
                      isSaved
                        ? 'bg-[#EF4444] border-[#EF4444]'
                        : 'bg-white/95 border-[#E2E8F0]'
                    }`}
                  >
                    <Heart
                      size={16}
                      color={isSaved ? '#FFFFFF' : '#0F172A'}
                      fill={isSaved ? '#FFFFFF' : 'transparent'}
                    />
                  </Pressable>
                  <Pressable
                    onPress={() => void handleMessageArtist()}
                    className="h-10 w-10 rounded-full bg-white/95 border border-[#E2E8F0] items-center justify-center shadow-sm"
                  >
                    <Share2 size={15} color="#0F172A" />
                  </Pressable>
                </View>
              </View>

              {/* Bottom Left Red SOS Pill (Template 1 Style) */}
              {artist.is_sos_available && (
                <View className="absolute bottom-4 left-4 flex-row items-center gap-1.5 rounded-full bg-[#EF4444] px-3 py-1.5 shadow-sm">
                  <PulsingDot size={7} color="#FFFFFF" />
                  <Text className="text-[11px] font-bold text-white">
                    SOS Ready
                  </Text>
                </View>
              )}
            </View>

            <StageReveal delayMs={30}>
              <View className="px-5 pt-5 pb-6">
                {/* Identity Row with Verified Cobalt Badge & Amber Star Rating */}
                <View className="flex-row items-center justify-between mb-2">
                  <View className="flex-row items-center gap-2 flex-1 pr-3">
                    <Image
                      source={{ uri: avatarUri }}
                      className="h-9 w-9 rounded-full border border-[#E2E8F0] bg-[#EEF3F8]"
                      style={{ width: 36, height: 36, borderRadius: 18, flexShrink: 0 }}
                      resizeMode="cover"
                    />
                    <Text className="text-xs font-bold text-[#475569]">
                      {artist.profile?.full_name || artist.stage_name}
                    </Text>
                    {artist.is_verified && (
                      <BadgeCheck size={16} color="#1B5EFF" fill="#EEF4FF" />
                    )}
                  </View>

                  <View className="flex-row items-center gap-1 rounded-full bg-[#FFFBEB] border border-[#FDE68A] px-2.5 py-1">
                    <Star size={12} color="#F59E0B" fill="#F59E0B" />
                    <Text className="text-xs font-bold text-[#0F172A]">
                      {Number(artist.rating_avg).toFixed(2)}
                    </Text>
                  </View>
                </View>

                {/* Stage Title & Bold Price (Template 1 Split Row) */}
                <View className="flex-row items-start justify-between gap-3">
                  <View className="flex-1">
                    <Text className="font-display text-2xl font-extrabold text-[#0F172A] tracking-tight">
                      {artist.stage_name}
                    </Text>
                    <View className="flex-row items-center gap-1.5 mt-1">
                      <Text className="text-xs font-semibold text-[#1B5EFF]">
                        {artist.category}
                      </Text>
                      <Text className="text-xs text-[#94A3B8]">·</Text>
                      <MapPin size={12} color="#64748B" />
                      <Text className="text-xs text-[#64748B]">
                        {artist.profile?.city || 'Ludhiana'}, Punjab
                      </Text>
                    </View>
                  </View>

                  <View className="items-end">
                    <Text className="text-[11px] font-medium text-[#64748B]">
                      Starting fee
                    </Text>
                    <Text className="font-display text-xl font-extrabold text-[#0F172A]">
                      {formatINR(artist.base_charge)}
                    </Text>
                  </View>
                </View>

                {/* Quick Event Type Selector Pills (Template 1 Cobalt Pill Picker) */}
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  className="mt-4"
                >
                  <View className="flex-row gap-2">
                    {(artist.event_types || ['Wedding', 'Sangeet']).map(
                      (ev) => {
                        const selected = eventType === ev;
                        return (
                          <Pressable
                            key={ev}
                            onPress={() => setEventType(ev)}
                            className={`rounded-full px-4 py-2 border ${
                              selected
                                ? 'bg-[#1B5EFF] border-[#1B5EFF]'
                                : 'bg-[#F1F5F9] border-[#E2E8F0]'
                            }`}
                          >
                            <Text
                              className={`text-xs font-bold ${
                                selected ? 'text-white' : 'text-[#475569]'
                              }`}
                            >
                              {ev}
                            </Text>
                          </Pressable>
                        );
                      }
                    )}
                  </View>
                </ScrollView>

                {/* 4-Column Telemetry Strip (Clean Soft Tiles) */}
                <View className="mt-4 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] py-3 px-2 flex-row items-center">
                  <View className="flex-1 items-center border-r border-[#E2E8F0]">
                    <View className="flex-row items-center gap-1">
                      <Star size={12} color="#F59E0B" fill="#F59E0B" />
                      <Text className="text-sm font-extrabold text-[#0F172A]">
                        {Number(artist.rating_avg).toFixed(2)}
                      </Text>
                    </View>
                    <Text className="text-[11px] text-[#64748B] mt-0.5">
                      Rating
                    </Text>
                  </View>

                  <View className="flex-1 items-center border-r border-[#E2E8F0]">
                    <Text className="text-sm font-extrabold text-[#0F172A]">
                      {completedEvents.length > 0
                        ? completedEvents.length
                        : artist.review_count}
                    </Text>
                    <Text className="text-[11px] text-[#64748B] mt-0.5">
                      Events
                    </Text>
                  </View>

                  <View className="flex-1 items-center border-r border-[#E2E8F0]">
                    <Text className="text-sm font-extrabold text-[#0F172A]">
                      {artist.experience_years} Yrs
                    </Text>
                    <Text className="text-[11px] text-[#64748B] mt-0.5">
                      Exp
                    </Text>
                  </View>

                  <View className="flex-1 items-center">
                    <Text className="text-sm font-extrabold text-[#1B5EFF]">
                      {(artist.media_urls || []).filter((m) => m.type === 'video').length}
                    </Text>
                    <Text className="text-[11px] text-[#64748B] mt-0.5">
                      Reels
                    </Text>
                  </View>
                </View>

                {/* 4-Tab Section Bar */}
                <View className="flex-row border-b border-[#E5EAF2] mt-5 mb-4">
                  {(
                    [
                      { key: 'about', label: 'About' },
                      { key: 'videos', label: 'Stage Reels' },
                      { key: 'experience', label: 'Packages' },
                      { key: 'reviews', label: 'Events & Reviews' },
                    ] as { key: ProfileTab; label: string }[]
                  ).map((tab) => {
                    const active = activeTab === tab.key;
                    return (
                      <Pressable
                        key={tab.key}
                        onPress={() => setActiveTab(tab.key)}
                        className={`flex-1 pb-3 items-center border-b-2 ${
                          active ? 'border-[#1B5EFF]' : 'border-transparent'
                        }`}
                      >
                        <Text
                          className={`text-xs font-bold ${
                            active ? 'text-[#1B5EFF]' : 'text-[#64748B]'
                          }`}
                          numberOfLines={1}
                        >
                          {tab.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                {/* Tab Panels */}
                {activeTab === 'about' && (
                  <View>
                    <Text className="text-sm text-[#475569] leading-6 mb-5">
                      {artist.bio}
                    </Text>

                    <Text className="text-xs font-bold text-[#0F172A] mb-2.5">
                      Punjab Coverage Cities
                    </Text>
                    <View className="flex-row flex-wrap gap-2 mb-6">
                      {(artist.cities_covered || []).map((city) => (
                        <View
                          key={city}
                          className="rounded-full bg-[#EEF4FF] border border-[#C7D7FE] px-3.5 py-1.5"
                        >
                          <Text className="text-xs font-bold text-[#1B5EFF]">
                            {city}
                          </Text>
                        </View>
                      ))}
                    </View>

                    <Text className="text-xs font-bold text-[#0F172A] mb-2.5">
                      Stage Reels & Gallery
                    </Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                      <View className="flex-row gap-3 pb-2">
                        {(artist.media_urls || []).map((media, idx) => (
                          <Pressable
                            key={`${media.url}-${idx}`}
                            onPress={() => handleOpenMedia(media)}
                            className={`relative rounded-2xl overflow-hidden bg-[#0F172A] border border-[#E2E8F0] ${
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
                                <View className="h-10 w-10 rounded-full bg-white/95 items-center justify-center shadow">
                                  <Play
                                    size={16}
                                    color="#1B5EFF"
                                    fill="#1B5EFF"
                                  />
                                </View>
                                <View className="absolute bottom-2 left-2 right-2">
                                  <Text
                                    className="text-[11px] font-bold text-white"
                                    numberOfLines={1}
                                  >
                                    {media.title || 'Stage Reel'}
                                  </Text>
                                </View>
                              </View>
                            )}
                          </Pressable>
                        ))}
                      </View>
                    </ScrollView>

                    <View className="flex-row items-center justify-between mt-6 mb-2.5">
                      <Text className="text-xs font-bold text-[#0F172A]">
                        Completed Events Portfolio ({completedEvents.length})
                      </Text>
                      {completedEvents.length > 0 && (
                        <Pressable onPress={() => setActiveTab('reviews')}>
                          <Text className="text-xs font-bold text-[#1B5EFF]">
                            See all & feedback →
                          </Text>
                        </Pressable>
                      )}
                    </View>
                    {completedEvents.length === 0 ? (
                      <View className="rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] p-4">
                        <Text className="text-xs text-[#64748B]">
                          Completed bookings automatically appear here with organizer reviews and artist service feedback.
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
                        <View
                          key={`${media.url}-${idx}`}
                          className="mb-3.5 rounded-2xl overflow-hidden border border-[#E2E8F0] bg-[#F8FAFC] p-2"
                        >
                          <Image
                            source={{ uri: media.url }}
                            className="w-full h-48 rounded-xl bg-[#EEF3F8]"
                            resizeMode="cover"
                          />
                          {media.title ? (
                            <Text className="text-xs font-semibold text-[#475569] mt-2 px-1">
                              {media.title}
                            </Text>
                          ) : null}
                        </View>
                      ) : (
                        <Pressable
                          key={`${media.url}-${idx}`}
                          onPress={() => handleOpenMedia(media)}
                          className="flex-row items-center justify-between rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] p-4 mb-2.5 active:opacity-85"
                        >
                          <View className="flex-row items-center gap-3 flex-1">
                            <View className="h-10 w-10 rounded-xl bg-[#EEF4FF] border border-[#C7D7FE] items-center justify-center">
                              <Film size={18} color="#1B5EFF" />
                            </View>
                            <View className="flex-1">
                              <Text className="text-xs font-extrabold text-[#0F172A]">
                                {media.title || 'Live Stage Reel'}
                              </Text>
                              <Text
                                className="text-[11px] text-[#64748B] mt-0.5"
                                numberOfLines={1}
                              >
                                {isDirectVideoUrl(media.url)
                                  ? 'Tap to play vertical stage reel'
                                  : media.url}
                              </Text>
                            </View>
                          </View>
                          {isDirectVideoUrl(media.url) ? (
                            <Play size={16} color="#1B5EFF" fill="#1B5EFF" />
                          ) : (
                            <ExternalLink size={16} color="#1B5EFF" />
                          )}
                        </Pressable>
                      )
                    )}
                  </View>
                )}

                {activeTab === 'experience' && (
                  <View>
                    <Text className="text-xs font-bold text-[#475569] mb-3">
                      Packages (Tap any tier to request booking)
                    </Text>
                    {(artist.pricing_tiers && artist.pricing_tiers.length > 0
                      ? artist.pricing_tiers
                      : [
                          {
                            name: 'Standard Live Performance',
                            price: artist.base_charge,
                            description: 'Full live appearance within Punjab',
                          },
                        ]
                    ).map((tier, idx) => (
                      <Pressable
                        key={`${tier.name}-${idx}`}
                        onPress={() => void openBookingWithPrice(tier.price)}
                        className="flex-row items-center justify-between rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 mb-2.5 active:opacity-85"
                      >
                        <View className="flex-1 pr-3">
                          <Text className="text-sm font-extrabold text-[#0F172A]">
                            {tier.name}
                          </Text>
                          {tier.description ? (
                            <Text className="text-xs text-[#64748B] mt-0.5">
                              {tier.description}
                            </Text>
                          ) : null}
                        </View>
                        <View className="items-end">
                          <Text className="text-base font-extrabold text-[#1B5EFF]">
                            {formatINR(tier.price)}
                          </Text>
                          <Text className="text-[11px] font-semibold text-[#64748B] mt-0.5">
                            Select tier
                          </Text>
                        </View>
                      </Pressable>
                    ))}
                  </View>
                )}

                {activeTab === 'reviews' && (
                  <View>
                    {/* Hiring Track-Record Summary */}
                    <View className="rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] p-3.5 mb-3.5 flex-row items-center">
                      <View className="flex-1 items-center border-r border-[#E2E8F0]">
                        <View className="flex-row items-center gap-1">
                          <Star size={12} color="#F59E0B" fill="#F59E0B" />
                          <Text className="text-sm font-extrabold text-[#0F172A]">
                            {Number(artist.rating_avg).toFixed(2)}
                          </Text>
                        </View>
                        <Text className="text-[10px] text-[#64748B] mt-0.5">
                          Client Rating ({artist.review_count})
                        </Text>
                      </View>
                      <View className="flex-1 items-center border-r border-[#E2E8F0]">
                        <Text className="text-sm font-extrabold text-[#1B5EFF]">
                          {artistServiceAvg ? `${artistServiceAvg} ★` : '—'}
                        </Text>
                        <Text className="text-[10px] text-[#64748B] mt-0.5">
                          Artist Service ({ratedServiceEvents.length})
                        </Text>
                      </View>
                      <View className="flex-1 items-center">
                        <Text className="text-sm font-extrabold text-[#0F172A]">
                          {completedEvents.length}
                        </Text>
                        <Text className="text-[10px] text-[#64748B] mt-0.5">
                          Portfolio Events
                        </Text>
                      </View>
                    </View>

                    {completedEvents.map((ev) => (
                      <CompletedEventCard key={ev.booking_id} event={ev} />
                    ))}

                    {extraReviews.length > 0 && (
                      <View className="rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] p-4">
                        {extraReviews.map((rev) => (
                          <View
                            key={rev.id}
                            className="border-b border-[#E2E8F0] pb-3 mb-3 last:border-b-0 last:mb-0 last:pb-0"
                          >
                            <View className="flex-row items-center justify-between">
                              <Text className="text-xs font-extrabold text-[#0F172A]">
                                {rev.manager?.full_name || 'Punjab Event Host'} ·{' '}
                                {rev.manager?.city || 'Punjab'}
                              </Text>
                              <View className="flex-row items-center gap-1 rounded-full bg-[#FFFBEB] px-2 py-0.5">
                                <Star size={11} color="#F59E0B" fill="#F59E0B" />
                                <Text className="text-[11px] font-bold text-[#0F172A]">
                                  {rev.rating}.0
                                </Text>
                              </View>
                            </View>
                            <Text className="text-xs text-[#475569] mt-1.5 leading-5">
                              {rev.comment}
                            </Text>
                            <Text className="text-[10px] text-[#94A3B8] mt-1.5">
                              {formatRelativeTime(rev.created_at)}
                            </Text>
                          </View>
                        ))}
                      </View>
                    )}

                    {completedEvents.length === 0 && extraReviews.length === 0 && (
                      <View className="rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] p-4">
                        <Text className="text-xs text-[#64748B]">
                          Completed events and organizer ratings will appear here
                          after gigs wrap up.
                        </Text>
                      </View>
                    )}
                  </View>
                )}
              </View>
            </StageReveal>
          </View>
        </View>
      </ScrollView>

      {/* Bottom Dual Pill Bar matching Template 1 (Charcoal + Royal Blue) */}
      <View className="border-t border-[#E5EAF2] bg-white px-4 py-3">
        <View className="max-w-4xl w-full self-center flex-row items-center gap-3">
          <Pressable
            onPress={() => void handleMessageArtist()}
            className="flex-1 flex-row items-center justify-center gap-2 rounded-full bg-[#111827] py-3.5 active:opacity-85"
          >
            <MessageSquare size={16} color="#FFFFFF" />
            <Text className="text-xs font-bold text-white">Message</Text>
          </Pressable>

          <Pressable
            onPress={() => void openBookingWithPrice(artist.base_charge)}
            className="flex-1 flex-row items-center justify-center gap-2 rounded-full bg-[#1B5EFF] py-3.5 active:opacity-90"
          >
            <Zap size={15} color="#FFFFFF" fill="#FFFFFF" />
            <Text className="text-xs font-bold text-white">Instant Book</Text>
          </Pressable>
        </View>
      </View>

      {/* In-App Stage Reel Preview Modal */}
      <InlineReelModal
        visible={Boolean(activeReelPreview)}
        videoUrl={activeReelPreview?.url ?? null}
        title={
          activeReelPreview?.title || `${artist.stage_name} · Stage Reel`
        }
        onClose={() => setActiveReelPreview(null)}
      />

      {/* Booking Modal */}
      <Modal
        visible={bookingModalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setBookingModalOpen(false)}
      >
        <View className="flex-1 bg-slate-950/55 justify-end sm:justify-center p-4">
          <View className="bg-white border border-[#E5EAF2] rounded-3xl p-6 max-w-lg w-full self-center max-h-[90%] shadow-2xl">
            <View className="flex-row items-center justify-between mb-4">
              <View className="flex-1 pr-3">
                <Text className="font-display text-lg font-extrabold text-[#0F172A]">
                  Book {artist.stage_name}
                </Text>
                <Text className="text-xs text-[#64748B]">
                  Send an official offer & lock event stage logistics
                </Text>
              </View>
              <Pressable
                onPress={() => setBookingModalOpen(false)}
                className="h-9 w-9 rounded-full bg-[#F1F5F9] items-center justify-center"
              >
                <X size={16} color="#0F172A" />
              </Pressable>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <Text className="text-xs font-bold text-[#475569] mb-1.5">
                Event City (Punjab)
              </Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                className="mb-3"
              >
                <View className="flex-row gap-1.5">
                  {PUNJAB_CITIES.slice(0, 7).map((c) => (
                    <Pressable
                      key={c}
                      onPress={() => setSelectedCity(c)}
                      className={`rounded-full px-3.5 py-1.5 border ${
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
                        {c}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </ScrollView>

              <Text className="text-xs font-bold text-[#475569] mb-1">
                Venue / Resort Address
              </Text>
              <TextInput
                value={venueAddress}
                onChangeText={setVenueAddress}
                placeholder="e.g., Imperial Manor Resort, Ferozepur Rd"
                placeholderTextColor="#94A3B8"
                className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-sm text-[#0F172A] mb-3"
              />

              <View className="flex-row gap-3 mb-3">
                <View className="flex-1">
                  <Text className="text-xs font-bold text-[#475569] mb-1">
                    Date (YYYY-MM-DD)
                  </Text>
                  <TextInput
                    value={eventDateInput}
                    onChangeText={setEventDateInput}
                    placeholder="2026-12-24"
                    placeholderTextColor="#94A3B8"
                    className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-sm text-[#0F172A]"
                  />
                </View>
                <View className="w-28">
                  <Text className="text-xs font-bold text-[#475569] mb-1">
                    Call Time
                  </Text>
                  <TextInput
                    value={eventTimeInput}
                    onChangeText={setEventTimeInput}
                    placeholder="19:30"
                    placeholderTextColor="#94A3B8"
                    className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-sm text-[#0F172A]"
                  />
                </View>
              </View>

              <Text className="text-xs font-bold text-[#475569] mb-1.5">
                Event Format
              </Text>
              <View className="flex-row flex-wrap gap-1.5 mb-3">
                {EVENT_TYPES.map((ev) => (
                  <Pressable
                    key={ev}
                    onPress={() => setEventType(ev)}
                    className={`rounded-full px-3 py-1.5 border ${
                      eventType === ev
                        ? 'bg-[#1B5EFF] border-[#1B5EFF]'
                        : 'bg-[#F8FAFC] border-[#E2E8F0]'
                    }`}
                  >
                    <Text
                      className={`text-xs font-bold ${
                        eventType === ev ? 'text-white' : 'text-[#475569]'
                      }`}
                    >
                      {ev}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <Text className="text-xs font-bold text-[#475569] mb-1">
                Offered Fee (INR)
              </Text>
              <TextInput
                value={offerPrice}
                onChangeText={setOfferPrice}
                keyboardType="numeric"
                className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-sm font-extrabold text-[#1B5EFF] mb-3"
              />

              <Text className="text-xs font-bold text-[#475569] mb-1">
                Stage & Soundcheck Notes
              </Text>
              <TextInput
                value={notes}
                onChangeText={setNotes}
                multiline
                numberOfLines={3}
                placeholder="Stage soundcheck timing, bridal entry tracks..."
                placeholderTextColor="#94A3B8"
                className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-sm text-[#0F172A] min-h-20 mb-4"
              />

              {bookingError && (
                <Text className="text-xs font-bold text-[#DC2626] mb-3">
                  {bookingError}
                </Text>
              )}

              {bookingSuccess && (
                <View className="flex-row items-center gap-2 rounded-2xl bg-[#ECFDF5] border border-[#A7F3D0] p-3 mb-3">
                  <CheckCircle2 size={16} color="#047857" />
                  <Text className="text-xs font-bold text-[#047857]">
                    Booking request sent! Opening your bookings dashboard...
                  </Text>
                </View>
              )}

              <Pressable
                disabled={submitting}
                onPress={() => void handleSubmitBooking()}
                className="flex-row items-center justify-center gap-2 rounded-full bg-[#1B5EFF] py-4 active:opacity-90"
              >
                <Calendar size={16} color="#FFFFFF" />
                <Text className="text-xs font-bold text-white">
                  {submitting ? 'Sending Request...' : 'Send Booking Request'}
                </Text>
              </Pressable>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

export default function ArtistProfileDetailScreen() {
  const router = useRouter();
  const { id, book } = useLocalSearchParams<{ id: string; book?: string }>();
  const {
    artists,
    profile,
    mode,
    reviewsByArtist,
    shortlistIds,
    toggleShortlist,
    createBooking,
    enterDemoAs,
  } = useShowWale();

  const artist = useMemo(
    () =>
      artists.find((a) => a.artist_id === id || a.id === id) ?? null,
    [artists, id]
  );

  const artistReviews = useMemo(
    () => (artist ? reviewsByArtist[artist.artist_id] ?? [] : []),
    [artist, reviewsByArtist]
  );

  if (!artist) {
    return (
      <SafeAreaView className="flex-1 bg-[#F5F7FA]">
        <View className="flex-1 items-center justify-center p-6">
          <Text className="font-display text-lg font-extrabold text-[#0F172A]">
            Artist not found
          </Text>
          <Pressable
            onPress={() => router.replace('/')}
            className="mt-4 rounded-full bg-[#1B5EFF] px-5 py-2.5"
          >
            <Text className="text-xs font-bold text-white">Return Home</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <ArtistDetailContent
      key={`${artist.id}-${book ?? ''}`}
      artist={artist}
      profile={profile}
      mode={mode}
      artistReviews={artistReviews}
      initialBookingOpen={book === '1'}
      isSaved={shortlistIds.includes(artist.artist_id)}
      onToggleSave={() => toggleShortlist(artist.artist_id)}
      createBooking={createBooking}
      enterDemoAs={enterDemoAs}
    />
  );
}
