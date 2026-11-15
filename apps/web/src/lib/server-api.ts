import "server-only";
import { cookies } from "next/headers";

const API = process.env.API_INTERNAL_URL ?? "http://localhost:4000";

export class ServerApiError extends Error {
  constructor(public status: number) {
    super(`API ${status}`);
  }
}

/** Fetch dari Server Component; meneruskan cookie sesi agar data personal (mis. status favorit) ikut. */
export async function serverApi<T>(path: string, opts: { auth?: boolean; revalidate?: number } = {}): Promise<T> {
  const headers: Record<string, string> = {};
  if (opts.auth) {
    const jar = await cookies();
    const session = jar.get("nj_session");
    if (session) headers.cookie = `nj_session=${session.value}`;
  }
  const res = await fetch(`${API}${path}`, {
    headers,
    ...(opts.auth ? { cache: "no-store" as const } : { next: { revalidate: opts.revalidate ?? 30 } }),
  });
  if (!res.ok) throw new ServerApiError(res.status);
  return res.json() as Promise<T>;
}

/** Versi aman: mengembalikan null bila API gagal (untuk bagian halaman yang opsional). */
export async function serverApiSafe<T>(path: string, opts?: { auth?: boolean; revalidate?: number }): Promise<T | null> {
  try {
    return await serverApi<T>(path, opts);
  } catch {
    return null;
  }
}
