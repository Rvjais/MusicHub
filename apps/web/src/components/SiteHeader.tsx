"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { NAV_LINKS } from "@/lib/site";
import { MobileMenu } from "./MobileMenu";
import { ThemeToggle } from "./ThemeToggle";

/** Clear over the home hero photo, frosted once the page scrolls. */
export function SiteHeader({
  appUrl,
  artistSignupUrl,
}: {
  appUrl: string;
  artistSignupUrl: string;
}) {
  const isHome = usePathname() === "/";
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const clear = isHome && !scrolled;

  return (
    <header
      className={`${isHome ? "fixed" : "sticky"} inset-x-0 top-0 z-50 border-b transition-colors duration-300 ${
        clear ? "on-dark border-transparent" : "glass-nav border-[var(--divider)]"
      }`}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex shrink-0 items-center gap-2.5">
          <Image
            src="/brand-logo.png"
            alt=""
            width={36}
            height={36}
            className="h-9 w-9 rounded-xl object-cover"
          />
          <span className="translate-y-[0.12em] whitespace-nowrap font-display text-2xl font-extrabold leading-none tracking-tight text-ink">
            MehfilAdda
          </span>
        </Link>

        <nav
          aria-label="Main"
          className="hidden items-center gap-7 whitespace-nowrap text-sm font-semibold text-ink-soft lg:flex"
        >
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="py-3 transition-colors hover:text-accent"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          <ThemeToggle />
          <a
            href={appUrl}
            className="hidden whitespace-nowrap rounded-full bg-[#E11D48] px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-[#BE123C] sm:inline-flex"
          >
            Open the app
          </a>
          <MobileMenu
            links={NAV_LINKS}
            appUrl={appUrl}
            artistSignupUrl={artistSignupUrl}
          />
        </div>
      </div>
    </header>
  );
}
