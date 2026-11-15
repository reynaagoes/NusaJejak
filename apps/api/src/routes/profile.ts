import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { profileUpdateSchema, registerSchema } from "@nusajejak/shared";
import type { Container } from "../container.js";
import { badRequest, conflict } from "../lib/errors.js";
import { currentUser, requireAuth } from "../middleware/auth.js";
import { parse } from "../middleware/validate.js";
import { toUserDTO } from "../contexts/culture/mappers.js";

const passwordChangeSchema = z.object({
  currentPassword: z.string().min(1, "Kata sandi lama wajib diisi"),
  newPassword: registerSchema.shape.password,
});

export function profileRoutes(c: Container) {
  const r = Router();
  r.use(requireAuth);

  r.get("/", async (req, res) => {
    const id = currentUser(req).id;
    const [user, favorites, contributions, registrations] = await Promise.all([
      c.db.user.findUniqueOrThrow({ where: { id } }),
      c.db.favorite.count({ where: { userId: id } }),
      c.db.culturalContribution.count({ where: { contributorId: id } }),
      c.db.eventRegistration.count({ where: { userId: id, status: "CONFIRMED" } }),
    ]);
    res.json({ user: toUserDTO(user), stats: { favorites, contributions, registrations } });
  });

  r.patch("/", async (req, res) => {
    const input = parse(profileUpdateSchema, req.body);
    const user = await c.db.user.update({
      where: { id: currentUser(req).id },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.phone !== undefined ? { phone: input.phone || null } : {}),
      },
    });
    res.json({ user: toUserDTO(user) });
  });

  /** Wisatawan dapat meningkatkan perannya menjadi Kontributor Lokal. Peran Admin tidak dapat diambil sendiri. */
  r.post("/become-contributor", async (req, res) => {
    const me = currentUser(req);
    if (me.role !== "TRAVELER") throw conflict("Akun Anda sudah memiliki peran kontributor/admin");
    const user = await c.db.user.update({ where: { id: me.id }, data: { role: "CONTRIBUTOR" } });
    res.json({ user: toUserDTO(user) });
  });

  r.post("/password", async (req, res) => {
    const input = parse(passwordChangeSchema, req.body);
    const user = await c.db.user.findUniqueOrThrow({ where: { id: currentUser(req).id } });
    if (!(await bcrypt.compare(input.currentPassword, user.passwordHash))) {
      throw badRequest("Kata sandi lama salah", { fields: { currentPassword: "Kata sandi lama salah" } });
    }
    await c.db.user.update({ where: { id: user.id }, data: { passwordHash: await bcrypt.hash(input.newPassword, 12) } });
    res.status(204).end();
  });

  return r;
}
