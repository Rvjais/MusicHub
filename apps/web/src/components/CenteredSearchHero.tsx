"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import {
  ARTIST_CATEGORIES,
  PUNJAB_CITIES,
  formatINR,
  type ArtistListing,
} from "@showwale/shared";
import {
  ArrowUpRight,
  BadgeCheck,
  Clapperboard,
  Disc3,
  MapPin,
  Radio,
  Search,
  X,
  Zap,
} from "lucide-react";
import { AudioBars } from "@/components/AudioBars";

interface CenteredSearchHeroProps {
  artists: ArtistListing[];
  appBaseUrl: string;
}

const QUICK_FILTERS = [
  "Ludhiana",
  "Chandigarh DJ",
  "Sufi",
  "Dhol",
  "Bhangra",
  "Comedy",
] as const;

function getArtistThumb(artist: ArtistListing): string {
  const firstImage = artist.media_urls?.find((m) => m.type === "image")?.url;
  const firstThumb = artist.media_urls?.find((m) => Boolean(m.thumbnail_url))
    ?.thumbnail_url;
  return (
    firstImage ||
    firstThumb ||
    artist.profile?.avatar_url ||
    "https://images.unsplash.com/photo-1516280440614-37939bbacd81?w=400"
  );
}

export function CenteredSearchHero({
  artists,
  appBaseUrl,
}: CenteredSearchHeroProps) {
  const [query, setQuery] = useState("");
  const [selectedCity, setSelectedCity] = useState("All");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [hasInteracted, setHasInteracted] = useState(false);

  const cleanBase = appBaseUrl.replace(/\/$/, "");

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    return artists.filter((artist) => {
      const catOk =
        selectedCategory === "All" || artist.category === selectedCategory;
      const cityOk =
        selectedCity === "All" ||
        artist.profile?.city === selectedCity ||
        artist.cities_covered?.includes(selectedCity);
      if (!catOk || !cityOk) return false;
      if (!q) return true;

      const haystack = [
        artist.stage_name,
        artist.category,
        artist.bio,
        artist.profile?.city,
        ...(artist.cities_covered || []),
        ...(artist.event_types || []),
      ]
        .join(" ")
        .toLowerCase();

      return q
        .split(/\s+/)
        .filter(Boolean)
        .every((token) => haystack.includes(token));
    });
  }, [artists, query, selectedCity, selectedCategory]);

  const showResults =
    hasInteracted ||
    query.trim().length > 0 ||
    selectedCity !== "All" ||
    selectedCategory !== "All";

  const appSearchHref = useMemo(() => {
    const searchParams = new URLSearchParams();
    if (query.trim()) searchParams.set("q", query.trim());
    if (selectedCity !== "All") searchParams.set("city", selectedCity);
    if (selectedCategory !== "All") {
      searchParams.set("category", selectedCategory);
    }
    const qs = searchParams.toString();
    return qs ? `${cleanBase}/manager?${qs}` : cleanBase;
  }, [cleanBase, query, selectedCity, selectedCategory]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setHasInteracted(true);
  };

  return (
    <section className="relative flex min-h-[84vh] flex-col items-center justify-center overflow-hidden bg-[#F5F7FA] bg-concert-grid px-4 py-16 sm:px-6">
      {/* Subtle Clean Gradient Glow */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 50% 25%, rgba(27, 94, 255, 0.08), transparent 62%)",
        }}
      />

      <div className="relative z-10 mx-auto flex w-full max-w-3xl flex-col items-center text-center">
        {/* Clean Pill Badge */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#C7D7FE] bg-[#EEF4FF] px-4 py-1.5"
        >
          <Disc3 className="h-4 w-4 text-[#1B5EFF] animate-spin-slow" />
          <span className="text-xs font-bold text-[#1B5EFF]">
            Punjab Live Sound · 430+ Verified Artists
          </span>
        </motion.div>

        {/* Clean Display Hero Headline */}
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.45 }}
          className="flex flex-col items-center"
        >
          <Image
            src="/brand-logo.png"
            alt="ShowWale Logo"
            width={68}
            height={68}
            className="mb-4 h-16 w-16 rounded-2xl object-cover shadow-md border border-[#E2E8F0]"
          />

          <div className="mb-3 flex items-center gap-3">
            <AudioBars bars={10} heightClass="h-5" colorClass="bg-[#1B5EFF]" />
            <span className="rounded-full bg-white border border-[#E2E8F0] px-3 py-0.5 text-[11px] font-bold text-[#0F172A] shadow-xs">
              Live Booking & Reels
            </span>
            <AudioBars bars={10} heightClass="h-5" colorClass="bg-[#1B5EFF]" />
          </div>

          <h1 className="font-display text-4xl font-extrabold tracking-tight text-[#0F172A] sm:text-6xl lg:text-7xl leading-[1.05]">
            Show<span className="text-[#1B5EFF]">Wale</span>
          </h1>

          <p className="mt-4 max-w-xl text-sm text-[#64748B] sm:text-base leading-relaxed">
            Search verified Punjab Singers, DJs, Live Bands & Dhol squads.
            Watch vertical stage Reels and book or broadcast 90-second SOS rescue
            directly in the app.
          </p>
        </motion.div>

        {/* Google-Style Centered White Search Pill */}
        <motion.form
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.08 }}
          onSubmit={handleSubmit}
          className="mt-8 w-full max-w-2xl"
        >
          <div className="flex items-center gap-2 rounded-full border border-[#CBD5E1] bg-white p-1.5 pl-5 shadow-[0_18px_45px_-15px_rgba(15,23,42,0.12)] transition-all duration-200 focus-within:border-[#1B5EFF] focus-within:ring-4 focus-within:ring-[#1B5EFF]/15">
            <Search className="h-5 w-5 shrink-0 text-[#1B5EFF]" />

            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setHasInteracted(true);
              }}
              placeholder="Search singers, DJs, dhol squads, Ludhiana, Chandigarh..."
              aria-label="Search Punjab artists"
              className="w-full bg-transparent py-2.5 text-sm sm:text-base font-medium text-[#0F172A] placeholder-[#94A3B8] outline-none"
            />

            {query.length > 0 && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => {
                  setQuery("");
                  setSelectedCategory("All");
                  setSelectedCity("All");
                }}
                className="rounded-full p-1.5 text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0F172A] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            )}

            <div className="hidden items-center gap-1.5 border-l border-[#E2E8F0] pl-3 sm:flex">
              <MapPin className="h-3.5 w-3.5 text-[#1B5EFF]" />
              <select
                aria-label="Select Punjab city"
                value={selectedCity}
                onChange={(e) => {
                  setSelectedCity(e.target.value);
                  setHasInteracted(true);
                }}
                className="bg-transparent pr-1 text-xs font-bold text-[#0F172A] outline-none cursor-pointer"
              >
                <option value="All">All Punjab</option>
                {PUNJAB_CITIES.slice(0, 7).map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              className="shrink-0 rounded-full bg-[#1B5EFF] px-6 py-2.5 text-xs font-bold text-white transition hover:bg-[#1448D4] cursor-pointer"
            >
              Search
            </button>
          </div>
        </motion.form>

        {/* Primary Redirect Actions Below Search */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.14 }}
          className="mt-6 flex flex-wrap items-center justify-center gap-3"
        >
          <motion.a
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            href={appSearchHref}
            className="inline-flex items-center gap-2 rounded-full bg-[#1B5EFF] px-7 py-3.5 text-xs sm:text-sm font-bold text-white shadow-md transition hover:bg-[#1448D4]"
          >
            Open Web App
            <ArrowUpRight className="h-4 w-4" />
          </motion.a>

          <motion.a
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            href={`${cleanBase}/manager/reels`}
            className="inline-flex items-center gap-2 rounded-full bg-[#0F172A] px-6 py-3.5 text-xs sm:text-sm font-bold text-white transition hover:bg-[#1E293B]"
          >
            <Clapperboard className="h-4 w-4" />
            Watch Reels
          </motion.a>

          <motion.a
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            href={`${cleanBase}/manager/sos`}
            className="inline-flex items-center gap-2 rounded-full border border-[#FECACA] bg-[#FEF2F2] px-6 py-3.5 text-xs sm:text-sm font-bold text-[#DC2626] transition hover:bg-[#EF4444] hover:text-white"
          >
            <Zap className="h-4 w-4" />
            Urgent SOS
          </motion.a>
        </motion.div>

        {/* Quick Search Chips */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.45, delay: 0.2 }}
          className="mt-6 flex flex-wrap items-center justify-center gap-2"
        >
          <span className="text-xs font-semibold text-[#64748B]">
            Popular searches:
          </span>
          {QUICK_FILTERS.map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => {
                setQuery(chip);
                setHasInteracted(true);
              }}
              className="rounded-full border border-[#E2E8F0] bg-white px-3.5 py-1 text-xs font-semibold text-[#475569] transition hover:border-[#1B5EFF] hover:text-[#1B5EFF] cursor-pointer"
            >
              {chip}
            </button>
          ))}
        </motion.div>

        {/* Clean White Instant Results Drawer */}
        <AnimatePresence>
          {showResults && (
            <motion.div
              initial={{ opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
              transition={{ duration: 0.22 }}
              className="mt-7 w-full max-w-2xl rounded-3xl border border-[#E5EAF2] bg-white p-4 text-left shadow-xl"
            >
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[#E5EAF2] pb-3">
                <div className="flex flex-wrap gap-1.5">
                  {["All", ...ARTIST_CATEGORIES].map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSelectedCategory(cat)}
                      className={`rounded-full px-3 py-1 text-xs font-bold transition cursor-pointer ${
                        selectedCategory === cat
                          ? "bg-[#1B5EFF] text-white"
                          : "bg-[#F1F5F9] text-[#475569] hover:text-[#0F172A]"
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
                <span className="text-xs font-bold text-[#1B5EFF]">
                  {matches.length} found
                </span>
              </div>

              {matches.length === 0 ? (
                <div className="py-8 text-center">
                  <p className="text-sm font-bold text-[#0F172A]">
                    No artists matching “{query}”
                  </p>
                  <p className="mt-1 text-xs text-[#64748B]">
                    Open the full ShowWale Web App to browse Reels or broadcast an
                    Urgent SOS request.
                  </p>
                </div>
              ) : (
                <div className="max-h-80 space-y-2 overflow-y-auto pr-1">
                  {matches.map((artist) => {
                    const thumb = getArtistThumb(artist);
                    return (
                      <motion.a
                        whileHover={{ x: 3 }}
                        key={artist.id}
                        href={`${cleanBase}/artist/${artist.artist_id}`}
                        className="group flex items-center justify-between gap-3 rounded-2xl border border-[#E5EAF2] bg-[#F8FAFC] p-3 transition hover:border-[#1B5EFF] hover:bg-white"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={thumb}
                            alt={artist.stage_name}
                            className="h-12 w-12 shrink-0 rounded-xl object-cover"
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <p className="truncate text-sm font-bold text-[#0F172A]">
                                {artist.stage_name}
                              </p>
                              {artist.is_verified && (
                                <BadgeCheck className="h-4 w-4 shrink-0 text-[#1B5EFF]" />
                              )}
                              {artist.is_sos_available && (
                                <Radio className="h-3.5 w-3.5 shrink-0 text-[#EF4444]" />
                              )}
                            </div>
                            <p className="truncate text-xs text-[#64748B]">
                              {artist.category} ·{" "}
                              {artist.profile?.city || artist.cities_covered?.[0]}
                            </p>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-3">
                          <p className="text-xs font-bold text-[#0F172A]">
                            {formatINR(artist.base_charge)}
                          </p>
                          <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#1B5EFF] text-white transition group-hover:bg-[#0F172A]">
                            <ArrowUpRight className="h-4 w-4" />
                          </span>
                        </div>
                      </motion.a>
                    );
                  })}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
