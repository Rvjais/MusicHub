import { GlassCta } from "@/components/GlassCta";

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
      <GlassCta
        href="/"
        className="mt-8"
      >
        Back to the home page
      </GlassCta>
    </main>
  );
}
