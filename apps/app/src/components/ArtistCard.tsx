import { ArrowUpRight, BadgeCheck, Film, MapPin, Star } from 'lucide-react-native';
import React from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import { formatINR, type ArtistListing } from '@showwale/shared';

interface ArtistCardProps {
  artist: ArtistListing;
  index?: number;
  onPress: () => void;
}

export function getArtistCoverUri(artist: ArtistListing): string {
  const firstImage = artist.media_urls?.find((m) => m.type === 'image')?.url;
  const firstThumb = artist.media_urls?.find((m) => Boolean(m.thumbnail_url))
    ?.thumbnail_url;
  return (
    firstImage ||
    firstThumb ||
    artist.profile?.avatar_url ||
    'https://images.unsplash.com/photo-1516280440614-37939bbacd81?w=900'
  );
}

export function ArtistCard({ artist, onPress }: ArtistCardProps) {
  const coverUri = getArtistCoverUri(artist);
  const avatarUri = artist.profile?.avatar_url || coverUri;
  const reelCount = (artist.media_urls || []).filter(
    (m) => m.type === 'video'
  ).length;

  return (
    <Pressable
      onPress={onPress}
      className="bg-white rounded-3xl overflow-hidden border border-[#E5EAF2] mb-4 active:opacity-95 shadow-sm"
    >
      {/* Clean Showcase Hero Image */}
      <View className="relative h-56 bg-[#EEF3F8]">
        <Image
          source={{ uri: coverUri }}
          className="w-full h-full"
          resizeMode="cover"
        />

        <View className="absolute top-3.5 left-3.5 right-3.5 flex-row items-center justify-between gap-2">
          <View className="flex-row items-center gap-1.5">
            {artist.is_sos_available && (
              <View className="bg-[#EF4444] px-2.5 py-1 rounded-full">
                <Text className="text-[11px] font-bold text-white">
                  SOS Ready
                </Text>
              </View>
            )}
            {reelCount > 0 && (
              <View className="bg-black/65 px-2.5 py-1 rounded-full flex-row items-center gap-1">
                <Film size={11} color="#FFFFFF" />
                <Text className="text-[11px] font-semibold text-white">
                  {reelCount} {reelCount === 1 ? 'Reel' : 'Reels'}
                </Text>
              </View>
            )}
          </View>

          <View className="bg-white/95 px-2.5 py-1 rounded-full flex-row items-center gap-1">
            <Star size={12} color="#F59E0B" fill="#F59E0B" />
            <Text className="text-xs font-bold text-[#0F172A]">
              {Number(artist.rating_avg).toFixed(1)}
            </Text>
          </View>
        </View>
      </View>

      <View className="p-4">
        <View className="flex-row items-center gap-3">
          <Image
            source={{ uri: avatarUri }}
            className="h-11 w-11 rounded-full bg-[#EEF3F8] border border-[#E2E8F0]"
            style={{ width: 44, height: 44, borderRadius: 22, flexShrink: 0 }}
            resizeMode="cover"
          />
          <View className="flex-1">
            <View className="flex-row items-center gap-1.5">
              <Text
                className="font-display text-lg font-extrabold text-[#0F172A] tracking-tight"
                numberOfLines={1}
              >
                {artist.stage_name}
              </Text>
              {artist.is_verified && (
                <BadgeCheck size={17} color="#1B5EFF" fill="#EEF4FF" />
              )}
            </View>

            <View className="flex-row items-center gap-1.5 mt-0.5">
              <Text className="text-xs font-semibold text-[#1B5EFF]">
                {artist.category}
              </Text>
              <Text className="text-xs text-[#94A3B8]">·</Text>
              <MapPin size={11} color="#64748B" />
              <Text className="text-xs text-[#64748B]">
                {artist.profile?.city || artist.cities_covered?.[0]} ·{' '}
                {artist.experience_years} yrs exp
              </Text>
            </View>
          </View>
        </View>

        <Text className="text-xs text-[#64748B] leading-5 mt-3" numberOfLines={2}>
          {artist.bio || 'Verified Punjab live performer available for bookings.'}
        </Text>

        <View className="flex-row flex-wrap gap-1.5 mt-3">
          {(artist.event_types || []).slice(0, 3).map((ev) => (
            <View
              key={ev}
              className="bg-[#F1F5F9] px-2.5 py-1 rounded-full"
            >
              <Text className="text-[11px] font-semibold text-[#475569]">
                {ev}
              </Text>
            </View>
          ))}
        </View>

        <View className="flex-row items-center justify-between border-t border-[#E5EAF2] pt-3.5 mt-4">
          <View>
            <Text className="text-[11px] font-medium text-[#64748B]">
              Starting from
            </Text>
            <Text className="font-display text-lg font-extrabold text-[#0F172A]">
              {formatINR(artist.base_charge)}
            </Text>
          </View>

          <View className="rounded-full bg-[#1B5EFF] px-4 py-2.5 flex-row items-center gap-1.5">
            <Text className="text-xs font-bold text-white">View Profile</Text>
            <ArrowUpRight size={14} color="#FFFFFF" />
          </View>
        </View>
      </View>
    </Pressable>
  );
}
