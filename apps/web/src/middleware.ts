import { NextResponse, type NextRequest } from "next/server";

/**
 * Proteksi rute di sisi web: halaman privat memerlukan cookie sesi.
 * Otorisasi sebenarnya (validasi token & peran) tetap dilakukan server API.
 */
const PROTECTED = ["/favorit", "/profil", "/dasbor", "/kontribusi"];

export function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  if (PROTECTED.some((p) => pathname === p || pathname.startsWith(`${p}/`)) && !req.cookies.has("nj_session")) {
    const url = req.nextUrl.clone();
    url.pathname = "/masuk";
    url.search = `?next=${encodeURIComponent(pathname + search)}`;
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = { matcher: ["/favorit/:path*", "/profil/:path*", "/dasbor/:path*", "/kontribusi/:path*"] };
