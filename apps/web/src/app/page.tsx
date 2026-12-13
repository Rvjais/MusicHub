import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { CenteredSearchHero } from "@/components/CenteredSearchHero";
import { FeaturedArtistsSection } from "@/components/FeaturedArtistsSection";
import { LiveStageMonitor } from "@/components/LiveStageMonitor";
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

export const dynamic = "force-dynamic";

export default async function MarketingLandingPage() {
  const { artists } = await getFeaturedArtists();
  const appUrl = getAppLaunchUrl("/");
  const reelsUrl = getAppLaunchUrl("/manager/reels");
  const artistSignupUrl = getAppLaunchUrl("/register?role=artist");

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F7FA] text-[#0F172A]">
      {/* Clean Top Navigation */}
      <header className="sticky top-0 z-50 border-b border-[#E5EAF2] bg-white/90 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-7">
            <a href="#" className="flex items-center gap-2.5">
              <Image
                src="/brand-logo.png"
                alt="ShowWale"
                width={34}
                height={34}
                className="h-8.5 w-8.5 rounded-xl object-cover shadow-xs"
              />
              <span className="font-display text-lg font-extrabold tracking-tight text-[#0F172A]">
                Show<span className="text-[#1B5EFF]">Wale</span>
              </span>
            </a>

            <nav className="hidden items-center gap-6 text-xs font-bold text-[#64748B] sm:flex">
              <a
                href="#featured-artists"
                className="hover:text-[#1B5EFF] transition"
              >
                Artists
              </a>
              <a href={reelsUrl} className="hover:text-[#1B5EFF] transition">
                Reels Feed
              </a>
              <a href="#sos-board" className="hover:text-[#1B5EFF] transition">
                SOS Rescue
              </a>
            </nav>
          </div>

          <div className="flex items-center gap-2.5">
            <a
              href={artistSignupUrl}
              className="hidden rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2 text-xs font-bold text-[#0F172A] transition hover:border-[#1B5EFF] hover:text-[#1B5EFF] sm:inline-flex"
            >
              For Artists
            </a>
            <a
              href={appUrl}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#1B5EFF] px-5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#1448D4]"
            >
              Open Web App
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </header>

      {/* Centered Search Engine Hero */}
      <CenteredSearchHero artists={artists} appBaseUrl={appUrl} />

      {/* Cobalt Marquee Strip */}
      <div className="overflow-hidden border-y border-[#1246CC] bg-[#1B5EFF] py-3 text-white">
        <div className="flex w-max animate-marquee items-center gap-8 whitespace-nowrap text-xs font-bold tracking-wide">
          {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, i) => (
            <span key={`${item}-${i}`} className="inline-flex items-center gap-4">
              <span>{item}</span>
              <span className="text-white/45">•</span>
            </span>
          ))}
        </div>
      </div>

      {/* Featured Roster Grid */}
      <FeaturedArtistsSection artists={artists} appBaseUrl={appUrl} />

      {/* Live SOS Dispatch Monitor */}
      <LiveStageMonitor appBaseUrl={appUrl} />

      {/* Clean Footer */}
      <footer className="border-t border-[#E5EAF2] bg-white py-12">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 px-4 text-center sm:flex-row sm:px-6 sm:text-left lg:px-8">
          <div>
            <div className="flex items-center justify-center gap-2.5 sm:justify-start">
              <Image
                src="/brand-logo.png"
                alt="ShowWale"
                width={30}
                height={30}
                className="h-7.5 w-7.5 rounded-lg object-cover"
              />
              <p className="font-display text-lg font-extrabold text-[#0F172A]">
                Show<span className="text-[#1B5EFF]">Wale</span>
              </p>
            </div>
            <p className="mt-1.5 text-xs font-medium text-[#64748B]">
              Ludhiana · Chandigarh · Amritsar · Jalandhar · Patiala
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <a
              href={reelsUrl}
              className="rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-5 py-2.5 text-xs font-bold text-[#0F172A] hover:border-[#1B5EFF] hover:text-[#1B5EFF] transition"
            >
              Watch Stage Reels
            </a>
            <a
              href={artistSignupUrl}
              className="rounded-full border border-[#E2E8F0] bg-white px-5 py-2.5 text-xs font-bold text-[#0F172A] hover:border-[#1B5EFF] hover:text-[#1B5EFF] transition"
            >
              Artist Onboarding
            </a>
            <a
              href={appUrl}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#1B5EFF] px-6 py-2.5 text-xs font-bold text-white transition hover:bg-[#1448D4]"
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
