import { useRouter } from 'expo-router';
import { ArrowRight, CheckCircle2, Circle, Sparkles } from 'lucide-react-native';
import React, { useMemo } from 'react';
import { Text, View } from 'react-native';
import type { ArtistPortfolio, Profile } from '@showwale/shared';
import { GlassPressable } from '@/components/glass';
import { dropShadow, palette, radius } from '@/theme/glass';
import { tr } from '@/lib/i18n';

interface ProfileCompletenessMeterProps {
  profile: Profile | null;
  portfolio: ArtistPortfolio | null;
  /** Hide once fully complete (default true). */
  hideWhenComplete?: boolean;
  compact?: boolean;
}

interface Step {
  key: string;
  label: string;
  done: boolean;
}

/**
 * Guided onboarding nudge for artists — scores profile completeness from the
 * fields that already exist in the schema (no backend change) and deep-links
 * to the Portfolio editor to finish the weak spots. Higher completeness =
 * more bookings, which is the #1 lever on performer marketplaces.
 */
export function ProfileCompletenessMeter({
  profile,
  portfolio,
  hideWhenComplete = true,
  compact = false,
}: ProfileCompletenessMeterProps) {
  const router = useRouter();

  const { pct, steps, firstMissing } = useMemo(() => {
    const media = portfolio?.media_urls ?? [];
    const hasImage = media.some((m) => m.type === 'image');
    const hasReel = media.some((m) => m.type === 'video');
    const list: Step[] = [
      { key: 'avatar', label: tr('Add a profile photo'), done: Boolean(profile?.avatar_url) },
      {
        key: 'subcategories',
        label: tr('Say exactly what you perform'),
        done: (portfolio?.subcategories?.length ?? 0) >= 1,
      },
      {
        key: 'bio',
        label: tr('Write a short bio'),
        done: (portfolio?.bio?.trim().length ?? 0) >= 40,
      },
      {
        key: 'price',
        label: tr('Set your base price'),
        done: (portfolio?.base_charge ?? 0) > 0,
      },
      {
        key: 'tiers',
        label: tr('Add a pricing package'),
        done: (portfolio?.pricing_tiers?.length ?? 0) >= 1,
      },
      {
        key: 'events',
        label: tr('Pick the events you play'),
        done: (portfolio?.event_types?.length ?? 0) >= 1,
      },
      {
        key: 'cities',
        label: tr('List cities you cover'),
        done: (portfolio?.cities_covered?.length ?? 0) >= 1,
      },
      { key: 'photo', label: tr('Upload a stage photo'), done: hasImage },
      { key: 'reel', label: tr('Add at least one Reel'), done: hasReel },
    ];
    const doneCount = list.filter((s) => s.done).length;
    return {
      pct: Math.round((doneCount / list.length) * 100),
      steps: list,
      firstMissing: list.find((s) => !s.done) ?? null,
    };
  }, [profile?.avatar_url, portfolio]);

  if (hideWhenComplete && pct >= 100) return null;

  return (
    <View
      className="rounded-3xl bg-white/80 dark:bg-[#241B1F]/80 border border-white/60 dark:border-white/10 p-5 mb-4"
      style={dropShadow({
        shadowColor: '#2D2428',
        shadowOpacity: 0.08,
        shadowRadius: 16,
        shadowOffset: { width: 0, height: 8 },
      })}
    >
      <View className="flex-row items-center justify-between mb-1.5">
        <View className="flex-row items-center gap-2">
          <View className="h-7 w-7 rounded-xl bg-[#FFF0F3] dark:bg-[#E11D48]/20 items-center justify-center">
            <Sparkles size={14} color={palette.gold} />
          </View>
          <Text className="font-display text-sm font-extrabold text-[#1C1418] dark:text-[#F7F1F3]">
            {tr('Complete your artist profile')}
          </Text>
        </View>
        <Text className="font-display text-lg font-extrabold text-[#E11D48] dark:text-[#FF8FA5]">
          {pct}%
        </Text>
      </View>

      <Text className="text-xs text-[#786C72] dark:text-[#A89BA1] mb-3">
        {tr('Event Managers look for Reels, photos and clear pricing before they book.')}
      </Text>

      {/* Progress bar */}
      <View
        className="h-2.5 rounded-full bg-[#F5EEF0] dark:bg-white/10 overflow-hidden mb-4"
        accessibilityRole="progressbar"
        accessibilityValue={{ now: pct, min: 0, max: 100 }}
      >
        <View
          style={{
            width: `${pct}%`,
            height: '100%',
            borderRadius: radius.pill,
            backgroundColor: palette.brandStrong,
          }}
        />
      </View>

      {!compact && (
        <View className="gap-2 mb-4">
          {steps.map((s) => (
            <View key={s.key} className="flex-row items-center gap-2">
              {s.done ? (
                <CheckCircle2 size={15} color={palette.success} />
              ) : (
                <Circle size={15} color={palette.faint} />
              )}
              <Text
                className={`text-xs ${
                  s.done
                    ? 'text-[#A89BA1] dark:text-[#786C72] line-through'
                    : 'font-semibold text-[#594E54] dark:text-[#DACFD4]'
                }`}
              >
                {tr(s.label)}
              </Text>
            </View>
          ))}
        </View>
      )}

      <GlassPressable
        onPress={() => router.push('/performer/portfolio')}
        className="rounded-full bg-[#E11D48] py-3 flex-row items-center justify-center gap-2 active:opacity-90"
        accessibilityRole="button"
        accessibilityLabel={
          firstMissing ? tr('Next: {0}', tr(firstMissing.label)) : tr('Edit portfolio')
        }
        style={dropShadow({
          shadowColor: palette.brandStrong,
          shadowOpacity: 0.3,
          shadowRadius: 14,
          shadowOffset: { width: 0, height: 8 },
        })}
      >
        <Text className="text-xs font-bold text-white">
          {firstMissing ? tr('Next: {0}', tr(firstMissing.label)) : tr('Finish your profile')}
        </Text>
        <ArrowRight size={15} color="#FFFFFF" />
      </GlassPressable>
    </View>
  );
}
