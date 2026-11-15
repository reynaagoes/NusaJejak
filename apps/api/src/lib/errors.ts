export class AppError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details?: unknown,
  ) {
    super(message);
  }
}

export const badRequest = (message: string, details?: unknown) =>
  new AppError(400, "BAD_REQUEST", message, details);
export const unauthorized = (message = "Silakan masuk terlebih dahulu") =>
  new AppError(401, "UNAUTHORIZED", message);
export const forbidden = (message = "Anda tidak memiliki akses untuk tindakan ini") =>
  new AppError(403, "FORBIDDEN", message);
export const notFound = (message = "Data tidak ditemukan") => new AppError(404, "NOT_FOUND", message);
export const conflict = (message: string) => new AppError(409, "CONFLICT", message);

/** Galat dari penyedia eksternal — tidak pernah dibocorkan mentah ke klien. */
export class IntegrationError extends Error {
  constructor(
    public provider: string,
    public kind: "timeout" | "rate_limited" | "http" | "network" | "invalid_response" | "offline",
    message: string,
    public httpStatus?: number,
  ) {
    super(message);
  }
}
