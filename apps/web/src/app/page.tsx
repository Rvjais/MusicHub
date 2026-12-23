import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { ArtistSpotlight } from "@/components/ArtistSpotlight";
import { LiveStageMonitor } from "@/components/LiveStageMonitor";
import { MobileMenu } from "@/components/MobileMenu";
import { StageCanvas } from "@/components/StageCanvas";
import {
  Faq,
  HowItWorks,
  StageFeatures,
  StageHero,
} from "@/components/StageShowcase";
import { SocialLinks } from "@/components/SocialLinks";
import { Sparkle } from "@/components/Sparkle";
import { ThemeToggle } from "@/components/ThemeToggle";
import { getAppLaunchUrl, getFeaturedArtists } from "@/lib/artists";

const MARQUEE_ITEMS = [
  "Ludhiana Sangeet Booking",
  "Chandigarh Club DJs",
  "Amritsar Sufi Ensembles",
  "Jalandhar Baraat Dhol",
  "Patiala Bhangra Troupes",
  "Vertical Stage Reels",
  "90s Urgent SOS Rescue",
];

const NAV_LINKS = [
  { href: "#stage", label: "The Stage" },
  { href: "#how", label: "How it works" },
  { href: "#artists", label: "Artists" },
  { href: "#sos-board", label: "SOS Rescue" },
];

export const dynamic = "force-dynamic";

export default async function MarketingLandingPage() {
  const { artists } = await getFeaturedArtists();
  const appUrl = getAppLaunchUrl("/");
  const reelsUrl = getAppLaunchUrl("/manager/reels");
  const artistSignupUrl = getAppLaunchUrl("/register?role=artist");

  return (
    <div className="relative min-h-screen flex flex-col text-ink">
      {/* Fixed 3D stage behind everything; models follow the page as you scroll */}
      <StageCanvas />

      {/* Glass Top Navigation */}
      <header className="glass-nav sticky top-0 z-50 border-b border-white/50">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-7">
            <a href="#" className="flex shrink-0 items-center gap-2.5">
              <Image
                src="/brand-logo.png"
                alt="MehfilAdda"
                width={34}
                height={34}
                className="h-8.5 w-8.5 rounded-xl object-cover shadow-xs"
              />
              <span className="whitespace-nowrap font-display text-lg font-extrabold tracking-tight text-ink">
                Mehfil<span className="text-accent">Adda</span>
              </span>
            </a>

            <nav className="hidden items-center gap-6 whitespace-nowrap text-xs font-bold text-muted lg:flex">
              {NAV_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  className="py-2 transition hover:text-accent"
                >
                  {link.label}
                </a>
              ))}
            </nav>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <ThemeToggle />
            <a
              href={artistSignupUrl}
              className="hidden whitespace-nowrap rounded-full border border-[var(--divider)] bg-[var(--chip)] px-4 py-2.5 text-xs font-bold text-ink transition hover:border-[#E11D48] hover:text-accent lg:inline-flex"
            >
              For Artists
            </a>
            <a
              href={appUrl}
              className="hidden items-center gap-1.5 whitespace-nowrap rounded-full bg-[#E11D48] px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#BE123C] sm:inline-flex"
            >
              Open Web App
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
            <MobileMenu
              links={NAV_LINKS}
              appUrl={appUrl}
              artistSignupUrl={artistSignupUrl}
            />
          </div>
        </div>
      </header>

      <main className="relative z-10">
        <StageHero appUrl={appUrl} />

        {/* Rose Marquee Strip */}
        <div className="overflow-hidden border-y border-[#BE123C] bg-[#E11D48]/90 py-3 text-white backdrop-blur">
          <div className="flex w-max animate-marquee items-center gap-8 whitespace-nowrap text-xs font-bold tracking-wide">
            {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, i) => (
              <span key={`${item}-${i}`} className="inline-flex items-center gap-4">
                <span>{item}</span>
                <span className="text-white/45">•</span>
              </span>
            ))}
          </div>
        </div>

        {/* One section per 3D instrument */}
        <StageFeatures appUrl={appUrl} />

        <HowItWorks />

        {/* Only a few artists — the full roster lives in the app */}
        <ArtistSpotlight artists={artists} appUrl={appUrl} />

        {/* Live SOS Dispatch Monitor */}
        <LiveStageMonitor appBaseUrl={appUrl} />

        {/* Artist call-to-action */}
        <section className="relative py-14 sm:py-20">
          <div className="mx-auto max-w-5xl px-4 sm:px-6">
            <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#FF4D6D] via-[#E11D48] to-[#BE123C] px-5 py-12 text-center text-white shadow-brand sm:px-14 sm:py-16">
              <div className="bg-concert-grid absolute inset-0 opacity-30" />
              <Sparkle className="absolute left-[9%] top-9 h-7 w-7 opacity-90" />
              <Sparkle className="absolute right-[11%] top-16 h-4 w-4 opacity-80" />
              <Sparkle className="absolute bottom-9 right-[17%] h-9 w-9 opacity-90" />
              <div className="relative">
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-white/75">
                  For performers
                </p>
                <h2 className="mx-auto mt-3 max-w-2xl font-display text-3xl font-extrabold tracking-tight sm:text-5xl">
                  Your stage is waiting. Get discovered.
                </h2>
                <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-white/85 sm:text-base">
                  Build a profile with your Reels and pricing, receive booking
                  requests from event managers, and pick up urgent SOS gigs
                  near you.
                </p>
                <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                  <a
                    href={artistSignupUrl}
                    className="inline-flex items-center gap-1.5 rounded-full bg-white px-7 py-3 text-sm font-bold text-[#BE123C] transition hover:bg-[#FFF0F3]"
                  >
                    Join as an artist
                    <ArrowUpRight className="h-4 w-4" />
                  </a>
                  <a
                    href={reelsUrl}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/40 px-7 py-3 text-sm font-bold text-white transition hover:bg-white/10"
                  >
                    Watch stage Reels
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>

        <Faq />
      </main>

      {/* Glass Footer */}
      <footer className="glass-strong relative z-10 border-t border-white/50 py-12">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 px-4 text-center sm:flex-row sm:px-6 sm:text-left lg:px-8">
          <div>
            <div className="flex items-center justify-center gap-2.5 sm:justify-start">
              <Image
                src="/brand-logo.png"
                alt="MehfilAdda"
                width={30}
                height={30}
                className="h-7.5 w-7.5 rounded-lg object-cover"
              />
              <p className="font-display text-lg font-extrabold text-ink">
                Mehfil<span className="text-accent">Adda</span>
              </p>
            </div>
            <p className="mt-1.5 text-xs font-medium text-muted">
              Ludhiana · Chandigarh · Amritsar · Jalandhar · Patiala
            </p>
            <SocialLinks className="mt-4 justify-center sm:justify-start" />
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <a
              href={reelsUrl}
              className="rounded-full border border-[var(--divider)] bg-[var(--chip)] px-5 py-3 text-xs font-bold text-ink hover:border-[#E11D48] hover:text-accent transition"
            >
              Watch Stage Reels
            </a>
            <a
              href={artistSignupUrl}
              className="rounded-full border border-[var(--divider)] bg-[var(--chip)] px-5 py-3 text-xs font-bold text-ink hover:border-[#E11D48] hover:text-accent transition"
            >
              Artist Onboarding
            </a>
            <a
              href={appUrl}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#E11D48] px-6 py-3 text-xs font-bold text-white transition hover:bg-[#BE123C]"
            >
              Open Web App
              <ArrowUpRight className="h-4 w-4" />
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
