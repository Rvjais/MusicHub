import { BlurView } from 'expo-blur';
import { useRouter } from 'expo-router';
import { RefreshCw } from 'lucide-react-native';
import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import type { BottomTabBarProps } from 'expo-router/build/react-navigation/bottom-tabs/types';
import { BrandLogo } from '@/components/BrandLogo';
import { useShowWale } from '@/context/ShowWaleContext';
import { ThemeToggle } from '@/components/ThemeToggle';
import { palette, radius, shadow, SIDEBAR_WIDTH, useAppTheme } from '@/theme/glass';

interface ResponsiveTabBarProps extends BottomTabBarProps {
  isDesktop: boolean;
}

const INACTIVE = '#9E9197';

/**
 * One nav component, two shapes:
 *  • desktop  → a frosted glass sidebar (icons + labels, brand, role switch)
 *  • mobile   → a frosted glass bottom bar (icons + micro-labels)
 * Driven entirely by the router's tab descriptors, so screens stay the source
 * of truth for titles / icons / badges.
 */
export function ResponsiveTabBar({
  state,
  descriptors,
  navigateToTab,
  insets,
  isDesktop,
}: ResponsiveTabBarProps) {
  const { mode, profile, switchDemoRole } = useShowWale();
  const router = useRouter();
  const theme = useAppTheme();
  const ACTIVE = theme.accentText;

  const items = state.routes.map((route, index) => {
    const { options } = descriptors[route.key];
    const focused = state.index === index;
    const color = focused ? ACTIVE : INACTIVE;
    const label =
      typeof options.title === 'string' ? options.title : route.name;
    const icon = options.tabBarIcon?.({ focused, color, size: 21 });
    const badge = options.tabBarBadge;
    const isSos = route.name === 'sos';
    return { route, focused, color, label, icon, badge, isSos };
  });

  const handleSwitch = async () => {
    const next = profile?.role === 'manager' ? '/performer' : '/manager';
    await switchDemoRole();
    router.replace(next);
  };

  // ---------------- Desktop sidebar ----------------
  if (isDesktop) {
    return (
      <BlurView
        intensity={Platform.OS === 'android' ? 0 : 40}
        tint={theme.blurTint}
        style={[
          styles.sidebar,
          {
            paddingTop: insets.top + 20,
            borderRightColor: theme.hairline,
            backgroundColor: Platform.OS === 'android' ? theme.barSolid : theme.bar,
          },
        ]}
      >
        <View style={styles.brandRow}>
          <BrandLogo size={36} radius={11} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.wordmark, { color: theme.ink }]}>
              Mehfil<Text style={{ color: ACTIVE }}>Adda</Text>
            </Text>
            <View style={styles.modeChip}>
              <View
                style={[
                  styles.modeDot,
                  { backgroundColor: mode === 'supabase' ? palette.success : ACTIVE },
                ]}
              />
              <Text
                style={[
                  styles.modeText,
                  { color: mode === 'supabase' ? palette.success : ACTIVE },
                ]}
              >
                {mode === 'supabase' ? 'Live' : 'Demo'}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.navList}>
          {items.map((it) => (
            <Pressable
              key={it.route.key}
              onPress={() => navigateToTab(it.route.key)}
              style={({ pressed }) => [
                styles.navItem,
                it.focused && { backgroundColor: theme.brandSoft },
                pressed && !it.focused && { backgroundColor: theme.hover },
              ]}
            >
              <View style={styles.navIcon}>{it.icon}</View>
              <Text
                style={[
                  styles.navLabel,
                  { color: it.focused ? ACTIVE : theme.inkSoft },
                ]}
                numberOfLines={1}
              >
                {it.label}
              </Text>
              {it.badge != null && (
                <View
                  style={[
                    styles.navBadge,
                    { backgroundColor: it.isSos ? palette.sos : palette.brandStrong },
                  ]}
                >
                  <Text style={styles.navBadgeText}>{it.badge}</Text>
                </View>
              )}
            </Pressable>
          ))}
        </View>

        <View style={styles.sidebarFooter}>
          <ThemeToggle label />
          {mode === 'demo' && profile && (
            <Pressable
              onPress={() => void handleSwitch()}
              style={({ pressed }) => [
                styles.switchBtn,
                { backgroundColor: theme.brandSoft, borderColor: theme.brandSoftBorder },
                pressed && { opacity: 0.85 },
              ]}
            >
              <RefreshCw size={13} color={ACTIVE} />
              <Text style={[styles.switchText, { color: ACTIVE }]}>
                {profile.role === 'manager' ? 'Switch to Artist' : 'Switch to Manager'}
              </Text>
            </Pressable>
          )}
          <Text style={[styles.footerNote, { color: theme.faint }]}>Punjab live events · SOS rescue</Text>
        </View>
      </BlurView>
    );
  }

  // ---------------- Mobile bottom bar ----------------
  return (
    <BlurView
      intensity={Platform.OS === 'android' ? 0 : 50}
      tint={theme.blurTint}
      style={[
        styles.bottomBar,
        Platform.OS !== 'web' ? shadow.md : null,
        {
          paddingBottom: Math.max(insets.bottom, 8),
          borderTopColor: theme.hairline,
          backgroundColor: Platform.OS === 'android' ? theme.barSolid : theme.bar,
        },
      ]}
    >
      {items.map((it) => (
        <Pressable
          key={it.route.key}
          onPress={() => navigateToTab(it.route.key)}
          style={styles.barItem}
        >
          <View>
            <View style={[styles.barIcon, it.focused && { backgroundColor: theme.brandSoft }]}>
              {it.icon}
            </View>
            {it.badge != null && (
              <View
                style={[
                  styles.barBadge,
                  { backgroundColor: it.isSos ? palette.sos : palette.brandStrong, borderColor: theme.page },
                ]}
              >
                <Text style={styles.barBadgeText}>{it.badge}</Text>
              </View>
            )}
          </View>
          <Text
            style={[styles.barLabel, { color: it.focused ? ACTIVE : INACTIVE }]}
            numberOfLines={1}
          >
            {it.label}
          </Text>
        </Pressable>
      ))}
    </BlurView>
  );
}

