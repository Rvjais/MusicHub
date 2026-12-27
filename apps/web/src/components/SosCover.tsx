import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { Phone } from "./HowItWorks";
import { GlassCta } from "./GlassCta";

const STEPS = [
  {
    title: "You send an SOS",
    body: "Venue, time, the kind of act you need and what you will pay.",
  },
  {
    title: "Standby artists are alerted",
    body: "Artists in that city who are free tonight get an urgent notification.",
  },
  {
    title: "The first to accept gets the show",
    body: "The slot locks to them and a chat opens so you can sort the details.",
  },
];

export function SosCover({ sosUrl }: { sosUrl: string }) {
  return (
    <section id="sos" className="on-dark relative z-20 overflow-hidden bg-wine">
      <Image
        src="/photos/empty-stage.webp"
        alt="A packed crowd waiting in front of a glowing, empty stage"
        fill
        className="object-cover object-[50%_70%] opacity-60"
      />
      <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(28,10,17,.95),rgba(28,10,17,.7)_55%,rgba(28,10,17,.35))]" />
      <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 sm:py-24 lg:grid-cols-[1.4fr_1fr] lg:px-8">
        <div>
          <h2 className="max-w-2xl font-display text-4xl font-extrabold leading-none tracking-tight text-white sm:text-6xl">
            Artist cancelled? The crowd is still coming.
          </h2>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-white/85 sm:text-lg">
            SOS cover is built for the worst hour of an event. One request
            reaches every artist on standby near you.
          </p>
          <ol className="mt-8 max-w-xl divide-y divide-white/15 border-y border-white/15">
            {STEPS.map((s, i) => (
              <li key={s.title} className="flex gap-5 py-5">
                <span className="w-6 shrink-0 font-display text-3xl font-extrabold leading-none text-[#FCB404]">
                  {i + 1}
                </span>
                <div>
                  <h3 className="text-base font-bold text-white">{s.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-white/75">{s.body}</p>
                </div>
              </li>
            ))}
          </ol>
          <GlassCta
            href={sosUrl}
            tone="sos" className="mt-8" icon={<ArrowRight />}
          >
            Open SOS in the app
          </GlassCta>
        </div>
        <Phone
          screen="sos"
          alt="The SOS screen: choose event type, category, city, venue and offer"
          className="mx-auto w-full max-w-[290px]"
        />
      </div>
    </section>
  );
}
