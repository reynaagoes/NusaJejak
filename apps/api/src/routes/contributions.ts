import { Router } from "express";
import { contributionSchema } from "@nusajejak/shared";
import type { Limiters } from "../app.js";
import type { Container } from "../container.js";
import { currentUser, requireRole } from "../middleware/auth.js";
import { parse } from "../middleware/validate.js";

export function contributionRoutes(c: Container, limiters: Limiters) {
  const r = Router();

  r.post("/", requireRole("CONTRIBUTOR", "ADMIN"), limiters.forms, async (req, res) => {
    const input = parse(contributionSchema, req.body);
    res.status(201).json(await c.contributions.submit(currentUser(req), input));
  });

  r.get("/mine", requireRole("CONTRIBUTOR", "ADMIN"), async (req, res) => {
    res.json({ items: await c.contributions.mine(currentUser(req)) });
  });

  return r;
}
