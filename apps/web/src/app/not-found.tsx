import Link from "next/link";

export default function NotFound() {
  return (
    <main
      id="main"
      className="mx-auto flex min-h-[70svh] max-w-3xl flex-col items-center justify-center px-4 py-20 text-center"
    >
      <h1 className="font-display text-5xl font-extrabold leading-none tracking-tight text-ink sm:text-7xl">
        This stage is empty
      </h1>
      <p className="mt-4 text-lg text-ink-soft">
        The page you were looking for has moved or never existed.
      </p>
      <Link
        href="/"
        className="mt-8 rounded-full bg-[#E11D48] px-7 py-4 text-base font-bold text-white transition-colors hover:bg-[#BE123C]"
      >
        Back to the home page
      </Link>
    </main>
  );
}
