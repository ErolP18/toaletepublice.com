import type { Metadata } from "next";
import PublicMap from "@/components/PublicMap";
import { WebSiteJsonLd } from "@/lib/json-ld";

export const instant = false;

// Canonical doar pe pagina principală; în layout era moștenit și de 404 și de alte pagini.
export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default function Home() {
  return (
    <>
      <WebSiteJsonLd />
      <PublicMap />
    </>
  );
}
