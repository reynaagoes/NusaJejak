import { Router } from "express";
import {
  eventCreateSchema,
  eventQuerySchema,
  eventRegistrationSchema,
  eventUpdateSchema,
} from "@nusajejak/shared";
import type { Limiters } from "../app.js";
import type { Container } from "../container.js";
import { currentUser, requireAuth, requireRole } from "../middleware/auth.js";
import { parse } from "../middleware/validate.js";

export function eventRoutes(c: Container, limiters: Limiters) {
  const r = Router();

  r.get("/", async (req, res) => {
    res.json(await c.events.list(parse(eventQuerySchema, req.query)));
  });

  /** Kegiatan milik penyelenggara (harus sebelum /:id). */
  r.get("/mine", requireRole("CONTRIBUTOR", "ADMIN"), async (req, res) => {
    res.json({ items: await c.events.mine(currentUser(req)) });
  });

  /** Riwayat pendaftaran pengguna yang sedang masuk. */
  r.get("/registrations/mine", requireAuth, async (req, res) => {
    res.json({ items: await c.events.myRegistrations(currentUser(req)) });
  });

  r.get("/:id", async (req, res) => {
    res.json(await c.events.detail(String(req.params.id), req.user));
  });

  r.post("/", requireRole("CONTRIBUTOR", "ADMIN"), limiters.forms, async (req, res) => {
    const input = parse(eventCreateSchema, req.body);
    res.status(201).json(await c.events.create(currentUser(req), input));
  });

  r.patch("/:id", requireRole("CONTRIBUTOR", "ADMIN"), async (req, res) => {
    const input = parse(eventUpdateSchema, req.body);
    res.json(await c.events.update(currentUser(req), String(req.params.id), input));
  });

  r.post("/:id/register", requireAuth, limiters.forms, async (req, res) => {
    const input = parse(eventRegistrationSchema, req.body);
    res.status(201).json(await c.events.register(currentUser(req), String(req.params.id), input));
  });

  r.delete("/:id/register", requireAuth, async (req, res) => {
    await c.events.cancelMyRegistration(currentUser(req), String(req.params.id));
    res.status(204).end();
  });

  r.get("/:id/registrations", requireRole("CONTRIBUTOR", "ADMIN"), async (req, res) => {
    res.json({ items: await c.events.registrations(currentUser(req), String(req.params.id)) });
  });

  return r;
}
