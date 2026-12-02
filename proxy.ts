import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { adminBasePath, isUnderPath } from "@/lib/admin-path";
import { sessionCookie, verifySessionToken } from "@/lib/auth";
import { requestHost } from "@/lib/origin";
import { parseToiletPath } from "@/lib/toilet-url";
import { updateSupabaseSession } from "@/lib/supabase/session";

function copyCookies(from: NextResponse, to: NextResponse) {
  for (const cookie of from.cookies.getAll()) {
    to.cookies.set(cookie.name, cookie.value);
  }
  return to;
}

function noIndex(response: NextResponse) {
  response.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
  return response;
}

function notFound() {
  return noIndex(
    new NextResponse("Not Found", {
      status: 404,
      headers: { "content-type": "text/plain; charset=utf-8" },
    }),
  );
}

const CANONICAL_HOST = "toaletepublice.com";

const INVALID_TOILET_HTML = `<!doctype html><html lang="ro"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>Pagina nu există — Toalete Publice</title><style>body{margin:0;min-height:100vh;display:grid;place-content:center;gap:12px;padding:24px 16px;text-align:center;font-family:"IBM Plex Sans","Segoe UI",sans-serif;background:#f4efe4;color:#17211f}h1{margin:0;font-size:1.6rem;font-weight:600}a{color:#f4efe4;background:#1b4d46;padding:12px 16px;border-radius:4px;text-decoration:none;justify-self:center}</style></head><body><h1>Pagina nu există</h1><p>Linkul către această toaletă nu este valid.</p><a href="/">Înapoi la hartă</a></body></html>`;

export async function proxy(request: NextRequest) {
  // www.toaletepublice.com servea aceeași pagină cu 200 (conținut duplicat): redirect permanent.
  if (requestHost(request).split(":")[0].toLowerCase() === `www.${CANONICAL_HOST}`) {
    const target = new URL(`${request.nextUrl.pathname}${request.nextUrl.search}`, `https://${CANONICAL_HOST}`);
    return NextResponse.redirect(target, 308);
  }

  // /t/<ceva invalid>: 404 real. Pagina /t/[id] e parțial prerandată și începe streamingul
  // cu 200 înainte ca notFound() să ruleze, deci verificarea de format se face aici.
  if (request.nextUrl.pathname.startsWith("/t/") && !parseToiletPath(request.nextUrl.pathname)) {
    return noIndex(
      new NextResponse(INVALID_TOILET_HTML, {
        status: 404,
        headers: { "content-type": "text/html; charset=utf-8" },
      }),
    );
  }

  const baseResponse = await updateSupabaseSession(request);
  const { pathname } = request.nextUrl;
  const base = adminBasePath();

  if (base !== "/admin" && isUnderPath(pathname, "/admin")) {
    return notFound();
  }

  let internalPath = pathname;
  const onPublicAdmin = isUnderPath(pathname, base);
  if (onPublicAdmin) {
    internalPath = `/admin${pathname.slice(base.length)}` || "/admin";
    if (internalPath === "/admin/") internalPath = "/admin";
  }

  const isAdminUi = isUnderPath(internalPath, "/admin");
  const isAdminApi = pathname.startsWith("/api/admin/") || pathname === "/api/geocode/maps";
  if (!isAdminUi && !isAdminApi) return baseResponse;

  const isLogin =
    internalPath === "/admin/login" || pathname.startsWith("/api/admin/login");

  async function finish(response: NextResponse) {
    return noIndex(copyCookies(baseResponse, response));
  }

  if (isLogin) {
    if (onPublicAdmin && pathname !== internalPath) {
      const url = request.nextUrl.clone();
      url.pathname = internalPath;
      return finish(NextResponse.rewrite(url, { request }));
    }
    return noIndex(baseResponse);
  }

  const ok = await verifySessionToken(request.cookies.get(sessionCookie.name)?.value);
  if (ok) {
    if (onPublicAdmin && pathname !== internalPath) {
      const url = request.nextUrl.clone();
      url.pathname = internalPath;
      return finish(NextResponse.rewrite(url, { request }));
    }
    return noIndex(baseResponse);
  }

  if (pathname.startsWith("/api/")) {
    return noIndex(NextResponse.json({ error: "Neautorizat" }, { status: 401 }));
  }

  const login = new URL(request.url);
  login.pathname = `${base}/login`;
  login.search = "";
  login.searchParams.set("next", pathname);
  return finish(NextResponse.redirect(login));
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|mjs|css)$).*)",
  ],
};
