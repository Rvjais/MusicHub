import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { palette, shadow, TAB_BAR_HEIGHT, useAppTheme } from '@/theme/glass';

export interface FloatingTabItem {
  key: string;
  label: string;
  icon: React.ReactNode;
  badge?: string | number;
  isSos: boolean;
}

export interface FloatingTabBarProps {
  items: FloatingTabItem[];
  activeKey: string;
  onSelect: (key: string) => void;
}

/**
 * Browsers frost what scrolls behind the bar on the GPU, in step with the scroll,
 * and slide the selection. (The kit's own tab bar re-pictures the page about 8
 * times a second instead, which looks like a low frame rate.)
 */
const WEB = Platform.OS === 'web';
const FROST = (WEB
  ? { backdropFilter: 'blur(18px) saturate(170%)', WebkitBackdropFilter: 'blur(18px) saturate(170%)' }
  : null) as ViewStyle | null;
const SLIDE = (WEB
  ? {
      transitionProperty: 'transform',
      transitionDuration: '320ms',
      transitionTimingFunction: 'cubic-bezier(0.3, 1.25, 0.5, 1)',
    }
  : null) as ViewStyle | null;

/** Floating glass capsule of section tabs. */
export function FloatingTabBar({ items, activeKey, onSelect }: FloatingTabBarProps) {
  const theme = useAppTheme();
  const active = items.findIndex((it) => it.key === activeKey);
  return (
    <View
      accessibilityRole="tablist"
      style={[
        styles.bar,
        shadow.md,
        { backgroundColor: WEB ? theme.bar : theme.barSolid, borderColor: theme.hairline },
        FROST,
      ]}
    >
      <LinearGradient
        pointerEvents="none"
        colors={[theme.highlight, 'rgba(255,255,255,0)']}
        style={[StyleSheet.absoluteFill, styles.shine]}
      />
      <View style={styles.row}>
        {active >= 0 && (
          <View
            pointerEvents="none"
            style={[
              styles.selection,
              {
                width: `${100 / items.length}%`,
                backgroundColor: theme.brandSoft,
                transform: [{ translateX: `${active * 100}%` }],
              },
              SLIDE,
            ]}
          />
        )}
        {items.map((it) => {
          const focused = it.key === activeKey;
          return (
            <Pressable
              key={it.key}
              onPress={() => onSelect(it.key)}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={it.badge != null ? `${it.label}, ${it.badge} new` : it.label}
              style={styles.item}
            >
              <View>
                {it.icon}
                {it.badge != null && (
                  <View
                    style={[
                      styles.badge,
                      { backgroundColor: it.isSos ? palette.sos : palette.brandStrong },
                    ]}
                  >
                    <Text style={styles.badgeText}>{it.badge}</Text>
                  </View>
                )}
              </View>
              <Text
                style={[styles.label, { color: focused ? theme.accentText : theme.muted }]}
                numberOfLines={1}
              >
                {it.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    height: TAB_BAR_HEIGHT,
    padding: 4,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  shine: { borderRadius: 999 },
  row: { flex: 1, flexDirection: 'row' },
  selection: { position: 'absolute', top: 0, bottom: 0, left: 0, borderRadius: 999 },
  item: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    borderRadius: 999,
  },
  label: { fontSize: 10, fontFamily: 'PlusJakartaSans_700Bold', fontWeight: '700' },
  badge: {
    position: 'absolute',
    top: -5,
    right: -10,
    minWidth: 17,
    height: 17,
    borderRadius: 9,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    color: '#fff',
    fontSize: 9,
    fontWeight: '800',
    fontFamily: 'PlusJakartaSans_800ExtraBold',
  },
});
