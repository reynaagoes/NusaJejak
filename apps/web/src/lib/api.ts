import type { ApiErrorBody } from "@nusajejak/shared";

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public fields?: Record<string, string>,
  ) {
    super(message);
  }
}

/** Panggilan API dari browser (origin sama via rewrite Next.js; cookie ikut terkirim). */
export async function api<T>(path: string, init: RequestInit & { json?: unknown } = {}): Promise<T> {
  const { json, headers, ...rest } = init;
  let res: Response;
  try {
    res = await fetch(path, {
      ...rest,
      credentials: "include",
      headers: { ...(json !== undefined ? { "Content-Type": "application/json" } : {}), ...headers },
      body: json !== undefined ? JSON.stringify(json) : rest.body,
    });
  } catch {
    throw new ApiError(0, "NETWORK", "Tidak dapat terhubung ke server. Periksa koneksi Anda.");
  }
  if (res.status === 204) return undefined as T;
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    const err = (body as ApiErrorBody | null)?.error;
    const fields = (err?.details as { fields?: Record<string, string> } | undefined)?.fields;
    throw new ApiError(res.status, err?.code ?? "ERROR", err?.message ?? "Terjadi kesalahan", fields);
  }
  return body as T;
}

export const errorMessage = (e: unknown) => (e instanceof Error ? e.message : "Terjadi kesalahan");
