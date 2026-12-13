"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  ARTIST_CATEGORIES,
  PUNJAB_CITIES,
  formatINR,
  type ArtistListing,
} from "@showwale/shared";
import {
  ArrowUpRight,
  BadgeCheck,
  Film,
  MapPin,
  Star,
} from "lucide-react";

interface FeaturedArtistsSectionProps {
  artists: ArtistListing[];
  appBaseUrl: string;
}

function getArtistCover(artist: ArtistListing): string {
  const firstImage = artist.media_urls?.find((m) => m.type === "image")?.url;
  const firstThumb = artist.media_urls?.find((m) => Boolean(m.thumbnail_url))
    ?.thumbnail_url;
  return (
    firstImage ||
    firstThumb ||
    artist.profile?.avatar_url ||
    "https://images.unsplash.com/photo-1516280440614-37939bbacd81?w=900"
  );
}

export function FeaturedArtistsSection({
  artists,
  appBaseUrl,
}: FeaturedArtistsSectionProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [selectedCity, setSelectedCity] = useState<string>("All");

  const filtered = useMemo(() => {
    return artists.filter((artist) => {
      const catMatch =
        selectedCategory === "All" || artist.category === selectedCategory;
      const cityMatch =
        selectedCity === "All" ||
        artist.profile?.city === selectedCity ||
        artist.cities_covered?.includes(selectedCity);
      return catMatch && cityMatch;
    });
  }, [artists, selectedCategory, selectedCity]);

  const cleanBase = appBaseUrl.replace(/\/$/, "");

  return (
    <section
      id="featured-artists"
      className="relative bg-white py-20 sm:py-24 border-b border-[#E5EAF2]"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.4 }}
          className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between"
        >
          <div>
            <p className="text-xs font-bold text-[#1B5EFF]">
              Verified Punjab Lineup
            </p>
            <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-[#0F172A] sm:text-4xl">
              Discover & Book Artists
            </h2>
          </div>

          <div className="flex flex-wrap gap-2.5 self-start">
            <a
              href={`${cleanBase}/manager/reels`}
              className="inline-flex items-center gap-2 rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-5 py-2.5 text-xs font-bold text-[#0F172A] transition hover:border-[#1B5EFF] hover:text-[#1B5EFF]"
            >
              <Film className="h-3.5 w-3.5 text-[#1B5EFF]" />
              Play Stage Reels
            </a>
            <a
              href={cleanBase}
              className="inline-flex items-center gap-2 rounded-full bg-[#1B5EFF] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-[#1448D4]"
            >
              Open Full App
              <ArrowUpRight className="h-4 w-4" />
            </a>
          </div>
        </motion.div>

        {/* Genre Filter Pills + City Select */}
        <div className="mt-8 flex flex-col gap-4 border-y border-[#E5EAF2] py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-1.5">
            {["All", ...ARTIST_CATEGORIES].map((category) => {
              const active = selectedCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => setSelectedCategory(category)}
                  className="relative rounded-full px-4 py-2 text-xs font-bold transition cursor-pointer"
                >
                  {active && (
                    <motion.span
                      layoutId="activeGenrePill"
                      transition={{ type: "spring", stiffness: 380, damping: 30 }}
                      className="absolute inset-0 rounded-full bg-[#1B5EFF]"
                    />
                  )}
                  <span
                    className={`relative z-10 ${
                      active ? "text-white" : "text-[#64748B] hover:text-[#0F172A]"
                    }`}
                  >
                    {category}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2 shrink-0">
            <MapPin className="h-3.5 w-3.5 text-[#1B5EFF]" />
            <select
              aria-label="Filter artists by Punjab city"
              value={selectedCity}
              onChange={(e) => setSelectedCity(e.target.value)}
              className="bg-transparent text-xs font-bold text-[#0F172A] outline-none cursor-pointer"
            >
              <option value="All">All Punjab</option>
              {PUNJAB_CITIES.slice(0, 7).map((city) => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Clean White Cards Grid */}
        {filtered.length === 0 ? (
          <div className="mt-10 rounded-3xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-14 text-center">
            <p className="font-display text-lg font-bold text-[#0F172A]">
              No artists match these filters
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory("All");
                setSelectedCity("All");
              }}
              className="mt-4 rounded-full bg-[#1B5EFF] px-6 py-2.5 text-xs font-bold text-white cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((artist, idx) => {
              const coverUrl = getArtistCover(artist);
              const reelCount = (artist.media_urls || []).filter(
                (m) => m.type === "video"
              ).length;

              return (
                <motion.article
                  key={artist.id}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ duration: 0.35, delay: (idx % 3) * 0.06 }}
                  whileHover={{ y: -4 }}
                  className="group flex flex-col overflow-hidden rounded-3xl border border-[#E5EAF2] bg-white shadow-sm transition-all hover:border-[#1B5EFF] hover:shadow-lg"
                >
                  <div className="relative h-64 overflow-hidden bg-[#EEF3F8]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={coverUrl}
                      alt={artist.stage_name}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />

                    {/* Clean Pills Overlay */}
                    <div className="absolute left-3.5 top-3.5 right-3.5 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        {artist.is_sos_available && (
                          <span className="rounded-full bg-[#EF4444] px-2.5 py-1 text-[11px] font-bold text-white">
                            SOS Ready
                          </span>
                        )}
                        {reelCount > 0 && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-black/65 px-2.5 py-1 text-[11px] font-semibold text-white">
                            <Film className="h-3 w-3" />
                            {reelCount} {reelCount === 1 ? "Reel" : "Reels"}
                          </span>
                        )}
                      </div>

                      <span className="inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-xs font-bold text-[#0F172A] shadow-xs">
                        <Star className="h-3.5 w-3.5 fill-[#F59E0B] text-[#F59E0B]" />
                        {Number(artist.rating_avg).toFixed(1)}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex items-center gap-2">
                      <h3 className="font-display text-lg font-extrabold text-[#0F172A] truncate">
                        {artist.stage_name}
                      </h3>
                      {artist.is_verified && (
                        <BadgeCheck className="h-4.5 w-4.5 text-[#1B5EFF] shrink-0" />
                      )}
                    </div>
                    <p className="mt-0.5 text-xs font-semibold text-[#1B5EFF]">
                      {artist.category} ·{" "}
                      <span className="text-[#64748B] font-normal">
                        {artist.profile?.city || artist.cities_covered?.[0]} ·{" "}
                        {artist.experience_years} yrs exp
                      </span>
                    </p>

                    <p className="mt-3 line-clamp-2 text-xs text-[#64748B] leading-relaxed">
                      {artist.bio}
                    </p>

                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {artist.event_types.slice(0, 3).map((ev) => (
                        <span
                          key={ev}
                          className="rounded-full bg-[#F1F5F9] px-2.5 py-1 text-[11px] font-semibold text-[#475569]"
                        >
                          {ev}
                        </span>
                      ))}
                    </div>

                    <div className="mt-auto flex items-center justify-between border-t border-[#E5EAF2] pt-4 mt-5">
                      <div>
                        <p className="text-[11px] font-medium text-[#64748B]">
                          Starting fee
                        </p>
                        <p className="font-display text-lg font-extrabold text-[#0F172A]">
                          {formatINR(artist.base_charge)}
                        </p>
                      </div>
                      <a
                        href={`${cleanBase}/artist/${artist.artist_id}`}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#1B5EFF] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#1448D4]"
                      >
                        View Profile
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </a>
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
