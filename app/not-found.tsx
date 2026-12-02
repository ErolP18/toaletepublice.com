import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Pagina nu există — Toalete Publice",
  description: "Pagina căutată nu există pe toaletepublice.com.",
  robots: { index: false, follow: true },
};

export default function NotFound() {
  return (
    <main className="not-found">
      <h1>Pagina nu există</h1>
      <p>Linkul poate fi greșit sau toaleta a fost scoasă de pe hartă.</p>
      <Link href="/" className="primary">
        Înapoi la hartă
      </Link>
    </main>
  );
}
