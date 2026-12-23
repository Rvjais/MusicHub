import Image from "next/image";

export function Phone({
  screen,
  alt,
  className = "",
}: {
  screen: "explore" | "reels" | "artist" | "sos";
  alt: string;
  className?: string;
}) {
  return (
    <div
      className={`overflow-hidden rounded-[2.4rem] border-[7px] border-[#1C1418] bg-[#1C1418] shadow-[0_30px_60px_-25px_rgba(28,10,17,.55)] ${className}`}
    >
      <Image
        src={`/screens/${screen}.webp`}
        alt={alt}
        width={603}
        height={1308}
        className="block h-auto w-full rounded-[1.9rem]"
      />
    </div>
  );
}

const STEPS = [
  {
    screen: "explore" as const,
    alt: "The Explore screen: search, city picker and a row of stage Reels",
    title: "Search",
    body: "Pick your city, the kind of act and your budget.",
  },
  {
    screen: "reels" as const,
    alt: "A full-screen stage Reel with buttons to view the profile or book",
    title: "Watch",
    body: "Swipe through Reels from real shows and save the acts you like.",
  },
  {
    screen: "artist" as const,
    alt: "An artist profile with rating, starting fee, packages and a booking button",
    title: "Book",
    body: "Compare packages, message the artist and send your date.",
  },
];

export function HowItWorks({ appUrl }: { appUrl: string }) {
  return (
    <section id="how" className="relative z-20 mt-14 overflow-hidden bg-[var(--brand-tint)] py-16 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <h2 className="mx-auto max-w-3xl text-center font-display text-4xl font-extrabold leading-none tracking-tight text-ink sm:text-6xl">
          See the show before you book it
        </h2>
        <ol className="-mx-4 mt-12 flex snap-x snap-mandatory gap-6 overflow-x-auto px-4 pb-6 [scrollbar-width:none] md:mx-0 md:grid md:grid-cols-3 md:gap-10 md:overflow-visible md:px-0 lg:gap-16 [&::-webkit-scrollbar]:hidden">
          {STEPS.map((s, i) => (
            <li
              key={s.title}
              className={`w-[70%] max-w-[290px] shrink-0 snap-center md:w-auto md:max-w-none ${
                i === 1 ? "md:translate-y-10" : ""
              }`}
            >
              <Phone screen={s.screen} alt={s.alt} className="mx-auto max-w-[290px]" />
              <h3 className="mt-6 text-center font-display text-3xl font-extrabold leading-tight text-ink">
                {i + 1}. {s.title}
              </h3>
              <p className="mx-auto mt-1 max-w-[260px] text-center text-base leading-relaxed text-ink-soft">
                {s.body}
              </p>
            </li>
          ))}
        </ol>
        <p className="mt-8 text-center md:mt-20">
          <a
            href={appUrl}
            className="inline-flex rounded-full bg-[#E11D48] px-7 py-4 text-base font-bold text-white transition-colors hover:bg-[#BE123C]"
          >
            Try it in your browser
          </a>
        </p>
      </div>
    </section>
  );
}
