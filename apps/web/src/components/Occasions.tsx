import Image from "next/image";

const OCCASIONS = [
  {
    title: "Weddings",
    body: "One act for the ceremony, another for the reception.",
    img: "wedding-hall",
    alt: "A candlelit wedding hall with a flower-covered mandap under a chandelier",
    span: "col-span-2 row-span-2",
  },
  {
    title: "Sangeet",
    body: "Singers and dancers who pull the family in.",
    img: "sangeet",
    alt: "A dancer mid-turn in a mirror-work outfit at a decorated function",
    span: "lg:row-span-2",
  },
  {
    title: "Baraat",
    body: "Dhol from the gate to the stage.",
    img: "baraat",
    alt: "Men in kurtas and turbans dancing, blurred with movement",
    span: "",
  },
  {
    title: "Club nights",
    body: "DJs who read the room.",
    img: "club",
    alt: "A DJ with headphones on, mixing in a dark club",
    span: "",
  },
  {
    title: "Corporate and college",
    body: "Bands and comedians for a big room.",
    img: "corporate",
    alt: "A seated audience facing a lit stage in a dark auditorium",
    span: "lg:col-span-4",
  },
];

export function Occasions() {
  return (
    <section className="relative z-20 mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <h2 className="max-w-2xl font-display text-4xl font-extrabold leading-none tracking-tight text-ink sm:text-6xl">
          What are you celebrating?
        </h2>
        <p className="max-w-sm text-base leading-relaxed text-muted">
          In the app you can filter by occasion, city and budget, so you only see
          acts that suit your event.
        </p>
      </div>
      <ul className="mt-10 grid auto-rows-[180px] grid-cols-2 gap-3 sm:auto-rows-[230px] sm:gap-4 lg:grid-cols-4">
        {OCCASIONS.map((o) => (
          <li
            key={o.title}
            className={`group relative overflow-hidden rounded-3xl bg-wine ${o.span}`}
          >
            <Image
              src={`/photos/${o.img}.webp`}
              alt={o.alt}
              fill
              className="object-cover transition-transform duration-700 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#1C0A11]/90 via-[#1C0A11]/20 to-transparent" />
            <div className="absolute inset-x-4 bottom-4 text-white sm:inset-x-6 sm:bottom-5">
              <h3 className="font-display text-2xl font-extrabold leading-tight sm:text-3xl">
                {o.title}
              </h3>
              <p className="mt-0.5 text-sm leading-snug text-white/85">{o.body}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
