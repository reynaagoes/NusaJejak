import type { ZodTypeAny, z } from "zod";
import { badRequest } from "../lib/errors.js";

/** Validasi input dengan Zod; galat dikembalikan dalam format field -> pesan. */
export function parse<S extends ZodTypeAny>(schema: S, data: unknown): z.output<S> {
  const r = schema.safeParse(data);
  if (!r.success) {
    const fields: Record<string, string> = {};
    for (const issue of r.error.issues) {
      const key = issue.path.join(".") || "_";
      fields[key] ??= issue.message;
    }
    throw badRequest("Data yang dikirim tidak valid", { fields });
  }
  return r.data;
}
