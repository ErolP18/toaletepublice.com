import type { Toilet } from "@/lib/types";
import { SITE_ORIGIN, toiletPageUrl } from "@/lib/toilet-url";

function JsonLd({ data }: { data: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      // `<` escapat ca textul din bază să nu poată închide tagul script.
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}

export function WebSiteJsonLd() {
  return (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@type": "WebSite",
        name: "Toalete Publice",
        alternateName: "toaletepublice.com",
        url: SITE_ORIGIN,
        inLanguage: "ro",
        description: "Harta toaletelor publice din România.",
      }}
    />
  );
}

export function ToiletJsonLd({ toilet }: { toilet: Toilet }) {
  return (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@type": "PublicToilet",
        name: toilet.name,
        url: toiletPageUrl(toilet.id),
        address: {
          "@type": "PostalAddress",
          ...(toilet.address ? { streetAddress: toilet.address } : {}),
          addressLocality: toilet.city,
          addressRegion: toilet.county,
          addressCountry: "RO",
        },
        geo: { "@type": "GeoCoordinates", latitude: toilet.lat, longitude: toilet.lng },
        isAccessibleForFree: toilet.free,
        ...(toilet.photo
          ? { image: toilet.photo.startsWith("/") ? `${SITE_ORIGIN}${toilet.photo}` : toilet.photo }
          : {}),
      }}
    />
  );
}
