import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { POLICIES } from "@/lib/legal";
import { LEGAL_LINKS, SITE } from "@/lib/site";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return Object.keys(POLICIES).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const policy = POLICIES[(await params).slug];
  return policy ? { title: policy.title, description: policy.intro } : {};
}

const toId = (heading: string) =>
  heading.toLowerCase().replace(/[^a-z0-9]+/g, "-");

export default async function PolicyPage({ params }: Props) {
  const { slug } = await params;
  const policy = POLICIES[slug];
  if (!policy) notFound();

  return (
    <main id="main" className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
      <div className="grid gap-12 lg:grid-cols-[1fr_2.6fr] lg:gap-20">
        <nav
          aria-label="Policies"
          className="order-2 border-t border-[var(--divider)] pt-8 lg:sticky lg:top-28 lg:order-1 lg:self-start lg:border-0 lg:pt-0"
        >
          <ul>
            {LEGAL_LINKS.map((l) => {
              const current = l.href.endsWith(`/${slug}`);
              return (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    aria-current={current ? "page" : undefined}
                    className={`block py-2.5 text-base transition-colors hover:text-accent ${
                      current ? "font-bold text-accent" : "text-ink-soft"
                    }`}
                  >
                    {l.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <article className="order-1 max-w-2xl lg:order-2">
          <h1 className="font-display text-5xl font-extrabold leading-none tracking-tight text-ink sm:text-6xl">
            {policy.title}
          </h1>
          <p className="mt-4 text-sm text-muted">
            Last updated {SITE.policiesUpdated}
          </p>
          <p className="mt-6 text-lg leading-relaxed text-ink">{policy.intro}</p>
          {policy.sections.map((s) => (
            <section key={s.heading} id={toId(s.heading)} className="mt-10">
              <h2 className="text-xl font-bold text-ink">{s.heading}</h2>
              {s.body.map((b, i) =>
                Array.isArray(b) ? (
                  <ul
                    key={i}
                    className="mt-3 list-disc space-y-2 pl-5 text-base leading-relaxed text-ink-soft marker:text-accent"
                  >
                    {b.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                ) : (
                  <p key={i} className="mt-3 text-base leading-relaxed text-ink-soft">
                    {b}
                  </p>
                )
              )}
            </section>
          ))}
          <p className="mt-12 text-base text-ink-soft">
            Questions about this page?{" "}
            <Link
              href="/contact"
              className="font-bold text-accent underline underline-offset-4"
            >
              Contact us
            </Link>
          </p>
        </article>
      </div>
    </main>
  );
}
