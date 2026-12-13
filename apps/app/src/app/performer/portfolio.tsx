import * as ImagePicker from 'expo-image-picker';
import {
  Camera,
  CheckCircle2,
  Clapperboard,
  Film,
  ImagePlus,
  Play,
  Plus,
  Trash2,
} from 'lucide-react-native';
import React, { useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  ARTIST_CATEGORIES,
  EVENT_TYPES,
  PUNJAB_CITIES,
  formatINR,
  getInitials,
  type ArtistListing,
  type ArtistPortfolio,
  type CompletedEventItem,
  type MediaItem,
  type PricingTier,
  type Profile,
} from '@showwale/shared';
import { AppHeader } from '@/components/AppHeader';
import { CompletedEventCard } from '@/components/CompletedEventCard';
import { StageReveal } from '@/components/MusicMotion';
import { InlineReelModal } from '@/components/ReelPlayer';
import { ServiceFeedbackModal } from '@/components/ServiceFeedbackModal';
import { useShowWale } from '@/context/ShowWaleContext';

function PortfolioEditorForm({
  profile,
  myPortfolio,
  saveMyPortfolio,
  uploadProfileAvatar,
  uploadPortfolioMedia,
  onDeleteMedia,
  onSubmitServiceFeedback,
}: {
  profile: Profile | null;
  myPortfolio: ArtistListing | null;
  saveMyPortfolio: (patch: Partial<ArtistPortfolio>) => Promise<{ error?: string }>;
  uploadProfileAvatar: (
    uri: string,
    mimeType: string
  ) => Promise<{ url?: string; error?: string }>;
  uploadPortfolioMedia: (
    uri: string,
    mimeType: string,
    title?: string,
    existingMedia?: MediaItem[],
    format?: 'reel' | 'standard'
  ) => Promise<{ url?: string; error?: string }>;
  onDeleteMedia: (
    item: MediaItem,
    currentMedia?: MediaItem[]
  ) => Promise<{ error?: string }>;
  onSubmitServiceFeedback: (input: {
    bookingId: string;
    rating: number;
    feedback: string;
  }) => Promise<{ error?: string }>;
}) {
  const [stageName, setStageName] = useState(myPortfolio?.stage_name ?? '');
  const [category, setCategory] = useState<string>(
    myPortfolio?.category ?? 'Singer'
  );
  const [bio, setBio] = useState(myPortfolio?.bio ?? '');
  const [experienceYears, setExperienceYears] = useState(
    String(myPortfolio?.experience_years ?? 5)
  );
  const [baseCharge, setBaseCharge] = useState(
    String(myPortfolio?.base_charge ?? 40000)
  );
  const [eventTypes, setEventTypes] = useState<string[]>(
    myPortfolio?.event_types ?? ['Wedding']
  );
  const [citiesCovered, setCitiesCovered] = useState<string[]>(
    myPortfolio?.cities_covered ?? ['Ludhiana', 'Chandigarh']
  );
  const [pricingTiers, setPricingTiers] = useState<PricingTier[]>(
    myPortfolio?.pricing_tiers ?? []
  );
  const [tierName, setTierName] = useState('');
  const [tierPrice, setTierPrice] = useState('');
  const [mediaUrls, setMediaUrls] = useState<MediaItem[]>(
    myPortfolio?.media_urls ?? []
  );
  const [videoUrl, setVideoUrl] = useState('');
  const [videoTitle, setVideoTitle] = useState('');
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [deletingMediaUrl, setDeletingMediaUrl] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [previewReel, setPreviewReel] = useState<MediaItem | null>(null);
  const [feedbackEvent, setFeedbackEvent] = useState<CompletedEventItem | null>(
    null
  );
  const [savingServiceFeedback, setSavingServiceFeedback] = useState(false);
  const [serviceFeedbackErr, setServiceFeedbackErr] = useState<string | null>(
    null
  );
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(
    null
  );

  const completedEvents = myPortfolio?.completed_events ?? [];

  const handleSaveServiceFeedback = async (rating: number, comment: string) => {
    if (!feedbackEvent) return;
    setSavingServiceFeedback(true);
    setServiceFeedbackErr(null);
    const res = await onSubmitServiceFeedback({
      bookingId: feedbackEvent.booking_id,
      rating,
      feedback:
        comment.trim() ||
        'Delivered live performance smoothly with verified stage logistics.',
    });
    setSavingServiceFeedback(false);
    if (res.error) {
      setServiceFeedbackErr(res.error);
      return;
    }
    setFeedbackEvent(null);
    setFeedback({
      ok: true,
      msg: 'Service rating and performance feedback saved to your portfolio!',
    });
  };

  const handleDeleteMedia = async (item: MediaItem) => {
    setDeletingMediaUrl(item.url);
    const res = await onDeleteMedia(item, mediaUrls);
    setDeletingMediaUrl(null);
    if (res.error) {
      setFeedback({ ok: false, msg: res.error });
    } else {
      setMediaUrls((prev) =>
        prev.filter((m) => !(m.url === item.url && m.title === item.title))
      );
      setFeedback({ ok: true, msg: 'Media removed from portfolio & storage.' });
    }
  };

  const toggleInList = (
    list: string[],
    setter: (next: string[]) => void,
    item: string
  ) => {
    setter(
      list.includes(item) ? list.filter((x) => x !== item) : [...list, item]
    );
  };

  const handlePickAvatar = async () => {
    setFeedback(null);
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      setFeedback({
        ok: false,
        msg: 'Photo permission is required to set your artist profile photo.',
      });
      return;
    }

    const picked = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.85,
    });

    if (picked.canceled || !picked.assets?.[0]) return;
    const asset = picked.assets[0];
    setUploadingAvatar(true);
    const res = await uploadProfileAvatar(
      asset.uri,
      asset.mimeType || 'image/jpeg'
    );
    setUploadingAvatar(false);

    setFeedback(
      res.error
        ? { ok: false, msg: res.error }
        : {
            ok: true,
            msg: 'Artist profile picture updated across discovery and Reels!',
          }
    );
  };

  const handlePickReelOrPhoto = async (kind: 'reel' | 'image') => {
    setFeedback(null);
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      setFeedback({
        ok: false,
        msg: 'Media library permission is required to upload stage Reels or photos.',
      });
      return;
    }

    const picked = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: kind === 'reel' ? ['videos'] : ['images'],
      allowsEditing: true,
      aspect: kind === 'reel' ? [9, 16] : [16, 9],
      quality: 0.85,
    });

    if (picked.canceled || !picked.assets?.[0]) return;
    const asset = picked.assets[0];
    const mime =
      asset.mimeType || (kind === 'reel' ? 'video/mp4' : 'image/jpeg');
    const title =
      asset.fileName ||
      (kind === 'reel' ? 'Stage Vertical Reel (9:16)' : 'Stage Highlight Photo');

    setUploadingMedia(true);
    const res = await uploadPortfolioMedia(
      asset.uri,
      mime,
      title,
      mediaUrls,
      kind === 'reel' ? 'reel' : 'standard'
    );
    setUploadingMedia(false);

    if (res.error) {
      setFeedback({ ok: false, msg: res.error });
    } else if (res.url) {
      const nextItem: MediaItem = {
        type: kind === 'reel' ? 'video' : 'image',
        url: res.url,
        title,
        format: kind === 'reel' ? 'reel' : 'standard',
      };
      setMediaUrls((prev) => [nextItem, ...prev]);
      setFeedback({
        ok: true,
        msg:
          kind === 'reel'
            ? '9:16 Stage Reel uploaded! Event Managers can now watch it in Reels.'
            : 'Stage photo uploaded to your gallery!',
      });
    }
  };

  const handleAddReelUrl = () => {
    if (!videoUrl.trim()) return;
    const nextItem: MediaItem = {
      type: 'video',
      url: videoUrl.trim(),
      title: videoTitle.trim() || 'Stage Performance Reel (9:16)',
      format: 'reel',
    };
    setMediaUrls((prev) => [nextItem, ...prev]);
    setVideoUrl('');
    setVideoTitle('');
  };

  const handleAddTier = () => {
    const priceNum = Number(tierPrice.replace(/[^0-9.]/g, ''));
    if (!tierName.trim() || !Number.isFinite(priceNum) || priceNum <= 0) return;
    setPricingTiers((prev) => [
      ...prev,
      { name: tierName.trim(), price: priceNum },
    ]);
    setTierName('');
    setTierPrice('');
  };

  const handleSave = async () => {
    setFeedback(null);
    setSaving(true);
    const res = await saveMyPortfolio({
      stage_name: stageName.trim() || 'ShowWale Artist',
      category,
      bio: bio.trim(),
      experience_years: Math.max(0, Number(experienceYears) || 1),
      base_charge: Math.max(0, Number(baseCharge) || 15000),
      event_types: eventTypes.length > 0 ? eventTypes : ['Wedding'],
      cities_covered:
        citiesCovered.length > 0 ? citiesCovered : ['Ludhiana'],
      pricing_tiers: pricingTiers,
      media_urls: mediaUrls,
    });
    setSaving(false);
    setFeedback(
      res.error
        ? { ok: false, msg: res.error }
        : {
            ok: true,
            msg: 'Portfolio saved! Event Managers can view your updated Reels and profile.',
          }
    );
  };

  const uploadedReels = mediaUrls.filter((m) => m.type === 'video');
  const uploadedPhotos = mediaUrls.filter((m) => m.type === 'image');

  return (
    <ScrollView className="flex-1 px-4 pt-4">
      <View className="max-w-4xl w-full self-center pb-14">
        {/* Card 1: Profile Picture + Identity */}
        <StageReveal delayMs={30}>
          <View className="rounded-3xl bg-white border border-[#E5EAF2] p-5 mb-4 shadow-sm">
            <Text className="font-display text-base font-extrabold text-[#0F172A] mb-3.5">
              Artist Profile Picture & Stage Identity
            </Text>

            <View className="flex-row items-center gap-4 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] p-3.5 mb-4">
              {profile?.avatar_url ? (
                <Image
                  source={{ uri: profile.avatar_url }}
                  className="h-16 w-16 rounded-full border-2 border-[#1B5EFF] bg-[#EEF3F8]"
                  style={{ width: 64, height: 64, borderRadius: 32, flexShrink: 0 }}
                  resizeMode="cover"
                />
              ) : (
                <View className="h-16 w-16 rounded-full bg-[#EEF4FF] border-2 border-[#1B5EFF] items-center justify-center">
                  <Text className="font-display text-base font-extrabold text-[#1B5EFF]">
                    {getInitials(stageName || profile?.full_name || 'AR')}
                  </Text>
                </View>
              )}

              <View className="flex-1">
                <Text className="text-xs font-extrabold text-[#0F172A]">
                  Public Headshot (1:1)
                </Text>
                <Text className="text-[11px] text-[#64748B] mt-0.5">
                  Displayed on your artist card, Reels overlay & chats
                </Text>
                <Pressable
                  disabled={uploadingAvatar}
                  onPress={() => void handlePickAvatar()}
                  className="self-start mt-2 flex-row items-center gap-1.5 rounded-full bg-[#1B5EFF] px-3.5 py-1.5 active:opacity-85"
                >
                  <Camera size={12} color="#FFFFFF" />
                  <Text className="text-[11px] font-bold text-white">
                    {uploadingAvatar ? 'Uploading...' : 'Set Profile Photo'}
                  </Text>
                </Pressable>
              </View>
            </View>

            <Text className="text-xs font-bold text-[#475569] mb-1">
              Stage / Act Name
            </Text>
            <TextInput
              value={stageName}
              onChangeText={setStageName}
              placeholder="e.g., Sandhu Live"
              placeholderTextColor="#94A3B8"
              className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-sm text-[#0F172A] mb-3"
            />

            <Text className="text-xs font-bold text-[#475569] mb-1.5">
              Category
            </Text>
            <View className="flex-row flex-wrap gap-1.5 mb-3">
              {ARTIST_CATEGORIES.map((cat) => (
                <Pressable
                  key={cat}
                  onPress={() => setCategory(cat)}
                  className={`rounded-full px-3 py-1.5 border ${
                    category === cat
                      ? 'bg-[#1B5EFF] border-[#1B5EFF]'
                      : 'bg-[#F8FAFC] border-[#E2E8F0]'
                  }`}
                >
                  <Text
                    className={`text-xs font-bold ${
                      category === cat ? 'text-white' : 'text-[#475569]'
                    }`}
                  >
                    {cat}
                  </Text>
                </Pressable>
              ))}
            </View>

            <View className="flex-row gap-3 mb-3">
              <View className="flex-1">
                <Text className="text-xs font-bold text-[#475569] mb-1">
                  Experience (Years)
                </Text>
                <TextInput
                  value={experienceYears}
                  onChangeText={setExperienceYears}
                  keyboardType="numeric"
                  className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-sm text-[#0F172A]"
                />
              </View>
              <View className="flex-1">
                <Text className="text-xs font-bold text-[#475569] mb-1">
                  Base Charge (INR)
                </Text>
                <TextInput
                  value={baseCharge}
                  onChangeText={setBaseCharge}
                  keyboardType="numeric"
                  className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-sm font-extrabold text-[#1B5EFF]"
                />
              </View>
            </View>

            <Text className="text-xs font-bold text-[#475569] mb-1">
              Artist Bio & Technical Rider Summary
            </Text>
            <TextInput
              value={bio}
              onChangeText={setBio}
              multiline
              numberOfLines={4}
              placeholder="Describe your ensemble, setlist style, and live experience..."
              placeholderTextColor="#94A3B8"
              className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-sm text-[#0F172A] min-h-24"
            />
          </View>
        </StageReveal>

        {/* Card 2: Vertical Reels (9:16) & Stage Media */}
        <StageReveal delayMs={70}>
          <View className="rounded-3xl bg-white border border-[#E5EAF2] p-5 mb-4 shadow-sm">
            <View className="mb-3">
              <Text className="font-display text-base font-extrabold text-[#0F172A]">
                Vertical Stage Reels (9:16) & Photos
              </Text>
              <Text className="text-xs text-[#64748B] mt-0.5">
                Reels uploaded here autoplay in Event Manager Reels (max 50 MB
                video / 10 MB photo).
              </Text>
            </View>

            <View className="flex-row gap-2.5 mb-4">
              <Pressable
                disabled={uploadingMedia}
                onPress={() => void handlePickReelOrPhoto('reel')}
                className="flex-1 flex-row items-center justify-center gap-1.5 rounded-full bg-[#1B5EFF] py-3 active:opacity-85"
              >
                <Clapperboard size={15} color="#FFFFFF" />
                <Text className="text-xs font-bold text-white">
                  {uploadingMedia ? 'Uploading...' : 'Upload Reel (9:16)'}
                </Text>
              </Pressable>

              <Pressable
                disabled={uploadingMedia}
                onPress={() => void handlePickReelOrPhoto('image')}
                className="flex-1 flex-row items-center justify-center gap-1.5 rounded-full bg-[#0F172A] py-3 active:opacity-85"
              >
                <ImagePlus size={15} color="#FFFFFF" />
                <Text className="text-xs font-bold text-white">
                  Upload Photo
                </Text>
              </Pressable>
            </View>

            <View className="flex-row gap-2 mb-4">
              <TextInput
                value={videoTitle}
                onChangeText={setVideoTitle}
                placeholder="Reel title"
                placeholderTextColor="#94A3B8"
                className="w-28 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2.5 text-xs text-[#0F172A]"
              />
              <TextInput
                value={videoUrl}
                onChangeText={setVideoUrl}
                autoCapitalize="none"
                placeholder="Or paste direct .mp4 reel URL"
                placeholderTextColor="#94A3B8"
                className="flex-1 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2.5 text-xs text-[#0F172A]"
              />
              <Pressable
                onPress={handleAddReelUrl}
                className="rounded-2xl bg-[#1B5EFF] px-3.5 justify-center active:opacity-85"
              >
                <Plus size={16} color="#FFFFFF" />
              </Pressable>
            </View>

            {/* 9:16 Portrait Reel Strip Preview */}
            {uploadedReels.length > 0 && (
              <View className="mb-4">
                <Text className="text-xs font-bold text-[#475569] mb-2">
                  Uploaded Reels ({uploadedReels.length})
                </Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  <View className="flex-row gap-2.5">
                    {uploadedReels.map((item, idx) => (
                      <Pressable
                        key={`reel-${item.url}-${idx}`}
                        onPress={() => setPreviewReel(item)}
                        className="w-28 aspect-[9/16] rounded-2xl overflow-hidden bg-[#0F172A] border border-[#E2E8F0] relative"
                        style={{ width: 112, height: 199, flexShrink: 0 }}
                      >
                        {item.thumbnail_url ? (
                          <Image
                            source={{ uri: item.thumbnail_url }}
                            className="w-full h-full"
                            style={{ width: 112, height: 199 }}
                            resizeMode="cover"
                          />
                        ) : (
                          <View className="flex-1 bg-[#1E293B] items-center justify-center">
                            <Film size={24} color="#94A3B8" />
                          </View>
                        )}
                        <View className="absolute inset-0 bg-black/25 items-center justify-center">
                          <View className="h-9 w-9 rounded-full bg-white/95 items-center justify-center">
                            <Play size={14} color="#1B5EFF" fill="#1B5EFF" />
                          </View>
                        </View>
                        <Pressable
                          disabled={deletingMediaUrl === item.url}
                          onPress={(e) => {
                            e.stopPropagation();
                            void handleDeleteMedia(item);
                          }}
                          className="absolute top-1.5 right-1.5 h-6 w-6 rounded-full bg-black/65 items-center justify-center"
                        >
                          <Trash2 size={12} color="#FFFFFF" />
                        </Pressable>
                      </Pressable>
                    ))}
                  </View>
                </ScrollView>
              </View>
            )}

            {/* Photo Gallery List */}
            {uploadedPhotos.map((item, idx) => (
              <View
                key={`${item.url}-${idx}`}
                className="flex-row items-center gap-3 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-2.5 mb-2"
              >
                <Image
                  source={{ uri: item.url }}
                  className="h-12 w-16 rounded-xl bg-[#EEF3F8]"
                />
                <View className="flex-1">
                  <Text
                    className="text-xs font-bold text-[#0F172A]"
                    numberOfLines={1}
                  >
                    {item.title || 'Stage Photo'}
                  </Text>
                  <Text
                    className="text-[11px] text-[#64748B]"
                    numberOfLines={1}
                  >
                    {item.url}
                  </Text>
                </View>
                <Pressable
                  disabled={deletingMediaUrl === item.url}
                  onPress={() => void handleDeleteMedia(item)}
                  className="p-2"
                >
                  <Trash2 size={15} color="#EF4444" />
                </Pressable>
              </View>
            ))}
          </View>
        </StageReveal>

        {/* Card 3: Event Formats & Punjab Cities */}
        <StageReveal delayMs={110}>
          <View className="rounded-3xl bg-white border border-[#E5EAF2] p-5 mb-4 shadow-sm">
            <Text className="font-display text-base font-extrabold text-[#0F172A] mb-3">
              Event Types & Punjab Coverage
            </Text>

            <Text className="text-xs font-bold text-[#475569] mb-2">
              Supported Events
            </Text>
            <View className="flex-row flex-wrap gap-2 mb-4">
              {EVENT_TYPES.map((ev) => {
                const active = eventTypes.includes(ev);
                return (
                  <Pressable
                    key={ev}
                    onPress={() => toggleInList(eventTypes, setEventTypes, ev)}
                    className={`rounded-full px-3.5 py-1.5 border ${
                      active
                        ? 'bg-[#1B5EFF] border-[#1B5EFF]'
                        : 'bg-[#F8FAFC] border-[#E2E8F0]'
                    }`}
                  >
                    <Text
                      className={`text-xs font-bold ${
                        active ? 'text-white' : 'text-[#475569]'
                      }`}
                    >
                      {ev}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text className="text-xs font-bold text-[#475569] mb-2">
              Punjab Cities Covered
            </Text>
            <View className="flex-row flex-wrap gap-2">
              {PUNJAB_CITIES.map((city) => {
                const active = citiesCovered.includes(city);
                return (
                  <Pressable
                    key={city}
                    onPress={() =>
                      toggleInList(citiesCovered, setCitiesCovered, city)
                    }
                    className={`rounded-full px-3.5 py-1.5 border ${
                      active
                        ? 'bg-[#1B5EFF] border-[#1B5EFF]'
                        : 'bg-[#F8FAFC] border-[#E2E8F0]'
                    }`}
                  >
                    <Text
                      className={`text-xs font-bold ${
                        active ? 'text-white' : 'text-[#475569]'
                      }`}
                    >
                      {city}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </StageReveal>

        {/* Card 4: Pricing Packages */}
        <StageReveal delayMs={140}>
          <View className="rounded-3xl bg-white border border-[#E5EAF2] p-5 mb-4 shadow-sm">
            <Text className="font-display text-base font-extrabold text-[#0F172A] mb-3">
              Pricing Packages
            </Text>

            {pricingTiers.map((tier, idx) => (
              <View
                key={`${tier.name}-${idx}`}
                className="flex-row items-center justify-between bg-[#F8FAFC] border border-[#E2E8F0] rounded-2xl px-3.5 py-2.5 mb-2"
              >
                <View className="flex-1">
                  <Text className="text-xs font-bold text-[#0F172A]">
                    {tier.name}
                  </Text>
                  <Text className="text-xs font-extrabold text-[#1B5EFF]">
                    {formatINR(tier.price)}
                  </Text>
                </View>
                <Pressable
                  onPress={() =>
                    setPricingTiers((prev) => prev.filter((_, i) => i !== idx))
                  }
                  className="p-1.5"
                >
                  <Trash2 size={15} color="#EF4444" />
                </Pressable>
              </View>
            ))}

            <View className="flex-row gap-2 mt-2">
              <TextInput
                value={tierName}
                onChangeText={setTierName}
                placeholder="Package name"
                placeholderTextColor="#94A3B8"
                className="flex-1 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2.5 text-xs text-[#0F172A]"
              />
              <TextInput
                value={tierPrice}
                onChangeText={setTierPrice}
                keyboardType="numeric"
                placeholder="₹ Price"
                placeholderTextColor="#94A3B8"
                className="w-24 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2.5 text-xs text-[#0F172A]"
              />
              <Pressable
                onPress={handleAddTier}
                className="rounded-2xl bg-[#1B5EFF] px-3.5 justify-center active:opacity-85"
              >
                <Plus size={16} color="#FFFFFF" />
              </Pressable>
            </View>
          </View>
        </StageReveal>

        {/* Card 5: Completed Events Automatically Added to Portfolio */}
        <StageReveal delayMs={165}>
          <View className="rounded-3xl bg-white border border-[#E5EAF2] p-5 mb-4 shadow-sm">
            <Text className="font-display text-base font-extrabold text-[#0F172A]">
              Completed Events Portfolio ({completedEvents.length})
            </Text>
            <Text className="text-xs text-[#64748B] mt-0.5 mb-3.5">
              Every completed gig is added here automatically. Rate your service
              and share feedback so Event Managers can evaluate your work.
            </Text>

            {completedEvents.length === 0 ? (
              <View className="rounded-2xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-5 items-center">
                <Text className="text-xs font-bold text-[#475569]">
                  No completed events in portfolio yet
                </Text>
                <Text className="text-[11px] text-[#64748B] text-center mt-1">
                  Once you or an Event Manager mark a gig Completed, it appears
                  here automatically for rating & showcase.
                </Text>
              </View>
            ) : (
              completedEvents.map((ev) => (
                <CompletedEventCard
                  key={ev.booking_id}
                  event={ev}
                  onRateService={() => {
                    setServiceFeedbackErr(null);
                    setFeedbackEvent(ev);
                  }}
                />
              ))
            )}
          </View>
        </StageReveal>

        {feedback && (
          <View
            className={`flex-row items-center gap-2 rounded-2xl border p-3.5 mb-4 ${
              feedback.ok
                ? 'bg-[#ECFDF5] border-[#A7F3D0]'
                : 'bg-[#FEF2F2] border-[#FECACA]'
            }`}
          >
            <CheckCircle2
              size={16}
              color={feedback.ok ? '#047857' : '#DC2626'}
            />
            <Text
              className={`text-xs font-bold flex-1 ${
                feedback.ok ? 'text-[#047857]' : 'text-[#DC2626]'
              }`}
            >
              {feedback.msg}
            </Text>
          </View>
        )}

        <Pressable
          disabled={saving}
          onPress={() => void handleSave()}
          className="rounded-full bg-[#1B5EFF] py-4 items-center active:opacity-90"
        >
          <Text className="text-xs font-bold text-white">
            {saving ? 'Saving Portfolio...' : 'Save & Publish Portfolio'}
          </Text>
        </Pressable>
      </View>

      <InlineReelModal
        visible={Boolean(previewReel)}
        videoUrl={previewReel?.url ?? null}
        title={previewReel?.title || 'Stage Reel Preview'}
        onClose={() => setPreviewReel(null)}
      />

      <ServiceFeedbackModal
        visible={Boolean(feedbackEvent)}
        title="Rate Service & Event Feedback"
        subtitle={
          feedbackEvent
            ? `${feedbackEvent.event_type} · ${feedbackEvent.venue_address}, ${feedbackEvent.city}`
            : ''
        }
        helperNote="Visible to Event Managers inspecting your track record."
        initialRating={feedbackEvent?.artist_rating ?? 5}
        initialComment={feedbackEvent?.artist_feedback ?? ''}
        placeholder="Summarize sound coordination, crowd energy, set duration, and service delivery..."
        submitLabel="Save to Portfolio"
        saving={savingServiceFeedback}
        errorMessage={serviceFeedbackErr}
        onClose={() => {
          setFeedbackEvent(null);
          setServiceFeedbackErr(null);
        }}
        onSubmit={handleSaveServiceFeedback}
      />
    </ScrollView>
  );
}

export default function ArtistPortfolioEditorScreen() {
  const {
    profile,
    myPortfolio,
    saveMyPortfolio,
    uploadProfileAvatar,
    uploadPortfolioMedia,
    deletePortfolioMedia,
    submitArtistServiceFeedback,
  } = useShowWale();

  return (
    <View className="flex-1 bg-[#F5F7FA]">
      <AppHeader
        title="Portfolio & Reels"
        subtitle="Set your profile picture, upload 9:16 stage reels & pricing"
      />
      <PortfolioEditorForm
        key={`${myPortfolio?.id ?? 'default-portfolio'}-${profile?.avatar_url ?? ''}`}
        profile={profile}
        myPortfolio={myPortfolio}
        saveMyPortfolio={saveMyPortfolio}
        uploadProfileAvatar={uploadProfileAvatar}
        uploadPortfolioMedia={uploadPortfolioMedia}
        onDeleteMedia={deletePortfolioMedia}
        onSubmitServiceFeedback={submitArtistServiceFeedback}
      />
    </View>
  );
}
