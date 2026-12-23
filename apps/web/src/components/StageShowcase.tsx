import {
  ArrowDown,
  ArrowUpRight,
  CalendarCheck2,
  Check,
  Clapperboard,
  Search,
} from "lucide-react";
import { Sparkle } from "./Sparkle";
import type { StageModelId } from "./three/StageScene";

interface Feature {
  id: StageModelId;
  eyebrow: string;
  title: string;
  body: string;
  points: string[];
  tags: string[];
}

/** One block per 3D instrument — the model docks in the box beside this copy. */
const FEATURES: Feature[] = [
  {
    id: "mic",
    eyebrow: "Singers",
    title: "Voices that own the room.",
    body: "Punjabi folk, Sufi, Bollywood and wedding Boliyan — solo vocalists and full vocal acts for sangeets, receptions and corporate nights. Hear them on stage before you ever make a call.",
    points: [
      "Real 9:16 stage Reels, not studio showreels",
      "Verified profiles with ratings from past events",
      "Clear base charge and packages up front",
    ],
    tags: ["Wedding", "Sangeet", "Reception"],
  },
  {
    id: "guitar",
    eyebrow: "Live bands",
    title: "Full bands, fully rigged.",
    body: "From four-piece acoustic sets to touring crews with their own sound. Compare line-ups, see what each package includes and know exactly what turns up at your venue.",
    points: [
      "Packages spelled out before you enquire",
      "Technical rider notes on the artist's profile",
      "Covers every major Punjab city",
    ],
    tags: ["Corporate", "Private party", "Club night"],
  },
  {
    id: "headphones",
    eyebrow: "DJs",
    title: "A DJ for every dance floor.",
    body: "Punjabi commercial, Bollywood, house or a baraat that refuses to stop. Watch how a DJ actually reads a crowd, then shortlist the ones that match your night.",
    points: [
      "Filter by city, budget and event type",
      "Save favourites and compare side by side",
      "Message the artist directly in the app",
    ],
    tags: ["Club night", "Sangeet", "After-party"],
  },
  {
    id: "dhol",
    eyebrow: "Dhol & bhangra",
    title: "The beat that starts the baraat.",
    body: "Dhol players and bhangra groups are the heartbeat of a Punjabi celebration. Book a single dholi for an entry or a full troupe for the main stage.",
    points: [
      "Solo dhol players to full bhangra troupes",
      "Built for baraats, entries and stage acts",
      "SOS-ready acts on standby for emergencies",
    ],
    tags: ["Baraat", "Wedding", "Festival"],
  },
  {
    id: "flute",
    eyebrow: "Sufi, folk & instrumental",
    title: "Quiet moments, played live.",
    body: "Not every moment is loud. Bansuri, Sufi ensembles and folk instrumentalists for pheras, mehndi afternoons and dinners where the music should sit softly under the conversation.",
    points: [
      "Instrumental and Sufi ensembles",
      "Ideal for ceremonies and dinner sets",
      "Listen first through their stage Reels",
    ],
    tags: ["Mehndi", "Ceremony", "Dinner set"],
  },
  {
    id: "cards",
    eyebrow: "Booking, in the app",
    title: "Booked, confirmed, in your pocket.",
    body: "The website is the showroom — the booking desk is the MehfilAdda app. Send a request, agree the fee, chat with the artist and keep every confirmed gig in one place.",
    points: [
      "Request → confirm → complete, tracked end to end",
      "Built-in chat with every artist you book",
      "Rate and review after the show",
    ],
    tags: ["Android app", "Web app"],
  },
];

const STEPS = [
  {
    icon: Search,
    title: "Discover",
    body: "Browse singers, DJs, bands and dhol players by city, category and budget.",
  },
  {
    icon: Clapperboard,
    title: "Watch them live",
    body: "Swipe through vertical stage Reels to see how each act really performs.",
  },
  {
    icon: CalendarCheck2,
    title: "Book in the app",
    body: "Send a request, confirm the fee and manage the whole gig from your phone.",
  },
];

/** Soft "stage light" behind each model; also keeps the box from looking empty without WebGL. */
function Pedestal() {
  return (
    <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
      <div className="h-[78%] w-[78%] rounded-full bg-[radial-gradient(closest-side,var(--mesh-1),transparent)] blur-2xl" />
      <div className="absolute bottom-[6%] h-6 w-1/2 rounded-[100%] bg-[var(--glass-shadow)] opacity-25 blur-xl" />
    </div>
  );
}

export function StageHero({ appUrl }: { appUrl: string }) {
  return (
    <section className="relative flex min-h-[calc(100svh-4rem)] flex-col items-center px-4 pb-10 pt-12 text-center sm:px-6 sm:pt-14">
      <span className="glass inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-ink-soft sm:px-4 sm:tracking-[0.16em]">
        <Sparkle className="h-3 w-3 shrink-0" />
        Punjab&apos;s live-entertainment network
      </span>
      <h1 className="mt-5 max-w-4xl font-display text-[2.15rem] font-extrabold leading-[1.05] min-[380px]:text-4xl tracking-tight text-ink sm:text-6xl lg:text-7xl">
        Every sound your event needs.{" "}
        <span className="bg-gradient-to-r from-[#FF375C] via-[#FA4545] to-[#F4691E] bg-clip-text text-transparent">
          One stage.
        </span>
      </h1>

      {/* All six instruments gather here, then spread out as you scroll */}
      <div className="relative my-2 w-full max-w-5xl flex-1 basis-[34svh] sm:basis-[38svh]" style={{ minHeight: 240 }}>
        <Pedestal />
        <div data-stage-anchor="hero" className="absolute inset-0" />
      </div>

      <p className="max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
        MehfilAdda connects event managers with verified singers, DJs, live
        bands, dhol players and bhangra groups across Punjab — and finds a
        replacement in minutes when an artist doesn&apos;t show.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <a
          href={appUrl}
          className="shadow-brand inline-flex items-center gap-1.5 rounded-full bg-[#E11D48] px-7 py-3 text-sm font-bold text-white transition hover:bg-[#BE123C]"
        >
          Open the app
          <ArrowUpRight className="h-4 w-4" />
        </a>
        <a
          href="#stage"
          className="glass inline-flex items-center gap-1.5 rounded-full px-7 py-3 text-sm font-bold text-ink transition hover:text-accent"
        >
          Meet the stage
          <ArrowDown className="h-4 w-4" />
        </a>
      </div>
    </section>
  );
}

