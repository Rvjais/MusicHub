import { ArrowUpRight, BadgeCheck, MapPin, Star } from "lucide-react";
import type { ArtistListing } from "@showwale/shared";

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

/**
 * A small taste of the roster — deliberately only a few acts. The full,
 * searchable roster (and all booking) lives in the app.
 */
export function ArtistSpotlight({
  artists,
  appUrl,
}: {
  artists: ArtistListing[];
  appUrl: string;
}) {
  const picks = artists.slice(0, 3);
  if (picks.length === 0) return null;

  return (
    <section id="artists" className="relative py-24 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-end">
          <div className="max-w-xl">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-accent">
              A taste of the roster
            </p>
            <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
              Three acts from the Punjab roster.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted sm:text-base">
              This is only a preview. The full roster — with stage Reels,
              packages and live availability — opens inside the MehfilAdda app.
            </p>
          </div>
          <a
            href={appUrl}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[var(--divider)] bg-[var(--chip)] px-5 py-2.5 text-xs font-bold text-ink transition hover:border-[#E11D48] hover:text-accent"
          >
            See everyone in the app
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {picks.map((artist) => (
            <article
              key={artist.id}
              className="glass shadow-glass group overflow-hidden rounded-3xl"
            >
              <div className="relative h-72 overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={getArtistCover(artist)}
                  alt={artist.stage_name}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#100B0D]/85 via-transparent to-transparent" />
                <span className="absolute left-4 top-4 rounded-full bg-white/95 px-3 py-1 text-[11px] font-bold text-[#1C1418]">
                  {artist.category}
                </span>
                <div className="absolute inset-x-4 bottom-4">
                  <h3 className="flex items-center gap-1.5 font-display text-xl font-extrabold text-white">
                    {artist.stage_name}
                    {artist.is_verified && (
                      <BadgeCheck className="h-4.5 w-4.5 text-[#FCB404]" />
                    )}
                  </h3>
                  <p className="mt-1 flex items-center gap-3 text-xs font-semibold text-white/80">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" />
                      {artist.profile?.city ?? artist.cities_covered?.[0] ?? "Punjab"}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Star className="h-3.5 w-3.5 fill-[#FCB404] text-[#FCB404]" />
                      {Number(artist.rating_avg).toFixed(1)}
                    </span>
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
