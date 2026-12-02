import type { MetadataRoute } from "next";

// Calea reală a panoului de administrare (NEXT_PUBLIC_ADMIN_PATH) nu se pune aici:
// robots.txt e public și ar dezvălui adresa panoului. Panoul trimite oricum
// X-Robots-Tag: noindex din proxy.ts.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/api/admin"],
    },
    sitemap: "https://toaletepublice.com/sitemap.xml",
  };
}
