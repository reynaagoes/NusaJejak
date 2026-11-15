import { Router } from "express";
import { favoriteSchema } from "@nusajejak/shared";
import type { Container } from "../container.js";
import { currentUser, requireAuth } from "../middleware/auth.js";
import { parse } from "../middleware/validate.js";

export function favoriteRoutes(c: Container) {
  const r = Router();
  r.use(requireAuth);

  r.get("/", async (req, res) => {
    res.json({ items: await c.favorites.list(currentUser(req).id) });
  });

  r.post("/", async (req, res) => {
    const { destinationId } = parse(favoriteSchema, req.body);
    res.status(201).json(await c.favorites.add(currentUser(req).id, destinationId));
  });

  r.delete("/:destinationId", async (req, res) => {
    await c.favorites.remove(currentUser(req).id, req.params.destinationId);
    res.status(204).end();
  });

  return r;
}
