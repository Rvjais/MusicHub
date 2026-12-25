/**
 * Business details shown across the website: the one place to edit them.
 * Anything left as "" is simply not shown, so the site never displays a
 * made-up address or number.
 */
export const SITE: Record<
  | "name" | "legalName" | "email" | "phone" | "whatsapp"
  | "address" | "hours" | "grievanceOfficer" | "policiesUpdated",
  string
> = {
  name: "MehfilAdda",
  /** Registered business name, used in the legal pages and footer. */
  legalName: "",
  /** e.g. "hello@yourdomain.in". Turns on the contact form. */
  email: "",
  /** Shown as typed, e.g. "+91 98XXX XXXXX". */
  phone: "",
  /** Digits only with country code, e.g. "9198XXXXXXXX". */
  whatsapp: "",
  /** Postal address, one line. */
  address: "",
  /** e.g. "Monday to Saturday, 10 am to 7 pm". */
  hours: "",
  /** Required by India's IT Rules once the platform is live. */
  grievanceOfficer: "",
  /** Shown at the top of every policy. Update when the text changes. */
  policiesUpdated: "23 December 2026",
};

export const BUSINESS_NAME: string = SITE.legalName || SITE.name;

export const CITIES = [
  "Ludhiana",
  "Chandigarh",
  "Amritsar",
  "Jalandhar",
  "Patiala",
  "Mohali",
  "Bathinda",
];

export const NAV_LINKS = [
  { href: "/#acts", label: "Acts" },
  { href: "/#how", label: "How it works" },
  { href: "/#sos", label: "SOS cover" },
  { href: "/#performers", label: "For artists" },
  { href: "/contact", label: "Contact" },
];

export const LEGAL_LINKS = [
  { href: "/legal/terms", label: "Terms of use" },
  { href: "/legal/privacy", label: "Privacy policy" },
  { href: "/legal/cancellations", label: "Cancellations and refunds" },
  { href: "/legal/artist-terms", label: "Artist terms" },
  { href: "/legal/guidelines", label: "Community guidelines" },
];

export function getSiteUrl(): string {
  return (
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL &&
      `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`) ||
    "https://music-hub-swart.vercel.app"
  );
}
