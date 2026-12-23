import type { Metadata } from "next";
import { Anek_Gurmukhi, Plus_Jakarta_Sans } from "next/font/google";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { getAppLaunchUrl } from "@/lib/artists";
import { getSiteUrl } from "@/lib/site";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

/** Display face drawn for Punjabi and Latin together, so ਮਹਿਫ਼ਿਲ and
 * "MehfilAdda" sit in the same voice. */
const anek = Anek_Gurmukhi({
  variable: "--font-display",
  subsets: ["latin", "gurmukhi"],
  axes: ["wdth"],
});

const TITLE = "MehfilAdda | Book singers, DJs, bands and dhol in Punjab";
const DESCRIPTION =
  "Find and book singers, DJs, live bands, dhol players and bhangra groups for weddings, parties and shows across Punjab. Watch them perform before you book.";

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: { default: TITLE, template: "%s | MehfilAdda" },
  description: DESCRIPTION,
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    type: "website",
    locale: "en_IN",
    siteName: "MehfilAdda",
    images: [{ url: "/og-image.png", width: 1200, height: 630, alt: "MehfilAdda" }],
  },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${anek.variable} scroll-smooth antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{if(localStorage.getItem('showwale-theme')==='dark'){document.documentElement.classList.add('dark')}}catch(e){}" +
              // Opening animation: once per tab, home page only, never with reduced motion.
              "try{var s=sessionStorage,k='mehfiladda-boot';if(s.getItem(k)||location.pathname!=='/'||matchMedia('(prefers-reduced-motion: reduce)').matches){document.documentElement.classList.add('boot-done')}s.setItem(k,'1')}catch(e){}",
          }}
        />
      </head>
      <body className="min-h-screen text-ink font-sans selection:bg-[#E11D48] selection:text-white overflow-x-hidden">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-white focus:px-5 focus:py-3 focus:text-sm focus:font-bold focus:text-[#1C1418]"
        >
          Skip to content
        </a>
        <SiteHeader
          appUrl={getAppLaunchUrl("/")}
          artistSignupUrl={getAppLaunchUrl("/register?role=artist")}
        />
        {children}
        <SiteFooter />
      </body>
    </html>
  );
}
