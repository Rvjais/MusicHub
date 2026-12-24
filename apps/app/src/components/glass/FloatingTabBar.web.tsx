import React from 'react';
import { GlassLayer } from '@/components/liquid-glass/glass-layer';
import { GlassTabBar } from '@/components/liquid-glass/glass-tab-bar';
import { palette, useAppTheme } from '@/theme/glass';
import { useGlassReady } from '@/lib/glassReady.web';
import { PlainTabBar, type FloatingTabBarProps } from './PlainTabBar';

/** Web version: the kit's tab bar, whose selection lifts into a travelling lens. */
export function FloatingTabBar({ items, activeKey, onSelect }: FloatingTabBarProps) {
  const theme = useAppTheme();
  const base = useGlassReady();
  const lens = useGlassReady('lens');
  if (!lens) {
    return (
      <PlainTabBar
        items={items}
        activeKey={activeKey}
        onSelect={onSelect}
        glass={
          base ? <GlassLayer surface="liquid" tint={0.6} blur={8} swell={false} flash={0.25} /> : undefined
        }
      />
    );
  }
  return (
    <>
      <GlassTabBar
        aria-label="Sections"
        value={activeKey}
        onValueChange={onSelect}
        className="w-full"
        style={
          {
            width: '100%',
            fontFamily: 'PlusJakartaSans_700Bold',
            '--tab-bar-accent': theme.accentText,
          } as React.CSSProperties
        }
        items={items.map((it) => ({
          value: it.key,
          label: it.label,
          icon: (
            <span style={{ position: 'relative', display: 'grid', placeItems: 'center' }}>
              {it.icon}
              {it.badge != null && (
                <span
                  style={{
                    position: 'absolute',
                    top: -2,
                    right: -7,
                    minWidth: 16,
                    padding: '0 4px',
                    borderRadius: 8,
                    background: it.isSos ? palette.sos : palette.brandStrong,
                    color: '#fff',
                    fontSize: 9,
                    lineHeight: '16px',
                    textAlign: 'center',
                  }}
                >
                  {it.badge}
                </span>
              )}
            </span>
          ),
        }))}
      />
      {/* The kit hides icons from screen readers, so counts are announced here. */}
      <span role="status" className="sr-only">
        {items
          .filter((it) => it.badge != null)
          .map((it) => `${it.label}: ${it.badge} new`)
          .join(', ')}
      </span>
    </>
  );
}
