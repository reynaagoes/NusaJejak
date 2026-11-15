import { Router, type Response } from "express";
import { loginSchema, registerSchema } from "@nusajejak/shared";
import type { Container } from "../container.js";
import { SESSION_COOKIE, SESSION_TTL_SECONDS, requireAuth, signSession } from "../middleware/auth.js";
import { parse } from "../middleware/validate.js";
import { toUserDTO } from "../contexts/culture/mappers.js";

export function authRoutes(c: Container) {
  const r = Router();

  const setSession = (res: Response, userId: string) => {
    res.cookie(SESSION_COOKIE, signSession(userId, c.cfg.JWT_SECRET), {
      httpOnly: true,
      sameSite: "lax",
      secure: c.cfg.COOKIE_SECURE,
      maxAge: SESSION_TTL_SECONDS * 1000,
      path: "/",
    });
  };

  r.post("/register", async (req, res) => {
    const input = parse(registerSchema, req.body);
    const user = await c.auth.register(input);
    setSession(res, user.id);
    res.status(201).json({ user });
  });

  r.post("/login", async (req, res) => {
    const input = parse(loginSchema, req.body);
    const user = await c.auth.login(input);
    setSession(res, user.id);
    res.json({ user });
  });

  r.post("/logout", (_req, res) => {
    res.clearCookie(SESSION_COOKIE, { path: "/", httpOnly: true, sameSite: "lax", secure: c.cfg.COOKIE_SECURE });
    res.status(204).end();
  });

  r.get("/me", requireAuth, async (req, res) => {
    const user = await c.db.user.findUniqueOrThrow({ where: { id: req.user!.id } });
    res.json({ user: toUserDTO(user) });
  });

  return r;
}
