/**
 * Seed idempoten: dapat dijalankan berulang kali.
 * Akun demo memakai kata sandi dari env SEED_DEMO_PASSWORD (tidak di-hardcode untuk production).
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { destinations, events, stories, SAMPLE_NOTICE } from "./seed-data";

const prisma = new PrismaClient();

async function main() {
  const password = process.env.SEED_DEMO_PASSWORD ?? (process.env.NODE_ENV === "production" ? undefined : "Demo12345");
  if (!password) throw new Error("Set SEED_DEMO_PASSWORD untuk membuat akun demo di production");
  const passwordHash = await bcrypt.hash(password, 12);

  const users = {
    admin: { email: "admin@nusajejak.test", name: "Admin NusaJejak (Demo)", role: "ADMIN" as const },
    contributor: { email: "kontributor@nusajejak.test", name: "Komunitas Contoh (Demo)", role: "CONTRIBUTOR" as const },
    traveler: { email: "wisatawan@nusajejak.test", name: "Wisatawan Demo", role: "TRAVELER" as const },
  };
  const ids: Record<string, string> = {};
  for (const [key, u] of Object.entries(users)) {
    const row = await prisma.user.upsert({
      where: { email: u.email },
      create: { ...u, passwordHash },
      update: { name: u.name, role: u.role, passwordHash },
    });
    ids[key] = row.id;
  }

  const destIds: Record<string, string> = {};
  for (const d of destinations) {
    const row = await prisma.destination.upsert({
      where: { slug: d.slug },
      create: { ...d, isSample: true },
      update: { ...d, isSample: true },
    });
    destIds[d.slug] = row.id;
    await prisma.destinationImage.deleteMany({ where: { destinationId: row.id } });
    await prisma.destinationImage.create({
      data: { destinationId: row.id, url: d.coverImageUrl, credit: d.coverCredit, caption: d.name, sortOrder: 0 },
    });
  }

  // Kegiatan & cerita contoh dibuat ulang setiap seed agar tanggal selalu di masa depan.
  await prisma.culturalEvent.deleteMany({ where: { isSample: true } });
  const now = new Date();
  for (const e of events) {
    const startAt = new Date(now);
    startAt.setDate(startAt.getDate() + e.startInDays);
    startAt.setHours(e.startHour, 0, 0, 0);
    const endAt = new Date(startAt.getTime() + e.durationHours * 3600_000);
    await prisma.culturalEvent.create({
      data: {
        organizerId: ids.contributor!,
        destinationId: destIds[e.destinationSlug]!,
        title: e.title,
        description: `${e.description}\n\n${SAMPLE_NOTICE}`,
        meetingPoint: e.meetingPoint,
        startAt,
        endAt,
        capacity: e.capacity,
        status: "PUBLISHED",
        isSample: true,
      },
    });
  }

  for (const s of stories) {
    const destinationId = destIds[s.destinationSlug]!;
    const existing = await prisma.culturalStory.findFirst({ where: { destinationId, title: s.title } });
    if (existing) continue;
    const contribution = await prisma.culturalContribution.create({
      data: {
        contributorId: ids.contributor!,
        destinationId,
        title: s.title,
        body: s.body,
        source: s.source,
        status: "PUBLISHED",
        reviewedById: ids.admin,
        reviewedAt: now,
        reviewNote: "Disetujui sebagai data contoh.",
      },
    });
    await prisma.culturalStory.create({
      data: {
        destinationId,
        authorId: ids.contributor,
        contributionId: contribution.id,
        title: s.title,
        body: s.body,
        source: s.source,
      },
    });
  }

  // Satu kontribusi menunggu moderasi, untuk demonstrasi alur admin.
  const pendingTitle = "[Contoh] Pengalaman Menyeberang ke Pulau Penyengat";
  if (!(await prisma.culturalContribution.findFirst({ where: { title: pendingTitle } }))) {
    await prisma.culturalContribution.create({
      data: {
        contributorId: ids.contributor!,
        destinationId: destIds["pulau-penyengat"]!,
        title: pendingTitle,
        body: "Ini adalah contoh kiriman yang masih menunggu moderasi admin. Penyeberangan dilakukan dengan perahu motor dari pelabuhan di Tanjungpinang. Setibanya di pulau, pengunjung dapat berjalan kaki menuju masjid dan kompleks makam.",
        source: "Konten contoh (demonstrasi).",
        status: "PENDING",
      },
    });
  }

  console.log(`Seed selesai: ${destinations.length} destinasi, ${events.length} kegiatan contoh, akun demo:`);
  for (const u of Object.values(users)) console.log(`  - ${u.email} (${u.role})`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
