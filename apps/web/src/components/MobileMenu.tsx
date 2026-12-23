"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Menu, X } from "lucide-react";

interface MobileMenuProps {
  links: { href: string; label: string }[];
  appUrl: string;
  artistSignupUrl: string;
}

/** Hamburger + drop-down panel for screens narrower than `lg`, where the
 * header's inline nav links are hidden. Closes on link tap, Escape, or a tap
 * outside the panel. */
export function MobileMenu({ links, appUrl, artistSignupUrl }: MobileMenuProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const onPointer = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [open]);

  const close = () => setOpen(false);

  return (
    <div ref={rootRef} className="lg:hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="mobile-menu-panel"
        aria-label={open ? "Close menu" : "Open menu"}
        className="glass inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-ink transition hover:text-accent"
      >
        {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </button>

      {/* Solid, not glass: the header already has a backdrop blur, and a blur
          nested inside it can't see the page, so the page would show through. */}
      {open && (
        <div
          id="mobile-menu-panel"
          className="shadow-glass absolute inset-x-3 top-[calc(100%+0.5rem)] rounded-3xl border border-[var(--divider)] bg-[var(--page)] p-3 sm:left-auto sm:right-6 sm:w-80"
        >
          <nav aria-label="Sections" className="flex flex-col">
            {links.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={close}
                className="rounded-2xl px-4 py-3.5 text-sm font-bold text-ink transition hover:bg-[var(--chip)] hover:text-accent"
              >
                {link.label}
              </a>
            ))}
          </nav>
          <div className="mt-2 grid gap-2 border-t border-[var(--divider)] pt-3">
            <a
              href={artistSignupUrl}
              onClick={close}
              className="flex items-center justify-center rounded-full border border-[var(--divider)] bg-[var(--chip)] px-5 py-3 text-sm font-bold text-ink transition hover:border-[#E11D48] hover:text-accent"
            >
              For Artists — get listed
            </a>
            <a
              href={appUrl}
              onClick={close}
              className="flex items-center justify-center gap-1.5 rounded-full bg-[#E11D48] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#BE123C]"
            >
              Open Web App
              <ArrowUpRight className="h-4 w-4" />
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
