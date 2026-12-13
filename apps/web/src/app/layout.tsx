import type { Metadata } from "next";
import { JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const plusJakartaDisplay = Plus_Jakarta_Sans({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["700", "800"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  weight: ["500", "700"],
});

export const metadata: Metadata = {
  title: "ShowWale — Book Verified Punjab Artists, Stage Reels & Urgent SOS",
  description:
    "Search Punjab Singers, DJs, Live Bands, Dhol Squads & Comedians across Ludhiana, Chandigarh, Amritsar, Jalandhar & Patiala. Watch live Reels and launch the booking app.",
  openGraph: {
    title: "ShowWale — Punjab Live Artist Booking & Urgent SOS",
    description:
      "Browse verified artists, watch stage Reels, and launch directly into bookings & 90-second SOS rescue.",
    type: "website",
    locale: "en_IN",
    siteName: "ShowWale",
    images: ["/brand-logo.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${plusJakartaDisplay.variable} ${jetbrainsMono.variable} scroll-smooth antialiased`}
    >
      <body className="min-h-screen bg-[#F5F7FA] text-[#0F172A] font-sans selection:bg-[#1B5EFF] selection:text-white overflow-x-hidden">
        {children}
      </body>
    </html>
  );
}
