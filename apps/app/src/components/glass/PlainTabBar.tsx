import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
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
  /** Web: a glass layer to draw the bar with, in place of the painted shine. */
  glass?: React.ReactNode;
}

/** Read by react-native-web only: marks the bar as glass for the kit. */
const GLASS_HOST = { dataSet: { glassHost: '' } } as object;

/** Floating capsule of section tabs, painted. Used on Android/iOS, and on web until the glass is ready. */
export function PlainTabBar({ items, activeKey, onSelect, glass }: FloatingTabBarProps) {
  const theme = useAppTheme();
  return (
    <View
      {...(glass ? GLASS_HOST : null)}
      accessibilityRole="tablist"
      style={[
        styles.bar,
        shadow.md,
        { backgroundColor: theme.barSolid, borderColor: theme.hairline },
      ]}
    >
      {glass ?? (
        <LinearGradient
          pointerEvents="none"
          colors={[theme.highlight, 'rgba(255,255,255,0)']}
          style={[StyleSheet.absoluteFill, styles.shine]}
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
            style={[styles.item, focused && { backgroundColor: theme.brandSoft }]}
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
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    height: TAB_BAR_HEIGHT,
    padding: 4,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  shine: { borderRadius: 999 },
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