const styles = StyleSheet.create({
  // Sidebar
  sidebar: {
    width: SIDEBAR_WIDTH,
    height: '100%',
    paddingHorizontal: 16,
    paddingBottom: 20,
    borderRightWidth: StyleSheet.hairlineWidth,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingHorizontal: 6,
    marginBottom: 26,
  },
  wordmark: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontWeight: '800',
    fontSize: 18,
    letterSpacing: -0.4,
  },
  modeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 2,
  },
  modeDot: { width: 6, height: 6, borderRadius: 3 },
  modeText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontWeight: '700',
    fontSize: 10,
  },
  navList: { flex: 1, gap: 4 },
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    height: 46,
    paddingHorizontal: 12,
    borderRadius: radius.md,
  },
  navIcon: { width: 22, alignItems: 'center' },
  navLabel: {
    flex: 1,
    fontFamily: 'PlusJakartaSans_700Bold',
    fontWeight: '700',
    fontSize: 13.5,
  },
  navBadge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navBadgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '800',
    fontFamily: 'PlusJakartaSans_800ExtraBold',
  },
  sidebarFooter: { gap: 12, paddingHorizontal: 4 },
  switchBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 11,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
  },
  switchText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontWeight: '700',
    fontSize: 12,
  },
  footerNote: {
    fontSize: 10.5,
    fontFamily: 'PlusJakartaSans_500Medium',
    textAlign: 'center',
  },
  // Bottom bar
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-around',
    paddingTop: 9,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  barItem: {
    flex: 1,
    alignItems: 'center',
    gap: 3,
  },
  barIcon: {
    width: 46,
    height: 30,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  barLabel: {
    fontSize: 10,
    fontFamily: 'PlusJakartaSans_700Bold',
    fontWeight: '700',
  },
  barBadge: {
    position: 'absolute',
    top: -3,
    right: 4,
    minWidth: 17,
    height: 17,
    borderRadius: 9,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
  },
  barBadgeText: {
    color: '#fff',
    fontSize: 9,
    fontWeight: '800',
    fontFamily: 'PlusJakartaSans_800ExtraBold',
  },
});
