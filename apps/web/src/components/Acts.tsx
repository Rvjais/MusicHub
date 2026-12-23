import Image from "next/image";
import type { StageModelId } from "./three/StageScene";

interface Act {
  id: StageModelId;
  title: string;
  body: string;
  goodFor: string;
  img: string;
  alt: string;
  /** Focal point of the photo. */
  pos?: string;
}

const ACTS: Act[] = [
  {
    id: "mic",
    title: "Singers",
    body: "Punjabi folk, Sufi, Bollywood and wedding boliyan, from solo vocalists to full vocal acts. Hear them on a real stage before you call.",
    goodFor: "Sangeets, receptions, corporate evenings",
    img: "singer-stage",
    alt: "A long-haired singer on stage with a microphone, lit from behind by warm lights",
    pos: "50% 30%",
  },
  {
    id: "guitar",
    title: "Live bands",
    body: "Four-piece acoustic sets to touring crews with their own sound. Each package says who turns up and what they bring.",
    goodFor: "Private parties, college shows, receptions",
    img: "band",
    alt: "A band with piano, double bass, guitar and percussion in a red-lit club",
    pos: "50% 45%",
  },
  {
    id: "headphones",
    title: "DJs",
    body: "Punjabi, Bollywood, house, or a baraat that refuses to stop. Watch how a DJ handles a crowd, then shortlist the ones who fit your night.",
    goodFor: "Club nights, sangeets, after-parties",
    img: "dj",
    alt: "A DJ seen from behind, facing a crowd under red light",
  },
  {
    id: "dhol",
    title: "Dhol and bhangra",
    body: "One dholi for the entry or a full troupe for the main stage. This is the sound that tells the street a wedding has begun.",
    goodFor: "Baraats, entries, festivals",
    img: "dhol",
    alt: "A decorated yellow dhol in sunlight, with a man in an orange turban behind it",
  },
  {
    id: "flute",
    title: "Sufi and folk",
    body: "Bansuri, sitar and Sufi ensembles for the quieter hours: pheras, mehndi afternoons, and dinners where people still want to talk.",
    goodFor: "Ceremonies, mehndi, dinner sets",
    img: "sitar",
    alt: "Hands playing a sitar beside a pair of tabla",
  },
  {
    id: "cards",
    title: "All booked in one app",
    body: "Send a request, agree the fee, chat with the artist and keep every confirmed date together. After the show, leave a review for the next host.",
    goodFor: "Hosts, planners and event companies",
    img: "confetti",
    alt: "Confetti falling over a crowd at a concert",
  },
];

/** One row per 3D instrument. The model lands on the corner of the photo:
 * photo (z-0) < 3D canvas (z-10) < copy (z-20). */
export function Acts() {
  return (
    <div id="acts" className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      {ACTS.map((a, i) => {
        const photoRight = i % 2 === 0;
        return (
          <section
            key={a.id}
            id={a.id}
            className="grid items-center gap-x-16 gap-y-8 py-10 sm:py-14 lg:grid-cols-12"
          >
            <div
              className={`relative lg:col-span-7 ${photoRight ? "lg:order-2" : ""}`}
            >
              <div className="relative z-0 aspect-[4/3] overflow-hidden rounded-[2rem] bg-wine sm:aspect-[16/10]">
                <Image
                  src={`/photos/${a.img}.webp`}
                  alt={a.alt}
                  fill
                  className="object-cover"
                  style={{ objectPosition: a.pos }}
                />
              </div>
              <div
                data-stage-anchor={a.id}
                className={`pointer-events-none absolute -bottom-6 aspect-square lg:-bottom-10 w-[46%] sm:w-[42%] ${
                  photoRight ? "right-2 lg:-left-12 lg:right-auto" : "right-2 lg:-right-2"
                }`}
              />
            </div>
            <div
              className={`relative z-20 lg:col-span-5 ${photoRight ? "lg:order-1" : ""}`}
            >
              <h2 className="font-display text-4xl font-extrabold leading-none tracking-tight text-ink sm:text-6xl">
                {a.title}
              </h2>
              <p className="mt-4 max-w-md text-base leading-relaxed text-ink-soft sm:text-lg">
                {a.body}
              </p>
              <p className="mt-5 max-w-md border-l-2 border-[#FCB404] pl-4 text-sm leading-relaxed text-muted">
                <span className="font-bold text-ink">Good for</span>
                <br />
                {a.goodFor}
              </p>
            </div>
          </section>
        );
      })}
    </div>
  );
}
