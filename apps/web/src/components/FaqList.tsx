"use client";

import { useState } from "react";
import { useGlassReady } from "@/lib/glassReady";
import {
  GlassAccordion,
  GlassAccordionContent,
  GlassAccordionItem,
  GlassAccordionTrigger,
} from "./liquid-glass/glass-accordion";

/** In dark mode the kit tints with pure black; use the site's warm charcoal. */
const OPTICS = { dark: { tintColor: "#2A1D22", tint: 0.7, borderAlpha: 0.3 } };

/**
 * Questions as glass tiles. The server sends plain <details>, which work without
 * JavaScript; they become glass once it can draw, unless one is already open.
 */
export function FaqList({ items }: { items: { q: string; a: string }[] }) {
  const ready = useGlassReady();
  const [touched, setTouched] = useState(false);

  if (ready && !touched) {
    return (
      <GlassAccordion variant="tiles" hiddenUntilFound optics={OPTICS}>
        {items.map((item) => (
          <GlassAccordionItem key={item.q} value={item.q}>
            <GlassAccordionTrigger>{item.q}</GlassAccordionTrigger>
            <GlassAccordionContent>{item.a}</GlassAccordionContent>
          </GlassAccordionItem>
        ))}
      </GlassAccordion>
    );
  }

  return (
    <div className="glass divide-y divide-[var(--divider)] rounded-2xl px-6">
      {items.map((item) => (
        <details key={item.q} className="group" onToggle={() => setTouched(true)}>
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-2.5 text-base font-semibold text-ink [&::-webkit-details-marker]:hidden">
            {item.q}
            <span aria-hidden="true" className="text-xl leading-none text-accent transition-transform group-open:rotate-45">
              +
            </span>
          </summary>
          <p className="pb-2.5 text-base leading-relaxed text-ink-soft">{item.a}</p>
        </details>
      ))}
    </div>
  );
}
