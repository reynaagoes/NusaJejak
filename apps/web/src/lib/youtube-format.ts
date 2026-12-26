/**
 * Helper pemformatan konten YouTube (aman dipakai di server maupun klien).
 * Membersihkan deskripsi mentah menjadi paragraf pembahasan yang rapi & minimalis.
 */

export function formatCompact(n?: number): string | null {
  if (n == null || Number.isNaN(n)) return null;
  return new Intl.NumberFormat("id-ID", { notation: "compact", maximumFractionDigits: 1 }).format(n);
}

export function formatPublished(iso: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
}

export function extractHashtags(raw: string): string[] {
  const matches = raw.match(/#[\p{L}\p{N}_]+/gu) ?? [];
  const seen = new Set<string>();
  const clean: string[] = [];
  for (const tag of matches) {
    const normalized = tag.toLowerCase();
    if (normalized === "#shorts" || normalized === "#short" || seen.has(normalized)) continue;
    seen.add(normalized);
    clean.push(tag.slice(1));
    if (clean.length >= 6) break;
  }
  return clean;
}

/**
 * Pisahkan deskripsi YouTube menjadi paragraf bersih:
 * - membuang baris yang isinya hanya hashtag atau tautan sosmed berulang
 * - membuang tanda kutip pembuka/penutup tunggal berlebih bila ada
 */
export function cleanDescriptionParagraphs(raw: string): string[] {
  if (!raw) return [];
  const normalized = raw.replace(/\r\n/g, "\n").trim();
  const blocks = normalized
    .split(/\n{2,}/)
    .map((b) =>
      b
        .split("\n")
        .map((line) => line.trim())
        .filter((line) => {
          if (!line) return false;
          // Lewati baris yang hanya berisi #hashtag
          if (/^(#[\p{L}\p{N}_]+\s*)+$/u.test(line)) return false;
          // Lewati baris link kosong/promo pendek berlabel subscribe/follow
          if (/^(subscribe|follow|jangan lupa)/i.test(line) && line.length < 90) return false;
          return true;
        })
        .join(" ")
        // Bersihkan hashtag yang menempel di ujung kalimat
        .replace(/(\s+#[\p{L}\p{N}_]+)+\s*$/gu, "")
        .trim(),
    )
    .filter((b) => b.length > 0);

  return blocks;
}

/** Ringkasan 1 paragraf rapi untuk kartu (bebas hashtag spam). */
export function cleanExcerpt(raw: string, maxLength = 155): string {
  const paras = cleanDescriptionParagraphs(raw);
  const text = paras.join(" ").replace(/\s+/g, " ").trim();
  if (!text) return "";
  if (text.length <= maxLength) return text;
  const cut = text.slice(0, maxLength);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > 60 ? cut.slice(0, lastSpace) : cut).trim()}…`;
}

/** Estimasi waktu baca artikel pembahasan (minimal 1 menit). */
export function estimateReadMinutes(raw: string): number {
  const text = cleanDescriptionParagraphs(raw).join(" ");
  const words = text.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 180));
}

/** URL thumbnail resolusi tinggi untuk OpenGraph / hero fallback. */
export function getHdThumbUrl(videoId: string): string {
  return `https://i.ytimg.com/vi/${videoId}/maxresdefault.jpg`;
}
