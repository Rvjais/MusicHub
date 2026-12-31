import { BlurView } from 'expo-blur';
import React from 'react';
import { Easing, Platform, StyleSheet, Text, View } from 'react-native';
import type { BottomTabBarProps } from 'expo-router/build/react-navigation/bottom-tabs/types';
import { BrandLogo } from '@/components/BrandLogo';
import { ThemeToggle } from '@/components/ThemeToggle';
import { FloatingTabBar } from '@/components/glass/FloatingTabBar';
import { Tap } from '@/components/motion';
import { palette, radius, SIDEBAR_WIDTH, useAppTheme, useTabBarOffset } from '@/theme/glass';
import { tr } from '@/lib/i18n';

interface ResponsiveTabBarProps extends BottomTabBarProps {
  isDesktop: boolean;
}

const INACTIVE = '#9E9197';

/** How a tab slides in. (The navigator's own preset is a hurried 150 ms.) */
export const TAB_TRANSITION = {
  animation: 'timing',
  config: { duration: 220, easing: Easing.out(Easing.cubic) },
} as const;

/**
 * One nav component, two shapes:
 *  • desktop  → a frosted glass sidebar (icons + labels, brand)
 *  • mobile   → a floating glass capsule (icons + micro-labels)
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
  const theme = useAppTheme();
  const ACTIVE = theme.accentText;
  const offset = useTabBarOffset();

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
          </View>
        </View>

        <View style={styles.navList}>
          {items.map((it) => (
            <Tap
              key={it.route.key}
              onPress={() => navigateToTab(it.route.key)}
              accessibilityRole="tab"
              accessibilityState={{ selected: it.focused }}
              pressScale={0.98}
              className="active:opacity-80"
              style={[
                styles.navItem,
                it.focused && { backgroundColor: theme.brandSoft },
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
                {tr(it.label)}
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
            </Tap>
          ))}
        </View>

        <View style={styles.sidebarFooter}>
          <ThemeToggle label />
        </View>
      </BlurView>
    );
  }

  // ---------------- Mobile: floating glass capsule ----------------
  // Out of the layout flow, so screens scroll underneath it; each tab screen
  // leaves room at its end with useTabBarSpace().
  return (
    <View pointerEvents="box-none" style={[styles.floating, { bottom: offset }]}>
      <View style={styles.floatingInner}>
        <FloatingTabBar
          items={items.map((it) => ({
            key: it.route.key,
            label: tr(it.label),
            icon: it.icon,
            badge: it.badge,
            isSos: it.isSos,
          }))}
          activeKey={state.routes[state.index].key}
          onSelect={navigateToTab}
        />
      </View>
    </View>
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
  sidebarFooter: { paddingHorizontal: 4 },
  // Bottom bar
  floating: {
    position: 'absolute',
    left: 0,
    right: 0,
    paddingHorizontal: 10,
    alignItems: 'center',
  },
  floatingInner: { width: '100%', maxWidth: 560 },
});
