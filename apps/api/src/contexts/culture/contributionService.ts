import type { z } from "zod";
import type { ContentStatus, contributionSchema, ModerationInput } from "@nusajejak/shared";
import { badRequest, conflict, notFound } from "../../lib/errors.js";
import type { Db } from "../../lib/prisma.js";
import type { AuthUser } from "../../middleware/auth.js";
import { toContributionDTO } from "./mappers.js";

type ContributionInput = z.output<typeof contributionSchema>;
const destSelect = { select: { id: true, name: true, slug: true } } as const;

export class ContributionService {
  constructor(private db: Db) {}

  async submit(user: AuthUser, input: ContributionInput) {
    const d = await this.db.destination.findUnique({ where: { id: input.destinationId } });
    if (!d || !d.isPublished) throw badRequest("Destinasi tidak valid", { field: "destinationId" });
    const c = await this.db.culturalContribution.create({
      data: { ...input, imageUrl: input.imageUrl ?? null, contributorId: user.id },
      include: { destination: destSelect },
    });
    return toContributionDTO(c);
  }

  async mine(user: AuthUser) {
    const rows = await this.db.culturalContribution.findMany({
      where: { contributorId: user.id },
      include: { destination: destSelect },
      orderBy: { createdAt: "desc" },
    });
    return rows.map(toContributionDTO);
  }

  async adminList(status?: ContentStatus) {
    const rows = await this.db.culturalContribution.findMany({
      where: status ? { status } : {},
      include: { destination: destSelect, contributor: { select: { id: true, name: true } } },
      orderBy: [{ status: "asc" }, { createdAt: "desc" }],
      take: 200,
    });
    return rows.map(toContributionDTO);
  }

  /**
   * Moderasi: PUBLISHED -> membuat/menampilkan CulturalStory publik;
   * REJECTED -> menyembunyikan cerita bila sebelumnya sudah terbit.
   */
  async moderate(admin: AuthUser, id: string, input: ModerationInput) {
    return this.db.$transaction(async (tx) => {
      const c = await tx.culturalContribution.findUnique({ where: { id }, include: { story: true } });
      if (!c) throw notFound("Kontribusi tidak ditemukan");
      if (c.status === input.status) throw conflict(`Kontribusi sudah berstatus ${input.status}`);
      const updated = await tx.culturalContribution.update({
        where: { id },
        data: { status: input.status, reviewNote: input.reviewNote ?? null, reviewedById: admin.id, reviewedAt: new Date() },
        include: { destination: destSelect, contributor: { select: { id: true, name: true } } },
      });
      if (input.status === "PUBLISHED") {
        if (c.story) {
          await tx.culturalStory.update({ where: { id: c.story.id }, data: { isHidden: false } });
        } else {
          await tx.culturalStory.create({
            data: {
              destinationId: c.destinationId,
              authorId: c.contributorId,
              contributionId: c.id,
              title: c.title,
              body: c.body,
              source: c.source,
              imageUrl: c.imageUrl,
            },
          });
        }
      } else if (c.story) {
        await tx.culturalStory.update({ where: { id: c.story.id }, data: { isHidden: true } });
      }
      return toContributionDTO(updated);
    });
  }
}
