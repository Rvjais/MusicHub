import type { Metadata } from "next";
import Link from "next/link";
import { ContactForm } from "@/components/ContactForm";
import { SocialLinks } from "@/components/SocialLinks";
import { getAppLaunchUrl } from "@/lib/artists";
import { CITIES, SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Contact",
  description: "Get help with a booking, an artist profile or your account.",
};

const link = "font-bold text-accent underline underline-offset-4";

export default function ContactPage() {
  const canWrite = Boolean(SITE.email || SITE.whatsapp);
  const details = [
    SITE.email && ["Email", SITE.email, `mailto:${SITE.email}`],
    SITE.phone && ["Phone", SITE.phone, `tel:${SITE.phone.replace(/[^+\d]/g, "")}`],
    SITE.hours && ["Hours", SITE.hours, ""],
    SITE.address && ["Address", SITE.address, ""],
    ["Where we work", CITIES.join(", "), ""],
  ].filter((d): d is string[] => Array.isArray(d));

  return (
    <main id="main" className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
      <h1 className="font-display text-5xl font-extrabold leading-none tracking-tight text-ink sm:text-7xl">
        Talk to us
      </h1>
      <p className="mt-4 max-w-xl text-lg leading-relaxed text-ink-soft">
        If your question is about a confirmed booking, message the artist in the
        app first. It&apos;s the fastest way to reach them.
      </p>

      <div className="mt-12 grid gap-14 lg:grid-cols-[1.5fr_1fr] lg:gap-20">
        <div>
          {canWrite ? (
            <ContactForm />
          ) : (
            <div className="rounded-3xl bg-[var(--brand-tint)] p-7 sm:p-9">
              <h2 className="font-display text-3xl font-extrabold leading-tight text-ink">
                Our inbox opens soon
              </h2>
              <p className="mt-2 max-w-md text-base leading-relaxed text-ink-soft">
                We&apos;re still setting up our email and phone line. Until then,
                find us on social media.
              </p>
              <SocialLinks className="mt-5" />
            </div>
          )}
        </div>

        <div className="space-y-10">
          <dl className="space-y-5">
            {details.map(([k, v, href]) => (
              <div key={k}>
                <dt className="text-sm text-muted">{k}</dt>
                <dd className="mt-0.5 text-lg font-bold leading-snug text-ink">
                  {href ? <a href={href}>{v}</a> : v}
                </dd>
              </div>
            ))}
          </dl>
          <div>
            <h2 className="text-lg font-bold text-ink">Quick answers</h2>
            <ul className="mt-2 text-base text-ink-soft">
              <li className="py-1.5">
                Artist cancelled?{" "}
                <a className={link} href={getAppLaunchUrl("/manager/sos")}>
                  Send an SOS
                </a>
              </li>
              <li className="py-1.5">
                Fees, cities, getting listed?{" "}
                <Link className={link} href="/#faq">
                  Read the questions
                </Link>
              </li>
              <li className="py-1.5">
                Calling off a date?{" "}
                <Link className={link} href="/legal/cancellations">
                  See how cancellations work
                </Link>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </main>
  );
}
