"use client";

import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { useGlassReady } from "@/lib/glassReady";
import { GlassLayer } from "./liquid-glass/glass-layer";

/** Brand colours for the glass. `clear` is see-through and painted with CSS: the
 * kit redraws the page behind clear glass during a scroll, which stutters.
 * `quiet` is the secondary button on plain sections. */
const TONES = {
  brand: "bg-[#E11D48] text-white",
  sos: "bg-[#D13C08] text-white",
  quiet: "border border-[var(--divider)] bg-[var(--chip-solid)] text-ink",
  clear:
    "glass-clear text-ink transition-transform duration-200 hover:scale-[1.04] active:scale-[0.97] motion-reduce:transform-none",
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
function Glass() {
  const ready = useGlassReady();
  if (!ready) return null;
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
  const props = { href, onClick, className: look(tone, size, className), "data-glass-host": tone === "clear" ? undefined : "" };
  const content = (
    <>
      {tone !== "clear" && <Glass />}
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
    <button type={type} data-glass-host={tone === "clear" ? undefined : ""} className={look(tone, size, className)} {...rest}>
      {tone !== "clear" && <Glass />}
      {children}
    </button>
  );
}
