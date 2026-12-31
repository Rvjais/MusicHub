import * as ImagePicker from 'expo-image-picker';
import { ImagePlus, Trash2 } from 'lucide-react-native';
import React, { useState } from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import { GlassPressable } from '@/components/glass';
import { useShowWale } from '@/context/ShowWaleContext';
import { tr } from '@/lib/i18n';

/** Choosing, uploading and removing the banner at the top of an artist's own profile. */
export function useBannerUpload() {
  const { savePortfolioCover } = useShowWale();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async (image: { uri: string; mimeType: string } | null) => {
    setBusy(true);
    const res = await savePortfolioCover(image);
    setBusy(false);
    setError(res.error ? tr(res.error) : null);
  };

  const pick = async () => {
    setError(null);
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      setError(tr('Allow access to your photos to choose a file.'));
      return;
    }
    const picked = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [16, 9],
      quality: 0.85,
    });
    const asset = picked.canceled ? null : picked.assets?.[0];
    if (asset) await save({ uri: asset.uri, mimeType: asset.mimeType || 'image/jpeg' });
  };

  return { busy, error, pick, remove: () => save(null) };
}

const PREVIEW_HEIGHT = 150;

/** The banner part of the portfolio editor. It saves on its own, without "Save". */
export function BannerEditor({ coverUrl }: { coverUrl?: string | null }) {
  const banner = useBannerUpload();

  return (
    <View className="mb-4">
      <View
        className="rounded-2xl overflow-hidden border border-[#E6DADF] dark:border-white/15 bg-[#F5EEF0] dark:bg-white/10 items-center justify-center"
        style={{ height: PREVIEW_HEIGHT }}
      >
        {coverUrl ? (
          <Image
            source={{ uri: coverUrl }}
            style={{ width: '100%', height: PREVIEW_HEIGHT }}
            resizeMode="cover"
          />
        ) : (
          <>
            <ImagePlus size={22} color="#A89BA1" />
            <Text className="mt-1.5 text-[11px] font-bold text-[#786C72] dark:text-[#A89BA1]">
              {tr('No banner yet')}
            </Text>
          </>
        )}
      </View>

      <View className="flex-row items-center gap-2 mt-3">
        <GlassPressable
          disabled={banner.busy}
          onPress={() => void banner.pick()}
          className="flex-row items-center gap-2 rounded-full bg-[#E11D48] px-4 py-2.5 active:opacity-85"
        >
          <ImagePlus size={14} color="#FFFFFF" />
          <Text className="text-xs font-bold text-white">
            {banner.busy
              ? tr('Uploading...')
              : coverUrl
                ? tr('Change Banner')
                : tr('Upload Banner')}
          </Text>
        </GlassPressable>

        {coverUrl && !banner.busy && (
          <Pressable
            onPress={() => void banner.remove()}
            accessibilityRole="button"
            className="flex-row items-center gap-1.5 rounded-full border border-[#E6DADF] dark:border-white/15 px-4 py-2.5 active:opacity-75"
          >
            <Trash2 size={13} color="#F04E14" />
            <Text className="text-xs font-bold text-[#594E54] dark:text-[#DACFD4]">
              {tr('Remove')}
            </Text>
          </Pressable>
        )}
      </View>

      {banner.error && (
        <Text
          accessibilityLiveRegion="polite"
          className="mt-2 text-[11px] font-bold text-[#C2390A] dark:text-[#FFAE8C]"
        >
          {banner.error}
        </Text>
      )}
    </View>
  );
}
