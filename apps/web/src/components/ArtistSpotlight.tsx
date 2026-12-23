import { ArrowUpRight, BadgeCheck, MapPin, Star } from "lucide-react";
import type { ArtistListing } from "@showwale/shared";
import { FallbackImage } from "./FallbackImage";

const DEFAULT_COVER =
  "https://images.unsplash.com/photo-1516280440614-37939bbacd81?w=900";

/** Every usable picture for an artist, best first. The card falls through
 * them when a link is dead. */
function getArtistCovers(artist: ArtistListing): string[] {
  const media = artist.media_urls ?? [];
  const candidates = [
    ...media.filter((m) => m.type === "image").map((m) => m.url),
    ...media.map((m) => m.thumbnail_url),
    artist.profile?.avatar_url,
    DEFAULT_COVER,
  ];
  return [...new Set(candidates.filter((u): u is string => Boolean(u)))];
}

/**
 * A small taste of the roster — deliberately only a few acts. The full,
 * searchable roster (and all booking) lives in the app.
 */
export function ArtistSpotlight({
  artists,
  appUrl,
  sample,
}: {
  artists: ArtistListing[];
  appUrl: string;
  /** True when these are example profiles rather than live ones. */
  sample: boolean;
}) {
  const picks = artists.slice(0, 3);
  // A half-empty row looks broken, so wait until there are three to show.
  if (picks.length < 3) return null;

  return (
    <section id="artists" className="relative z-20 py-16 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-end">
          <div className="max-w-xl">
            <h2 className="font-display text-4xl font-extrabold leading-none tracking-tight text-ink sm:text-6xl">
              {sample ? "What a profile looks like" : "On MehfilAdda now"}
            </h2>
            <p className="mt-4 text-base leading-relaxed text-muted">
              {sample
                ? "Three sample profiles. Real ones, with Reels, packages and dates, are in the app."
                : "Three acts to start with. Everyone else, with Reels, packages and dates, is in the app."}
            </p>
          </div>
          <a
            href={appUrl}
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-[var(--divider)] bg-[var(--chip)] px-6 py-3.5 text-sm font-bold text-ink transition hover:border-[#E11D48] hover:text-accent"
          >
            See all artists
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
        </div>

        {/* Phones/tablets: a swipeable row (next card peeks in). Desktop: 3-up grid. */}
        <div className="-mx-4 mt-8 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-4 px-4 pb-4 [scrollbar-width:none] sm:-mx-6 sm:mt-10 sm:scroll-px-6 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-3 lg:gap-6 lg:overflow-visible lg:px-0 lg:pb-0 [&::-webkit-scrollbar]:hidden">
          {picks.map((artist) => (
            <article
              key={artist.id}
              className="glass shadow-glass group w-[82%] max-w-[360px] shrink-0 snap-start overflow-hidden rounded-3xl sm:w-[46%] lg:w-auto lg:max-w-none"
            >
              <div className="relative h-64 overflow-hidden sm:h-72">
                <FallbackImage
                  sources={getArtistCovers(artist)}
                  alt={artist.stage_name}
                  className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#100B0D]/85 via-transparent to-transparent" />
                <span className="absolute left-4 top-4 rounded-full bg-white/95 px-3 py-1 text-xs font-bold text-[#1C1418]">
                  {artist.category}
                </span>
                <div className="absolute inset-x-4 bottom-4">
                  <h3 className="flex min-w-0 items-center gap-1.5 font-display text-xl font-extrabold text-white">
                    <span className="truncate">{artist.stage_name}</span>
                    {artist.is_verified && (
                      <BadgeCheck className="h-4.5 w-4.5 shrink-0 text-[#FCB404]" />
                    )}
                  </h3>
                  <p className="mt-1 flex items-center gap-3 text-xs font-semibold text-white/80">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" />
                      {artist.profile?.city ?? artist.cities_covered?.[0] ?? "Punjab"}
                    </span>
                    {/* New profiles start with a default score; only show earned ones */}
                    {artist.review_count > 0 && (
                      <span className="inline-flex items-center gap-1">
                        <Star className="h-3.5 w-3.5 fill-[#FCB404] text-[#FCB404]" />
                        {Number(artist.rating_avg).toFixed(1)}
                      </span>
                    )}
                  </p>
                </div>
              </div>
              <p className="line-clamp-3 p-5 text-sm leading-relaxed text-ink-soft">
                {artist.bio}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
