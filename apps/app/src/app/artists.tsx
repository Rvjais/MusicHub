import { Redirect, useRouter } from 'expo-router';
import { ArrowLeft, MessageSquare, Search } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { FlatList, Image, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { ARTIST_CATEGORIES, getInitials } from '@showwale/shared';
import { BrandedLoader } from '@/components/GlassSkeleton';
import { GlassPressable } from '@/components/glass';
import { InkIcon } from '@/components/InkIcon';
import { useShowWale } from '@/context/ShowWaleContext';
import { tr } from '@/lib/i18n';
import { CONTENT_MAX_WIDTH, shadow } from '@/theme/glass';

/** Every other artist, for artists who want to talk to each other. */
export default function ArtistsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { artists, profile, loading } = useShowWale();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const userId = profile?.id;

  const found = useMemo(() => {
    const words = query.trim().toLowerCase();
    return artists
      .filter(
        (artist) =>
          artist.artist_id !== userId &&
          (category === 'All' || artist.category === category) &&
          [
            artist.stage_name,
            artist.profile?.full_name,
            artist.profile?.city,
            artist.category,
            ...(artist.subcategories ?? []),
          ].some((text) => text?.toLowerCase().includes(words))
      )
      .sort((a, b) => a.stage_name.localeCompare(b.stage_name));
  }, [artists, userId, query, category]);

  if (loading) return <BrandedLoader />;
  if (!profile) return <Redirect href="/login?role=artist" />;
  if (profile.role === 'manager') return <Redirect href="/manager" />;

  return (
    <SafeAreaView className="flex-1" edges={['top']}>
      <View className="w-full self-center px-4 pt-3" style={{ maxWidth: CONTENT_MAX_WIDTH }}>
        <View className="flex-row items-center gap-3">
          <GlassPressable
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/performer'))}
            accessibilityRole="button"
            accessibilityLabel={tr('Go back')}
            className="h-10 w-10 rounded-full bg-white dark:bg-[#2D2428] border border-[#ECE3E6] dark:border-white/10 items-center justify-center"
          >
            <InkIcon icon={ArrowLeft} size={17} />
          </GlassPressable>
          <Text className="font-display text-xl font-extrabold text-[#1C1418] dark:text-[#F7F1F3]">
            {tr('Artists')}
          </Text>
        </View>

        <View className="mt-3 flex-row items-center gap-2.5 rounded-full border border-[#ECE3E6] dark:border-white/10 bg-white/80 dark:bg-white/[0.07] px-4">
          <Search size={16} color="#A89BA1" />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={tr('Search by name, city or category')}
            placeholderTextColor="#A89BA1"
            className="flex-1 py-3 text-sm text-[#1C1418] dark:text-[#F7F1F3]"
            style={Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null}
          />
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          className="mt-3"
          style={{ flexGrow: 0 }}
        >
          <View className="flex-row gap-2 pb-3">
            {['All', ...ARTIST_CATEGORIES].map((name) => {
              const active = name === category;
              return (
                <Pressable
                  key={name}
                  onPress={() => setCategory(name)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  className={`rounded-full border px-4 py-2 ${
                    active
                      ? 'bg-[#E11D48] border-[#E11D48]'
                      : 'bg-white/70 dark:bg-white/[0.08] border-white/60 dark:border-white/10'
                  }`}
                >
                  <Text
                    className={`text-xs font-bold ${
                      active ? 'text-white' : 'text-[#594E54] dark:text-[#DACFD4]'
                    }`}
                  >
                    {tr(name)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </ScrollView>
      </View>

      <FlatList
        data={found}
        keyExtractor={(artist) => artist.artist_id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          width: '100%',
          maxWidth: CONTENT_MAX_WIDTH,
          alignSelf: 'center',
          paddingHorizontal: 16,
          paddingBottom: insets.bottom + 24,
        }}
        ListEmptyComponent={
          <Text className="mt-10 text-center text-sm text-[#786C72] dark:text-[#A89BA1]">
            {tr('No artists found')}
          </Text>
        }
        renderItem={({ item: artist }) => (
          <Pressable
            onPress={() => router.push(`/artist/${artist.artist_id}`)}
            accessibilityRole="button"
            accessibilityLabel={tr('Open profile of {0}', artist.stage_name)}
            className="mb-3 flex-row items-center gap-3.5 rounded-3xl border border-white/60 dark:border-white/10 bg-white/80 dark:bg-[#241B1F]/80 p-4 active:opacity-90"
            style={shadow.sm}
          >
            <View
              className="bg-[#FFF0F3] dark:bg-[#E11D48]/20 items-center justify-center overflow-hidden"
              style={{ width: 48, height: 48, borderRadius: 24, flexShrink: 0 }}
            >
              {artist.profile?.avatar_url ? (
                <Image
                  source={{ uri: artist.profile.avatar_url }}
                  style={{ width: 48, height: 48 }}
                  resizeMode="cover"
                />
              ) : (
                <Text className="text-sm font-extrabold text-[#E11D48] dark:text-[#FF8FA5]">
                  {getInitials(artist.stage_name)}
                </Text>
              )}
            </View>
            <View className="flex-1">
              <Text
                className="text-sm font-extrabold text-[#1C1418] dark:text-[#F7F1F3]"
                numberOfLines={1}
              >
                {artist.stage_name}
              </Text>
              <Text className="mt-0.5 text-xs text-[#786C72] dark:text-[#A89BA1]" numberOfLines={1}>
                {tr(artist.category)} · {tr(artist.profile?.city || 'Punjab')}
              </Text>
            </View>
            <Pressable
              onPress={(event) => {
                event.stopPropagation();
                router.push(`/chat/${artist.artist_id}`);
              }}
              accessibilityRole="button"
              accessibilityLabel={tr('Chat with {0}', artist.stage_name)}
              className="h-10 w-10 rounded-full bg-[#FFF0F3] dark:bg-[#E11D48]/20 items-center justify-center active:opacity-75"
            >
              <MessageSquare size={17} color="#E11D48" />
            </Pressable>
          </Pressable>
        )}
      />
    </SafeAreaView>
  );
}
