import { Acts } from "@/components/Acts";
import { ArtistSpotlight } from "@/components/ArtistSpotlight";
import { BootScreen } from "@/components/BootScreen";
import { Faq, FAQS } from "@/components/Faq";
import { Hero } from "@/components/Hero";
import { HowItWorks } from "@/components/HowItWorks";
import { Occasions } from "@/components/Occasions";
import { Performers } from "@/components/Performers";
import { SosCover } from "@/components/SosCover";
import { StageCanvas } from "@/components/StageCanvas";
import { getAppLaunchUrl, getFeaturedArtists } from "@/lib/artists";
import { getSiteUrl, SITE } from "@/lib/site";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const { artists, source } = await getFeaturedArtists();
  const appUrl = getAppLaunchUrl("/");
  const signupUrl = getAppLaunchUrl("/register?role=artist");

  const structuredData = [
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: SITE.name,
      url: getSiteUrl(),
      logo: `${getSiteUrl()}/brand-logo.png`,
      areaServed: "Punjab, India",
      ...(SITE.email ? { email: SITE.email } : {}),
      ...(SITE.phone ? { telephone: SITE.phone } : {}),
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: FAQS.map((f) => ({
        "@type": "Question",
        name: f.q,
        acceptedAnswer: { "@type": "Answer", text: f.a },
      })),
    },
  ];

  return (
    <>
      <BootScreen />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
        }}
      />
      {/* Fixed 3D layer: above the photos, below the copy */}
      <StageCanvas />
      <main id="main">
        <Hero appUrl={appUrl} artistSignupUrl={signupUrl} />
        <Occasions />
        <Acts />
        <HowItWorks appUrl={appUrl} />
        <ArtistSpotlight
          artists={artists}
          appUrl={appUrl}
          sample={source === "showcase"}
        />
        <SosCover sosUrl={getAppLaunchUrl("/manager/sos")} />
        <Performers signupUrl={signupUrl} />
        <Faq />
      </main>
    </>
  );
}
