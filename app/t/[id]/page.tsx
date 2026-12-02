import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import PublicMap from "@/components/PublicMap";
import { getToilet } from "@/lib/db/toilets";
import { ToiletJsonLd } from "@/lib/json-ld";
import { toiletPhotoExists } from "@/lib/photo";
import type { Toilet } from "@/lib/types";
import { isToiletId, toiletPageUrl, toiletPath } from "@/lib/toilet-url";

export const instant = false;

type PageProps = { params: Promise<{ id: string }> };

function fallbackMeta(): Metadata {
  return {
    title: "Toalete Publice — Harta României",
    robots: { index: false, follow: true },
  };
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  // Link invalid sau toaletă inexistentă: 404 real, nu harta goală cu 200.
  if (!isToiletId(id)) notFound();

  await connection();
  let toilet: Awaited<ReturnType<typeof getToilet>>;
  try {
    toilet = await getToilet(id);
  } catch {
    // Baza nu răspunde: afișăm harta, fără să marcăm pagina drept inexistentă.
    return fallbackMeta();
  }
  if (!toilet || toilet.status === "propunere") notFound();

  const place = toilet.address
    ? `${toilet.address}, ${toilet.city}, județul ${toilet.county}`
    : `${toilet.city}, județul ${toilet.county}`;
  const title = `${toilet.name} — ${toilet.city}`;
  const description = `Toaletă publică în ${place}. Hartă civică, gratuită.`;
  const url = toiletPageUrl(id);
  // Fără og:image dacă fișierul pozei lipsește de pe server (altfel previzualizarea e ruptă).
  const images = toilet.photo && (await toiletPhotoExists(toilet.photo)) ? [{ url: toilet.photo }] : undefined;

  return {
    title: `${title} | Toalete Publice`,
    description,
    alternates: { canonical: toiletPath(id) },
    openGraph: {
      title,
      description,
      url,
      siteName: "toaletepublice.com",
      locale: "ro_RO",
      type: "website",
      images,
    },
    twitter: {
      card: images ? "summary_large_image" : "summary",
      title,
      description,
    },
    robots: toilet.status === "confirmat" ? { index: true, follow: true } : { index: false, follow: true },
  };
}

export default async function ToiletPage({ params }: PageProps) {
  const { id } = await params;
  if (!isToiletId(id)) notFound();

  await connection();
  let structured: Toilet | null = null;
  try {
    const toilet = await getToilet(id);
    if (toilet?.status === "confirmat") {
      const photo = toilet.photo && (await toiletPhotoExists(toilet.photo)) ? toilet.photo : undefined;
      structured = { ...toilet, photo };
    }
  } catch {
    // Datele structurate sunt opționale; harta se afișează oricum.
  }

  return (
    <>
      {structured ? <ToiletJsonLd toilet={structured} /> : null}
      <PublicMap selectedId={id} />
    </>
  );
}
