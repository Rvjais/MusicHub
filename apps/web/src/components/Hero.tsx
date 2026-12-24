import { ArrowRight } from "lucide-react";
import { GlassCta } from "./GlassCta";

const JUMPS = [
  { href: "#mic", label: "Singers" },
  { href: "#guitar", label: "Live bands" },
  { href: "#headphones", label: "DJs" },
  { href: "#dhol", label: "Dhol and bhangra" },
  { href: "#flute", label: "Sufi and folk" },
];

/** Full-bleed stage photo with the 3D instruments standing in its light. */
export function Hero({
  appUrl,
  artistSignupUrl,
}: {
  appUrl: string;
  artistSignupUrl: string;
}) {
  return (
    <section className="on-dark relative isolate-auto bg-wine">
      <picture>
        <source media="(max-width: 767px)" srcSet="/photos/hero-m.webp" />
        <img
          src="/photos/hero.webp"
          alt="A crowd with raised hands in front of a glowing stage"
          fetchPriority="high"
          className="absolute inset-0 h-full w-full object-cover object-[60%_40%]"
        />
      </picture>
      <div className="absolute inset-0 bg-[linear-gradient(to_top,#1C0A11_2%,rgba(28,10,17,.55)_38%,rgba(28,10,17,.35)_70%,rgba(28,10,17,.7))] lg:bg-[linear-gradient(to_right,rgba(28,10,17,.92),rgba(28,10,17,.6)_45%,transparent_75%),linear-gradient(to_top,#1C0A11,transparent_35%)]" />

      <div className="relative mx-auto grid min-h-[100svh] max-w-7xl content-center gap-x-8 px-4 pb-10 pt-24 sm:px-6 lg:grid-cols-[1.1fr_1fr] lg:items-center lg:px-8">
        <div className="relative z-20">
          <h1 className="font-display text-[3.1rem] font-extrabold leading-[0.95] tracking-tight text-white sm:text-7xl xl:text-[5.6rem]">
            The right artist for every mehfil.
          </h1>
          <p className="mt-5 max-w-lg text-base leading-relaxed text-white/85 sm:text-lg">
            Singers, DJs, live bands, dhol and bhangra for weddings, parties and
            shows across Punjab. Watch them perform, agree the fee and book, all
            in one app.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <GlassCta
              href={appUrl}
              size="xl" icon={<ArrowRight />}
            >
              Find an artist
            </GlassCta>
            <GlassCta
              href={artistSignupUrl}
              size="xl" tone="clear" className="backdrop-blur-md"
            >
              List your act
            </GlassCta>
          </div>
        </div>

        <div className="relative h-[34svh] min-h-[230px] lg:h-[62svh]">
          <div data-stage-anchor="hero" className="absolute inset-0 lg:-left-16 lg:-right-6" />
        </div>

        <nav
          aria-label="Types of act"
          className="relative z-20 flex flex-wrap gap-x-6 text-sm font-semibold text-white/80 lg:col-span-2 lg:border-t lg:border-white/20 lg:pt-4"
        >
          {JUMPS.map((j) => (
            <a
              key={j.href}
              href={j.href}
              className="py-2.5 underline decoration-[#FCB404] decoration-2 underline-offset-[6px] transition-colors hover:text-white lg:no-underline lg:hover:underline"
            >
              {j.label}
            </a>
          ))}
        </nav>
      </div>
    </section>
  );
}
