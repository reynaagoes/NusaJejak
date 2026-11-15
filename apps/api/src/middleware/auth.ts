import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import type { Role } from "@nusajejak/shared";
import { forbidden, unauthorized } from "../lib/errors.js";
import type { Db } from "../lib/prisma.js";

export const SESSION_COOKIE = "nj_session";
export const SESSION_TTL_SECONDS = 7 * 24 * 3600;

export interface AuthUser {
  id: string;
  role: Role;
  name: string;
  email: string;
}

declare module "express-serve-static-core" {
  interface Request {
    user?: AuthUser;
  }
}

export function signSession(userId: string, secret: string) {
  return jwt.sign({ sub: userId }, secret, { algorithm: "HS256", expiresIn: SESSION_TTL_SECONDS });
}

/**
 * Membaca sesi dari cookie httpOnly (atau header Bearer untuk klien API) dan
 * memuat ulang pengguna dari basis data agar perubahan peran/penghapusan akun langsung berlaku.
 */
export function loadSession(db: Db, secret: string) {
  return async (req: Request, _res: Response, next: NextFunction) => {
    const header = req.headers.authorization;
    const token =
      (req.cookies?.[SESSION_COOKIE] as string | undefined) ??
      (header?.startsWith("Bearer ") ? header.slice(7) : undefined);
    if (!token) return next();
    try {
      const payload = jwt.verify(token, secret, { algorithms: ["HS256"] }) as { sub?: string };
      if (payload.sub) {
        const u = await db.user.findUnique({
          where: { id: payload.sub },
          select: { id: true, role: true, name: true, email: true },
        });
        if (u) req.user = u;
      }
    } catch {
      /* token tidak valid/kedaluwarsa -> dianggap anonim */
    }
    next();
  };
}

export function requireAuth(req: Request, _res: Response, next: NextFunction) {
  if (!req.user) return next(unauthorized());
  next();
}

export function requireRole(...roles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) return next(unauthorized());
    if (!roles.includes(req.user.role)) return next(forbidden());
    next();
  };
}

/** Untuk handler setelah requireAuth. */
export function currentUser(req: Request): AuthUser {
  if (!req.user) throw unauthorized();
  return req.user;
}
