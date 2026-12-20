import type { ReactNode } from "react";
import { ACTIVE_SOCIAL_LINKS, type SocialPlatform } from "@showwale/shared";

/** 24×24 outline glyphs, drawn with the current text colour. */
const GLYPHS: Record<SocialPlatform, ReactNode> = {
  instagram: (
    <>
      <rect x="2" y="2" width="20" height="20" rx="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <path d="M17.5 6.5h.01" />
    </>
  ),
  facebook: (
    <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
  ),
  youtube: (
    <>
      <path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17" />
      <path d="m10 15 5-3-5-3z" />
    </>
  ),
  x: (
    <path
      transform="translate(2.4 2.4) scale(0.8)"
      fill="currentColor"
      stroke="none"
      d="M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z"
    />
  ),
  whatsapp: (
    <>
      <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" />
      <path
        transform="translate(7.3 6.9) scale(0.42)"
        fill="currentColor"
        stroke="none"
        d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"
      />
    </>
  ),
  linkedin: (
    <>
      <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
      <rect x="2" y="9" width="4" height="12" />
      <circle cx="4" cy="4" r="2" />
    </>
  ),
};

/**
 * Round glass buttons linking to MehfilAdda's social profiles.
 * The links live in packages/shared/src/social.ts; renders nothing until at
 * least one is filled in.
 */
export function SocialLinks({ className = "" }: { className?: string }) {
  if (ACTIVE_SOCIAL_LINKS.length === 0) return null;

  return (
    <ul
      aria-label="MehfilAdda on social media"
      className={`flex flex-wrap items-center gap-2.5 ${className}`}
    >
      {ACTIVE_SOCIAL_LINKS.map((link) => (
        <li key={link.platform}>
          <a
            href={link.url}
            target="_blank"
            rel="noopener noreferrer me"
            aria-label={`MehfilAdda on ${link.label} (opens in a new tab)`}
            title={link.label}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[var(--divider)] bg-[var(--chip)] text-ink transition duration-200 hover:-translate-y-0.5 hover:border-[#E11D48] hover:text-accent sm:h-10 sm:w-10"
          >
            <svg
              viewBox="0 0 24 24"
              aria-hidden
              className="h-[18px] w-[18px]"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              {GLYPHS[link.platform]}
            </svg>
          </a>
        </li>
      ))}
    </ul>
  );
}
