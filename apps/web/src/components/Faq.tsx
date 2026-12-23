import Link from "next/link";
import { CITIES } from "@/lib/site";

export const FAQS = [
  {
    q: "Can I book an artist on this website?",
    a: "Booking happens in the MehfilAdda app, which also runs in your browser. The full list of artists, requests, chat and SOS alerts are all there.",
  },
  {
    q: "How do I pay the artist?",
    a: "You agree the fee with the artist and pay them directly. MehfilAdda does not take payments at the moment, so settle the advance and balance in your chat before the event.",
  },
  {
    q: "What if my artist cancels?",
    a: "Send an SOS from the app with your venue, the kind of act you need and your offer. Artists on standby in that city are alerted, and the first to accept gets the gig. We can't promise a replacement every time.",
  },
  {
    q: "Which cities do you cover?",
    a: `${CITIES.slice(0, -1).join(", ")} and ${CITIES.at(-1)}. Many artists travel, and each profile lists the cities they cover.`,
  },
  {
    q: "I'm an artist. How do I get listed?",
    a: "Create an artist account, then add your photo, fee, packages and a few Reels from live shows. Profiles with video give hosts the most to go on.",
  },
];

export function Faq() {
  return (
    <section id="faq" className="relative z-20 mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
      <div className="grid gap-10 lg:grid-cols-[1fr_1.6fr] lg:gap-20">
        <div>
          <h2 className="font-display text-4xl font-extrabold leading-none tracking-tight text-ink sm:text-6xl">
            Before you ask
          </h2>
          <p className="mt-4 max-w-sm text-base leading-relaxed text-muted">
            Something else on your mind?{" "}
            <Link
              href="/contact"
              className="font-bold text-accent underline underline-offset-4"
            >
              Contact us
            </Link>
          </p>
        </div>
        <div className="divide-y divide-[var(--divider)] border-y border-[var(--divider)]">
          {FAQS.map((item) => (
            <details key={item.q} className="group">
              <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 py-4 text-lg font-bold text-ink [&::-webkit-details-marker]:hidden">
                {item.q}
                <span
                  aria-hidden="true"
                  className="text-3xl font-light leading-none text-accent transition-transform group-open:rotate-45"
                >
                  +
                </span>
              </summary>
              <p className="max-w-2xl pb-6 text-base leading-relaxed text-ink-soft">
                {item.a}
              </p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
