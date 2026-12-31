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
  Platform,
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
  subcategoriesOf,
  type ArtistListing,
  type ArtistPortfolio,
  type CompletedEventItem,
  type MediaItem,
  type PricingTier,
  type Profile,
} from '@showwale/shared';
import { GlassPressable } from '@/components/glass';
import { AppHeader } from '@/components/AppHeader';
import { CompletedEventCard } from '@/components/CompletedEventCard';
import { StageReveal } from '@/components/MusicMotion';
import { VerificationCard } from '@/components/VerificationCard';
import { SelectField } from '@/components/SelectField';
import { InlineReelModal } from '@/components/ReelPlayer';
import { ReelEditor } from '@/components/ReelEditor';
import { ServiceFeedbackModal } from '@/components/ServiceFeedbackModal';
import { useShowWale } from '@/context/ShowWaleContext';
import { CONTENT_MAX_WIDTH, shadow, useTabBarSpace } from '@/theme/glass';
import { FormScrollView } from '@/components/keyboard';
import { tr } from '@/lib/i18n';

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
  ) => Promise<{ item?: MediaItem; error?: string }>;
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
  const tabBarSpace = useTabBarSpace();
  const [stageName, setStageName] = useState(myPortfolio?.stage_name ?? '');
  const [category, setCategory] = useState<string>(
    myPortfolio?.category ?? 'Singer'
  );
  const [subcategories, setSubcategories] = useState<string[]>(
    myPortfolio?.subcategories ?? []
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
  /** The video being given a title and trimmed. */
  const [newReel, setNewReel] = useState<{ uri: string; seconds: number } | null>(null);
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
      feedback: comment.trim(),
    });
    setSavingServiceFeedback(false);
    if (res.error) {
      setServiceFeedbackErr(res.error);
      return;
    }
    setFeedbackEvent(null);
    setFeedback({
      ok: true,
      msg: tr('Service rating and performance feedback saved to your portfolio!'),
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
      setFeedback({ ok: true, msg: tr('Media removed from portfolio & storage.') });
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
        msg: tr('Photo permission is required to set your artist profile photo.'),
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
            msg: tr('Artist profile picture updated across discovery and Reels!'),
          }
    );
  };

  const handlePickReelOrPhoto = async (kind: 'reel' | 'image') => {
    setFeedback(null);
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      setFeedback({
        ok: false,
        msg: tr('Media library permission is required to upload stage Reels or photos.'),
      });
      return;
    }

    const picked = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: kind === 'reel' ? ['videos'] : ['images'],
      // Reels get their own screen for this.
      allowsEditing: kind === 'image',
      aspect: [16, 9],
      quality: kind === 'reel' ? 1 : 0.85,
    });

    if (picked.canceled || !picked.assets?.[0]) return;
    const asset = picked.assets[0];
    if (kind === 'reel') {
      // Browsers count in seconds, phones in milliseconds.
      const seconds = (asset.duration ?? 0) / (Platform.OS === 'web' ? 1 : 1000);
      setNewReel({ uri: asset.uri, seconds: Number.isFinite(seconds) ? seconds : 0 });
      return;
    }

    setUploadingMedia(true);
    const res = await uploadPortfolioMedia(
      asset.uri,
      asset.mimeType || 'image/jpeg',
      'Stage Highlight Photo',
      mediaUrls,
      'standard'
    );
    setUploadingMedia(false);
    const { item } = res;
    if (item) setMediaUrls((prev) => [item, ...prev]);
    setFeedback(
      item
        ? { ok: true, msg: tr('Stage photo uploaded to your gallery!') }
        : { ok: false, msg: tr(res.error ?? "That didn't work. Please try again.") }
    );
  };

  const handleUploadReel = async (file: string, title: string) => {
    const { item, error } = await uploadPortfolioMedia(file, 'video/mp4', title, mediaUrls, 'reel');
    if (!item) return { error: error ?? "That didn't work. Please try again." };
    setMediaUrls((prev) => [item, ...prev]);
    setNewReel(null);
    setFeedback({ ok: true, msg: tr('Your reel is uploaded. Everyone can watch it in Reels now.') });
    return {};
  };

  const handleAddReelUrl = () => {
    if (!videoUrl.trim()) return;
    if (!videoTitle.trim()) {
      setFeedback({ ok: false, msg: tr('Write a title for your reel first.') });
      return;
    }
    const nextItem: MediaItem = {
      type: 'video',
      url: videoUrl.trim(),
      title: videoTitle.trim(),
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
      stage_name: stageName.trim() || 'MehfilAdda Artist',
      category,
      subcategories,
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
            msg: tr('Portfolio saved! Event Managers can view your updated Reels and profile.'),
          }
    );
  };

  const uploadedReels = mediaUrls.filter((m) => m.type === 'video');
  const uploadedPhotos = mediaUrls.filter((m) => m.type === 'image');

  return (
    <FormScrollView className="flex-1 px-4 pt-4">
      <View
        className="w-full self-center"
        style={{ paddingBottom: tabBarSpace + 24, maxWidth: CONTENT_MAX_WIDTH }}
      >
        <VerificationCard verified={myPortfolio?.is_verified ?? false} />

        {/* Card 1: Profile Picture + Identity */}
        <StageReveal delayMs={30}>
          <View
            className="rounded-3xl bg-white/80 dark:bg-[#241B1F]/80 border border-white/60 dark:border-white/10 p-5 mb-4"
            style={shadow.md}
          >
            <Text className="font-display text-base font-extrabold text-[#1C1418] dark:text-[#F7F1F3] mb-3.5">
              {tr('Artist Profile Picture & Stage Identity')}
            </Text>

            <View className="flex-row items-center gap-4 rounded-2xl bg-white/60 dark:bg-white/[0.07] border border-white/50 dark:border-white/10 p-3.5 mb-4">
              {profile?.avatar_url ? (
                <Image
                  source={{ uri: profile.avatar_url }}
                  className="h-16 w-16 rounded-full border-2 border-[#E11D48] bg-[#F5EEF0] dark:bg-white/10"
                  style={{ width: 64, height: 64, borderRadius: 32, flexShrink: 0 }}
                  resizeMode="cover"
                />
              ) : (
                <View className="h-16 w-16 rounded-full bg-[#FFF0F3] dark:bg-[#E11D48]/20 border-2 border-[#E11D48] items-center justify-center">
                  <Text className="font-display text-base font-extrabold text-[#E11D48] dark:text-[#FF8FA5]">
                    {getInitials(stageName || profile?.full_name || 'AR')}
                  </Text>
                </View>
              )}

              <View className="flex-1">
                <Text className="text-xs font-extrabold text-[#1C1418] dark:text-[#F7F1F3]">
                  {tr('Public Headshot (1:1)')}
                </Text>
                <Text className="text-[11px] text-[#786C72] dark:text-[#A89BA1] mt-0.5">
                  {tr('Displayed on your artist card, Reels overlay & chats')}
                </Text>
                <GlassPressable
                  disabled={uploadingAvatar}
                  onPress={() => void handlePickAvatar()}
                  className="self-start mt-2 flex-row items-center gap-1.5 rounded-full bg-[#E11D48] px-3.5 py-1.5 active:opacity-85"
                >
                  <Camera size={12} color="#FFFFFF" />
                  <Text className="text-[11px] font-bold text-white">
                    {uploadingAvatar ? tr('Uploading...') : tr('Set Profile Photo')}
                  </Text>
                </GlassPressable>
              </View>
            </View>

            <Text className="text-xs font-bold text-[#594E54] dark:text-[#DACFD4] mb-1">
              {tr('Stage / Act Name')}
            </Text>
            <TextInput
              value={stageName}
              onChangeText={setStageName}
              placeholder={tr('e.g., Sandhu Live')}
              placeholderTextColor="#A89BA1"
              className="rounded-2xl border border-white/50 dark:border-white/10 bg-white/60 dark:bg-white/[0.07] px-4 py-3 text-sm text-[#1C1418] dark:text-[#F7F1F3] mb-3"
            />

            <SelectField
              label={tr('Category')}
              placeholder={tr('Choose a category')}
              options={ARTIST_CATEGORIES}
              selected={[category]}
              onChange={([next]) => {
                if (next !== category) setSubcategories([]);
                setCategory(next);
              }}
            />
            <SelectField
              key={category}
              label={tr('{0} type', tr(category))}
              placeholder={tr('Choose one or more')}
              options={subcategoriesOf(category)}
              selected={subcategories}
              onChange={setSubcategories}
              multiple
              hint={tr('Event Managers can search and filter by these.')}
            />

            <View className="flex-row gap-3 mb-3">
              <View className="flex-1">
                <Text className="text-xs font-bold text-[#594E54] dark:text-[#DACFD4] mb-1">
                  {tr('Experience (Years)')}
                </Text>
                <TextInput
                  value={experienceYears}
                  onChangeText={setExperienceYears}
                  keyboardType="numeric"
                  className="rounded-2xl border border-white/50 dark:border-white/10 bg-white/60 dark:bg-white/[0.07] px-4 py-3 text-sm text-[#1C1418] dark:text-[#F7F1F3]"
                />
              </View>
              <View className="flex-1">
                <Text className="text-xs font-bold text-[#594E54] dark:text-[#DACFD4] mb-1">
                  {tr('Base Charge (INR)')}
                </Text>
                <TextInput
                  value={baseCharge}
                  onChangeText={setBaseCharge}
                  keyboardType="numeric"
                  className="rounded-2xl border border-white/50 dark:border-white/10 bg-white/60 dark:bg-white/[0.07] px-4 py-3 text-sm font-extrabold text-[#E11D48] dark:text-[#FF8FA5]"
                />
              </View>
            </View>

            <Text className="text-xs font-bold text-[#594E54] dark:text-[#DACFD4] mb-1">
              {tr('Artist Bio & Technical Rider Summary')}
            </Text>
            <TextInput
              value={bio}
              onChangeText={setBio}
              multiline
              textAlignVertical="top"
              numberOfLines={4}
              placeholder={tr('Describe your ensemble, setlist style, and live experience...')}
              placeholderTextColor="#A89BA1"
              className="rounded-2xl border border-white/50 dark:border-white/10 bg-white/60 dark:bg-white/[0.07] p-3.5 text-sm text-[#1C1418] dark:text-[#F7F1F3] min-h-24"
            />
          </View>
        </StageReveal>

        {/* Card 2: Vertical Reels (9:16) & Stage Media */}
        <StageReveal delayMs={70}>
          <View
            className="rounded-3xl bg-white/80 dark:bg-[#241B1F]/80 border border-white/60 dark:border-white/10 p-5 mb-4"
            style={shadow.md}
          >
            <View className="mb-3">
              <Text className="font-display text-base font-extrabold text-[#1C1418] dark:text-[#F7F1F3]">
                {tr('Vertical Stage Reels (9:16) & Photos')}
              </Text>
              <Text className="text-xs text-[#786C72] dark:text-[#A89BA1] mt-0.5">
                {tr(
                  'Reels can be up to 1 minute long and are saved in 720p. Photos can be up to 10 MB.'
                )}
              </Text>
            </View>

            <View className="flex-row gap-2.5 mb-4">
              <GlassPressable
                disabled={uploadingMedia}
                onPress={() => void handlePickReelOrPhoto('reel')}
                className="flex-1 flex-row items-center justify-center gap-1.5 rounded-full bg-[#E11D48] py-3 active:opacity-85"
              >
                <Clapperboard size={15} color="#FFFFFF" />
                <Text className="text-xs font-bold text-white">
                  {uploadingMedia ? tr('Uploading...') : tr('Upload Reel (9:16)')}
                </Text>
              </GlassPressable>

              <GlassPressable
                disabled={uploadingMedia}
                onPress={() => void handlePickReelOrPhoto('image')}
                className="flex-1 flex-row items-center justify-center gap-1.5 rounded-full bg-[#1C1418] dark:bg-[#43393E] py-3 active:opacity-85"
              >
                <ImagePlus size={15} color="#FFFFFF" />
                <Text className="text-xs font-bold text-white">{tr('Upload Photo')}</Text>
              </GlassPressable>
            </View>

            <View className="flex-row gap-2 mb-4">
              <TextInput
                value={videoTitle}
                onChangeText={setVideoTitle}
                placeholder={tr('Reel title')}
                placeholderTextColor="#A89BA1"
                className="w-28 rounded-2xl border border-white/50 dark:border-white/10 bg-white/60 dark:bg-white/[0.07] px-3 py-2.5 text-xs text-[#1C1418] dark:text-[#F7F1F3]"
              />
              <TextInput
                value={videoUrl}
                onChangeText={setVideoUrl}
                autoCapitalize="none"
                placeholder={tr('Or paste direct .mp4 reel URL')}
                placeholderTextColor="#A89BA1"
                className="flex-1 rounded-2xl border border-white/50 dark:border-white/10 bg-white/60 dark:bg-white/[0.07] px-3 py-2.5 text-xs text-[#1C1418] dark:text-[#F7F1F3]"
              />
              <GlassPressable corner={16}
                onPress={handleAddReelUrl}
                className="rounded-2xl bg-[#E11D48] px-3.5 justify-center active:opacity-85"
              >
                <Plus size={16} color="#FFFFFF" />
              </GlassPressable>
            </View>

            {/* 9:16 Portrait Reel Strip Preview */}
            {uploadedReels.length > 0 && (
              <View className="mb-4">
                <Text className="text-xs font-bold text-[#594E54] dark:text-[#DACFD4] mb-2">
                  {tr('Uploaded Reels ({0})', uploadedReels.length)}
                </Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  <View className="flex-row gap-2.5">
                    {uploadedReels.map((item, idx) => (
                      <Pressable
                        key={`reel-${item.url}-${idx}`}
                        onPress={() => setPreviewReel(item)}
                        className="w-28 aspect-[9/16] rounded-2xl overflow-hidden bg-[#1C1418] dark:bg-[#43393E] border border-white/50 dark:border-white/10 relative"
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
                          <View className="flex-1 bg-[#2D2428] items-center justify-center">
                            <Film size={24} color="#A89BA1" />
                          </View>
                        )}
                        <View className="absolute inset-0 bg-black/25 items-center justify-center">
                          <View className="h-9 w-9 rounded-full bg-white/95 dark:bg-[#1D1519] items-center justify-center">
                            <Play size={14} color="#E11D48" fill="#E11D48" />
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
                className="flex-row items-center gap-3 rounded-2xl border border-white/50 dark:border-white/10 bg-white/60 dark:bg-white/[0.07] p-2.5 mb-2"
              >
                <Image
                  source={{ uri: item.url }}
                  className="h-12 w-16 rounded-xl bg-[#F5EEF0] dark:bg-white/10"
                />
                <View className="flex-1">
                  <Text
                    className="text-xs font-bold text-[#1C1418] dark:text-[#F7F1F3]"
                    numberOfLines={1}
                  >
                    {tr(item.title || tr('Stage Photo'))}
                  </Text>
                  <Text
                    className="text-[11px] text-[#786C72] dark:text-[#A89BA1]"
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
                  <Trash2 size={15} color="#F04E14" />
                </Pressable>
              </View>
            ))}
          </View>
        </StageReveal>

        {/* Card 3: Event Formats & Punjab Cities */}
        <StageReveal delayMs={110}>
          <View
            className="rounded-3xl bg-white/80 dark:bg-[#241B1F]/80 border border-white/60 dark:border-white/10 p-5 mb-4"
            style={shadow.md}
          >
            <Text className="font-display text-base font-extrabold text-[#1C1418] dark:text-[#F7F1F3] mb-3">
              {tr('Event Types & Punjab Coverage')}
            </Text>

            <Text className="text-xs font-bold text-[#594E54] dark:text-[#DACFD4] mb-2">
              {tr('Supported Events')}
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
                        ? 'bg-[#E11D48] border-[#E11D48]'
                        : 'bg-white/60 dark:bg-white/[0.07] border-white/50 dark:border-white/10'
                    }`}
                  >
                    <Text
                      className={`text-xs font-bold ${
                        active ? 'text-white' : 'text-[#594E54] dark:text-[#DACFD4]'
                      }`}
                    >
                      {tr(ev)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <SelectField
              label={tr('Cities you cover')}
              placeholder={tr('Choose one or more')}
              options={PUNJAB_CITIES}
              selected={citiesCovered}
              onChange={setCitiesCovered}
              multiple
            />
          </View>
        </StageReveal>

        {/* Card 4: Pricing Packages */}
        <StageReveal delayMs={140}>
          <View
            className="rounded-3xl bg-white/80 dark:bg-[#241B1F]/80 border border-white/60 dark:border-white/10 p-5 mb-4"
            style={shadow.md}
          >
            <Text className="font-display text-base font-extrabold text-[#1C1418] dark:text-[#F7F1F3] mb-3">
              {tr('Pricing Packages')}
            </Text>

            {pricingTiers.map((tier, idx) => (
              <View
                key={`${tier.name}-${idx}`}
                className="flex-row items-center justify-between bg-white/60 dark:bg-white/[0.07] border border-white/50 dark:border-white/10 rounded-2xl px-3.5 py-2.5 mb-2"
              >
                <View className="flex-1">
                  <Text className="text-xs font-bold text-[#1C1418] dark:text-[#F7F1F3]">
                    {tier.name}
                  </Text>
                  <Text className="text-xs font-extrabold text-[#E11D48] dark:text-[#FF8FA5]">
                    {formatINR(tier.price)}
                  </Text>
                </View>
                <Pressable
                  onPress={() =>
                    setPricingTiers((prev) => prev.filter((_, i) => i !== idx))
                  }
                  className="p-1.5"
                >
                  <Trash2 size={15} color="#F04E14" />
                </Pressable>
              </View>
            ))}

            <View className="flex-row gap-2 mt-2">
              <TextInput
                value={tierName}
                onChangeText={setTierName}
                placeholder={tr('Package name')}
                placeholderTextColor="#A89BA1"
                className="flex-1 rounded-2xl border border-white/50 dark:border-white/10 bg-white/60 dark:bg-white/[0.07] px-3 py-2.5 text-xs text-[#1C1418] dark:text-[#F7F1F3]"
              />
              <TextInput
                value={tierPrice}
                onChangeText={setTierPrice}
                keyboardType="numeric"
                placeholder={tr('₹ Price')}
                placeholderTextColor="#A89BA1"
                className="w-24 rounded-2xl border border-white/50 dark:border-white/10 bg-white/60 dark:bg-white/[0.07] px-3 py-2.5 text-xs text-[#1C1418] dark:text-[#F7F1F3]"
              />
              <GlassPressable corner={16}
                onPress={handleAddTier}
                className="rounded-2xl bg-[#E11D48] px-3.5 justify-center active:opacity-85"
              >
                <Plus size={16} color="#FFFFFF" />
              </GlassPressable>
            </View>
          </View>
        </StageReveal>

        {/* Card 5: Completed Events Automatically Added to Portfolio */}
        <StageReveal delayMs={165}>
          <View
            className="rounded-3xl bg-white/80 dark:bg-[#241B1F]/80 border border-white/60 dark:border-white/10 p-5 mb-4"
            style={shadow.md}
          >
            <Text className="font-display text-base font-extrabold text-[#1C1418] dark:text-[#F7F1F3]">
              {tr('Completed Events Portfolio ({0})', completedEvents.length)}
            </Text>
            <Text className="text-xs text-[#786C72] dark:text-[#A89BA1] mt-0.5 mb-3.5">
              {tr(
                'Every completed show is added here automatically. Rate your service and share feedback so Event Managers can evaluate your work.'
              )}
            </Text>

            {completedEvents.length === 0 ? (
              <View className="rounded-2xl border border-dashed border-white/60 dark:border-white/10 bg-white/50 dark:bg-white/[0.07] p-5 items-center">
                <Text className="text-xs font-bold text-[#594E54] dark:text-[#DACFD4]">
                  {tr('No completed events in portfolio yet')}
                </Text>
                <Text className="text-[11px] text-[#786C72] dark:text-[#A89BA1] text-center mt-1">
                  {tr(
                    'Once you or an Event Manager mark a show Completed, it appears here automatically for rating & showcase.'
                  )}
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
                ? 'bg-[#ECFDF5] dark:bg-[#10B981]/15 border-[#A7F3D0] dark:border-[#10B981]/40'
                : 'bg-[#FFF3EC] dark:bg-[#F04E14]/15 border-[#FFD3BF] dark:border-[#F04E14]/40'
            }`}
          >
            <CheckCircle2
              size={16}
              color={feedback.ok ? '#047857' : '#C2390A'}
            />
            <Text
              className={`text-xs font-bold flex-1 ${
                feedback.ok ? 'text-[#047857] dark:text-[#6EE7B7]' : 'text-[#C2390A] dark:text-[#FFAE8C]'
              }`}
            >
              {tr(feedback.msg)}
            </Text>
          </View>
        )}

        <GlassPressable
          disabled={saving}
          onPress={() => void handleSave()}
          className="rounded-full bg-[#E11D48] py-4 items-center active:opacity-90"
          style={shadow.brand}
        >
          <Text className="text-xs font-bold text-white">
            {saving ? tr('Saving Portfolio...') : tr('Save & Publish Portfolio')}
          </Text>
        </GlassPressable>
      </View>

      {newReel && (
        <ReelEditor
          uri={newReel.uri}
          pickedSeconds={newReel.seconds}
          onUpload={handleUploadReel}
          onClose={() => setNewReel(null)}
        />
      )}

      <InlineReelModal
        visible={Boolean(previewReel)}
        videoUrl={previewReel?.url ?? null}
        title={tr(previewReel?.title || tr('Stage Reel Preview'))}
        onClose={() => setPreviewReel(null)}
      />

      <ServiceFeedbackModal
        visible={Boolean(feedbackEvent)}
        title={tr('Rate Service & Event Feedback')}
        subtitle={
          feedbackEvent
            ? `${tr(feedbackEvent.event_type)} · ${tr(feedbackEvent.city)}`
            : ''
        }
        helperNote={tr('Visible to Event Managers inspecting your track record.')}
        initialRating={feedbackEvent?.artist_rating ?? 5}
        initialComment={feedbackEvent?.artist_feedback ?? ''}
        placeholder={tr('Summarize sound coordination, crowd energy, set duration, and service delivery...')}
        submitLabel={tr('Save to Portfolio')}
        saving={savingServiceFeedback}
        errorMessage={serviceFeedbackErr}
        onClose={() => {
          setFeedbackEvent(null);
          setServiceFeedbackErr(null);
        }}
        onSubmit={handleSaveServiceFeedback}
      />
    </FormScrollView>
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
    <View className="flex-1">
      <AppHeader
        title={tr('Portfolio & Reels')}
        subtitle={tr('Set your profile picture, upload 9:16 stage reels & pricing')}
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
