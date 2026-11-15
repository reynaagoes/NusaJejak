/**
 * Referensi sejarah eksternal (Wikipedia) untuk destinasi.
 * Konten Wikipedia ditampilkan sebagai "referensi eksternal" beratribusi,
 * bukan sebagai narasi resmi platform — tidak pernah diterbitkan otomatis sebagai CulturalStory.
 */
import type { Destination } from "@prisma/client";
import type { WikipediaReferenceDTO } from "@nusajejak/shared";
import { SingleFlight } from "../../lib/cache.js";
import { IntegrationError } from "../../lib/errors.js";
import { logger } from "../../lib/logger.js";
import type { Db } from "../../lib/prisma.js";
import type { WikipediaAdapter } from "../../integrations/wikipedia.js";

const FRESH_MS = 7 * 24 * 3600_000;
const NOT_FOUND_MS = 24 * 3600_000;
const PROVIDER = "wikipedia";

export class ReferenceService {
  private flight = new SingleFlight();
  private notFoundUntil = new Map<string, number>();
  constructor(
    private db: Db,
    private wiki: WikipediaAdapter,
  ) {}

  async forDestination(d: Destination): Promise<WikipediaReferenceDTO> {
    const stored = await this.db.externalSource.findUnique({
      where: { destinationId_provider: { destinationId: d.id, provider: PROVIDER } },
    });
    if (stored && Date.now() - stored.fetchedAt.getTime() < FRESH_MS) return fromRow(stored);
    if ((this.notFoundUntil.get(d.id) ?? 0) > Date.now()) return notFoundDTO();

    try {
      const art = await this.flight.do(d.id, () =>
        this.wiki.findArticle({ title: d.wikipediaTitle, lang: d.wikipediaLang, searchTerm: d.name }),
      );
      if (!art) {
        this.notFoundUntil.set(d.id, Date.now() + NOT_FOUND_MS);
        return stored ? fromRow(stored) : notFoundDTO();
      }
      const row = await this.db.externalSource.upsert({
        where: { destinationId_provider: { destinationId: d.id, provider: PROVIDER } },
        create: { destinationId: d.id, provider: PROVIDER, ...art, fetchedAt: new Date() },
        update: { ...art, fetchedAt: new Date() },
      });
      return fromRow(row);
    } catch (e) {
      logger.warn("wikipedia_reference_failed", { destinationId: d.id, kind: (e as IntegrationError).kind });
      if (stored) return { ...fromRow(stored), message: "Menampilkan salinan tersimpan; Wikipedia sedang tidak dapat dihubungi." };
      return { status: "unavailable", message: "Referensi Wikipedia sementara tidak tersedia." };
    }
  }
}

function fromRow(r: {
  title: string;
  extract: string;
  url: string;
  lang: string;
  thumbnailUrl: string | null;
  license: string;
  fetchedAt: Date;
}): WikipediaReferenceDTO {
  return {
    status: "ok",
    title: r.title,
    extract: r.extract,
    url: r.url,
    lang: r.lang,
    thumbnailUrl: r.thumbnailUrl,
    license: r.license,
    fetchedAt: r.fetchedAt.toISOString(),
  };
}

const notFoundDTO = (): WikipediaReferenceDTO => ({
  status: "not_found",
  message: "Belum ada artikel Wikipedia yang sesuai untuk destinasi ini.",
});
