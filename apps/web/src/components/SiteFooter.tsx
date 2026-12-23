import Image from "next/image";
import Link from "next/link";
import { getAppLaunchUrl } from "@/lib/artists";
import { BUSINESS_NAME, CITIES, LEGAL_LINKS, SITE } from "@/lib/site";
import { SocialLinks } from "./SocialLinks";

const linkClass =
  "inline-block py-1.5 text-sm text-ink-soft transition-colors hover:text-white";

function Column({
  title,
  links,
}: {
  title: string;
  links: { href: string; label: string }[];
}) {
  return (
    <div>
      <h2 className="text-sm font-bold text-ink">{title}</h2>
      <ul className="mt-3">
        {links.map((l) => (
          <li key={l.label}>
            {/^(\/legal|\/about|\/contact|\/#)/.test(l.href) ? (
              <Link href={l.href} className={linkClass}>
                {l.label}
              </Link>
            ) : (
              <a href={l.href} className={linkClass}>
                {l.label}
              </a>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function SiteFooter() {
  const contact = [
    SITE.email && { href: `mailto:${SITE.email}`, label: SITE.email },
    SITE.phone && {
      href: `tel:${SITE.phone.replace(/[^+\d]/g, "")}`,
      label: SITE.phone,
    },
    SITE.whatsapp && {
      href: `https://wa.me/${SITE.whatsapp}`,
      label: "WhatsApp us",
    },
  ].filter((c): c is { href: string; label: string } => Boolean(c));

  return (
    <footer className="on-dark relative z-20 overflow-hidden bg-wine">
      <div className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-[1.3fr_2fr]">
          <div>
            <Link href="/" className="inline-flex items-center gap-3">
              <Image
                src="/brand-logo.png"
                alt=""
                width={44}
                height={44}
                className="h-11 w-11 rounded-xl object-cover"
              />
              <span className="translate-y-[0.12em] font-display text-3xl font-extrabold leading-none tracking-tight text-ink">
                MehfilAdda
              </span>
            </Link>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted">
              Live entertainment for weddings, parties and shows across Punjab.
              Working in {CITIES.slice(0, -1).join(", ")} and {CITIES.at(-1)}.
            </p>
            {SITE.address && (
              <address className="mt-4 max-w-sm text-sm not-italic leading-relaxed text-muted">
                {SITE.address}
              </address>
            )}
            <SocialLinks className="mt-6" />
          </div>

          <div className="grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-4">
            <Column
              title="Book"
              links={[
                { href: getAppLaunchUrl("/"), label: "Find an artist" },
                { href: getAppLaunchUrl("/manager/reels"), label: "Watch Reels" },
                { href: "/#how", label: "How it works" },
                { href: "/#sos", label: "SOS cover" },
              ]}
            />
            <Column
              title="Perform"
              links={[
                {
                  href: getAppLaunchUrl("/register?role=artist"),
                  label: "List your act",
                },
                { href: "/#performers", label: "Why join" },
                { href: "/legal/artist-terms", label: "Artist terms" },
                { href: getAppLaunchUrl("/login"), label: "Sign in" },
              ]}
            />
            <Column
              title="Company"
              links={[
                { href: "/about", label: "About us" },
                { href: "/contact", label: "Contact" },
                { href: "/#faq", label: "Questions" },
                ...contact,
              ]}
            />
            <Column
              title="Legal"
              links={LEGAL_LINKS.filter((l) => l.label !== "Artist terms")}
            />
          </div>
        </div>

        <p
          lang="pa"
          aria-hidden
          className="mt-14 select-none whitespace-nowrap text-center font-display text-[16vw] font-extrabold leading-[1.15] text-white/[0.055] xl:text-[14rem]"
        >
          ਮਹਿਫ਼ਿਲ ਅੱਡਾ
        </p>
      </div>

      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-6 text-xs text-muted sm:flex-row sm:justify-between sm:px-6 lg:px-8">
          <p>
            © {new Date().getFullYear()} {BUSINESS_NAME}. All rights reserved.
          </p>
          <p>Punjab, India</p>
        </div>
      </div>
    </footer>
  );
}
