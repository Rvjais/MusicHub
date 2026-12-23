import type { Metadata } from "next";
import Image from "next/image";
import { getAppLaunchUrl } from "@/lib/artists";
import { PHOTO_CREDITS } from "@/lib/photos";

export const metadata: Metadata = {
  title: "About",
  description:
    "MehfilAdda connects event hosts with singers, DJs, bands, dhol players and bhangra groups across Punjab.",
};

export default function AboutPage() {
  return (
    <main id="main">
      <section className="on-dark relative overflow-hidden bg-wine">
        <Image
          src="/photos/festival.webp"
          alt="A crowd facing a stage that throws golden light into the smoke"
          fill
          priority
          className="object-cover object-[50%_55%]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#1C0A11] via-[#1C0A11]/45 to-[#1C0A11]/20" />
        <div className="relative mx-auto flex min-h-[62svh] max-w-7xl flex-col justify-end px-4 pb-12 pt-32 sm:px-6 lg:px-8">
          <h1 className="max-w-4xl font-display text-5xl font-extrabold leading-[0.95] tracking-tight text-white sm:text-7xl">
            A meeting place for people who perform and people who host
          </h1>
        </div>
      </section>

      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 sm:py-24">
        <div className="space-y-6 text-lg leading-relaxed text-ink-soft">
          <p>
            A <em>mehfil</em> is a gathering for music and poetry. An{" "}
            <em>adda</em> is the spot where everyone ends up. MehfilAdda is both
            words doing their job: one place where hosts and artists in Punjab
            find each other.
          </p>
          <p>
            Booking a performer usually means asking around, calling a stranger
            and hoping the act matches the promise. We built an app where you
            watch the artist on stage first, see the fee and what it covers, and
            speak to them directly.
          </p>
          <p>
            We also built for the night it goes wrong. When an artist drops out,
            a host can send one SOS and reach every act on standby in the city.
          </p>
          <p>
            Artists keep control of their side: their own fee, their own
            packages, their own dates. The agreement is between host and artist,
            and so is the payment.
          </p>
        </div>
        <div className="mt-10 flex flex-wrap gap-3">
          <a
            href={getAppLaunchUrl("/")}
            className="rounded-full bg-[#E11D48] px-7 py-4 text-base font-bold text-white transition-colors hover:bg-[#BE123C]"
          >
            Find an artist
          </a>
          <a
            href={getAppLaunchUrl("/register?role=artist")}
            className="rounded-full border border-[var(--field-border)] px-7 py-4 text-base font-bold text-ink transition-colors hover:border-[#E11D48] hover:text-accent"
          >
            List your act
          </a>
        </div>
        <p className="mt-20 border-t border-[var(--divider)] pt-6 text-sm leading-relaxed text-muted">
          Photos on this site are from Unsplash and show live events in general,
          not artists listed on MehfilAdda. With thanks to{" "}
          {PHOTO_CREDITS.join(", ")} and other Unsplash contributors.
        </p>
      </div>
    </main>
  );
}
