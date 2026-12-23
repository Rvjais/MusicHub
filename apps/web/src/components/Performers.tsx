import Image from "next/image";

const POINTS = [
  ["Your stage, your page", "Reels, photos, packages and the cities you travel to."],
  ["You set the price", "List your own fee and packages, and agree the final figure in chat."],
  ["Gigs at short notice", "Switch on SOS and hear when a host near you needs an act tonight."],
];

export function Performers({ signupUrl }: { signupUrl: string }) {
  return (
    <section id="performers" className="relative z-20 mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
      <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-20">
        <div className="relative aspect-[4/5] overflow-hidden rounded-[2rem] bg-wine sm:aspect-[5/4] lg:aspect-[4/5]">
          <Image
            src="/photos/singer-smoke.webp"
            alt="A singer leaning back into the microphone on a smoky stage"
            fill
            className="object-cover object-[50%_60%]"
          />
        </div>
        <div>
          <h2 className="font-display text-4xl font-extrabold leading-none tracking-tight text-ink sm:text-6xl">
            Are you the act?
          </h2>
          <p className="mt-4 max-w-lg text-base leading-relaxed text-ink-soft sm:text-lg">
            Make a profile, post your best clips and let hosts come to you.
          </p>
          <dl className="mt-8 max-w-lg space-y-6">
            {POINTS.map(([t, d]) => (
              <div key={t}>
                <dt className="text-lg font-bold text-ink">{t}</dt>
                <dd className="mt-1 text-base leading-relaxed text-muted">{d}</dd>
              </div>
            ))}
          </dl>
          <a
            href={signupUrl}
            className="mt-9 inline-flex rounded-full bg-[#E11D48] px-7 py-4 text-base font-bold text-white transition-colors hover:bg-[#BE123C]"
          >
            List your act
          </a>
        </div>
      </div>
    </section>
  );
}