export function StageFeatures({ appUrl }: { appUrl: string }) {
  return (
    <div id="stage" className="relative">
      {FEATURES.map((f, i) => {
        const modelLeft = i % 2 === 1;
        return (
          <section
            key={f.id}
            className="mx-auto grid max-w-7xl items-center gap-4 px-4 py-8 sm:gap-6 sm:px-6 sm:py-10 lg:min-h-[66svh] lg:grid-cols-2 lg:gap-12 lg:px-8"
          >
            <div
              className={`relative h-[230px] sm:h-[320px] lg:h-[460px] ${
                modelLeft ? "lg:order-1" : "lg:order-2"
              }`}
            >
              <Pedestal />
              <div data-stage-anchor={f.id} className="absolute inset-0" />
            </div>

            <div className={modelLeft ? "lg:order-2" : "lg:order-1"}>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-accent">
                <span className="mr-2 font-mono text-faint">
                  {String(i + 1).padStart(2, "0")}
                </span>
                {f.eyebrow}
              </p>
              <h2 className="mt-3 font-display text-3xl font-extrabold leading-tight tracking-tight text-ink sm:text-5xl">
                {f.title}
              </h2>
              <p className="mt-4 max-w-xl text-sm leading-relaxed text-muted sm:text-base">
                {f.body}
              </p>
              <ul className="mt-6 space-y-3">
                {f.points.map((point) => (
                  <li key={point} className="flex items-start gap-3 text-sm font-semibold text-ink-soft">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--brand-tint)] text-accent">
                      <Check className="h-3 w-3" strokeWidth={3} />
                    </span>
                    {point}
                  </li>
                ))}
              </ul>
              <div className="mt-6 flex flex-wrap gap-2">
                {f.tags.map((tag) => (
                  <span
                    key={tag}
                    className="glass rounded-full px-3 py-1.5 text-xs font-bold text-ink-soft"
                  >
                    {tag}
                  </span>
                ))}
              </div>
              {f.id === "cards" && (
                <a
                  href={appUrl}
                  className="shadow-brand mt-7 inline-flex items-center gap-1.5 rounded-full bg-[#E11D48] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#BE123C]"
                >
                  Start booking in the app
                  <ArrowUpRight className="h-4 w-4" />
                </a>
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
}

export function HowItWorks() {
  return (
    <section id="how" className="relative py-14 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-accent">
            How it works
          </p>
          <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
            From first look to final bow in three steps.
          </h2>
        </div>
        <div className="mt-10 grid gap-4 sm:gap-5 lg:grid-cols-3">
          {STEPS.map((step, i) => (
            <div key={step.title} className="glass shadow-glass rounded-3xl p-6 sm:p-7">
              <div className="flex items-center justify-between">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E11D48] text-white shadow-brand">
                  <step.icon className="h-5 w-5" />
                </span>
                <span className="font-mono text-3xl font-bold text-faint/50">
                  0{i + 1}
                </span>
              </div>
              <h3 className="mt-5 font-display text-xl font-extrabold text-ink">
                {step.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{step.body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

const FAQS = [
  {
    q: "Can I book an artist directly on this website?",
    a: "No — the website is where you get to know MehfilAdda. Browsing the full roster, sending booking requests, chatting with artists and SOS alerts all happen inside the MehfilAdda app (web and Android).",
  },
  {
    q: "What is SOS rescue?",
    a: "If an artist cancels or doesn't show, an event manager can broadcast an urgent SOS with the venue, category and offer. Nearby standby artists are alerted instantly and the first one to accept claims the gig.",
  },
  {
    q: "Which cities does MehfilAdda cover?",
    a: "We're launching across Punjab — Ludhiana, Chandigarh, Amritsar, Jalandhar, Patiala, Mohali and Bathinda — with artists who travel between them.",
  },
  {
    q: "I'm an artist. How do I get listed?",
    a: "Create an artist account in the app, add your profile photo, pricing and a few vertical stage Reels. A complete profile is what event managers see first.",
  },
];

export function Faq() {
  return (
    <section id="faq" className="relative py-14 sm:py-24">
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <h2 className="text-center font-display text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
          Questions, answered.
        </h2>
        <div className="mt-8 space-y-3">
          {FAQS.map((item) => (
            <details key={item.q} className="glass group rounded-2xl">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-sm font-bold text-ink sm:px-6 sm:text-base [&::-webkit-details-marker]:hidden">
                {item.q}
                <span aria-hidden="true" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--chip)] text-lg leading-none text-ink transition group-open:rotate-45">
                  +
                </span>
              </summary>
              <p className="px-5 pb-5 text-sm leading-relaxed text-muted sm:px-6">{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
