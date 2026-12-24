"use client";

import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { useGlassReady } from "@/lib/glassReady";
import { GlassLayer } from "./liquid-glass/glass-layer";

/** Brand colours for the glass. `clear` bends the page behind it (over photos and
 * in the header); `quiet` is the secondary button on plain sections. */
const TONES = {
  brand: "bg-[#E11D48] text-white",
  sos: "bg-[#D13C08] text-white",
  quiet: "border border-[var(--divider)] bg-[var(--chip-solid)] text-ink",
  clear:
    "border border-[var(--glass-border)] bg-[var(--glass-bg)] text-ink data-[glass-tone=dark]:text-white data-[glass-tone=light]:text-[#1C1418]",
} as const;

/** The kit's own button heights: 40, 48 and 64px. */
const SIZES = {
  md: "h-10 gap-2 px-5 text-sm [&_svg]:size-4",
  lg: "h-12 gap-2 px-6 text-[15px] [&_svg]:size-[18px]",
  xl: "h-16 gap-2.5 px-8 text-lg [&_svg]:size-5",
  icon: "h-10 w-10 [&_svg]:size-4",
} as const;

interface GlassLook {
  tone?: keyof typeof TONES;
  size?: keyof typeof SIZES;
}

const look = (tone: keyof typeof TONES, size: keyof typeof SIZES, className: string) =>
  `inline-flex shrink-0 cursor-pointer select-none items-center justify-center whitespace-nowrap rounded-full font-bold [&_svg]:shrink-0 ${SIZES[size]} ${TONES[tone]} ${className}`;

/** The glass itself. Must be the first child of an element with `data-glass-host`. */
function Glass({ tone }: { tone: keyof typeof TONES }) {
  const ready = useGlassReady();
  if (!ready) return null;
  if (tone === "clear") return <GlassLayer material="clear" surface="liquid" tint={0.2} blur={2} />;
  return <GlassLayer material="tinted" surface="liquid" />;
}

/** A link that looks like a glass button. */
export function GlassCta({
  href,
  tone = "brand",
  size = "lg",
  icon,
  className = "",
  children,
  onClick,
}: GlassLook & {
  href: string;
  icon?: ReactNode;
  className?: string;
  children: ReactNode;
  onClick?: () => void;
}) {
  const props = { href, onClick, className: look(tone, size, className), "data-glass-host": "" };
  const content = (
    <>
      <Glass tone={tone} />
      {children}
      {icon}
    </>
  );
  // The app is a separate build, so only the home page link is a site route.
  return href === "/" ? <Link {...props}>{content}</Link> : <a {...props}>{content}</a>;
}

/** A glass <button>. */
export function GlassAction({
  tone = "brand",
  size = "lg",
  className = "",
  children,
  type = "button",
  ...rest
}: GlassLook & ComponentProps<"button">) {
  return (
    <button type={type} data-glass-host="" className={look(tone, size, className)} {...rest}>
      <Glass tone={tone} />
      {children}
    </button>
  );
}
