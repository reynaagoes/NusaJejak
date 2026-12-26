/**
 * Helper pemformatan & parser terstruktur konten YouTube (aman dipakai di server maupun klien).
 * Memisahkan deskripsi mentah menjadi: paragraf pembahasan, chapters (timestamp),
 * referensi sains, kredit & lisensi, serta hashtag.
 */

export interface EpisodeChapter {
  time: string;
  seconds: number;
  title: string;
}

export interface ParsedDescription {
  paragraphs: string[];
  chapters: EpisodeChapter[];
  references: string[];
  credits: string[];
  hashtags: string[];
}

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
    if (clean.length >= 8) break;
  }
  return clean;
}

function parseTimestampToSeconds(ts: string): number {
  const parts = ts.split(":").map(Number);
  if (parts.some((p) => Number.isNaN(p))) return 0;
  if (parts.length === 3) return parts[0]! * 3600 + parts[1]! * 60 + parts[2]!;
  if (parts.length === 2) return parts[0]! * 60 + parts[1]!;
  return parts[0] ?? 0;
}

function stripLeadingEmojis(line: string): string {
  return line.replace(/^[\p{Extended_Pictographic}\uFE0F\u200D\s]+/gu, "").trim();
}

function isChapterHeader(line: string): boolean {
  const clean = stripLeadingEmojis(line).toUpperCase();
  return /^(CHAPTERS?|TIMESTAMPS?|DAFTAR ISI|BAB|TIMELINE)\b/.test(clean) && clean.length < 40;
}

function isReferenceHeader(line: string): boolean {
  const clean = stripLeadingEmojis(line).toUpperCase();
  return /^(REFERENSI|SUMBER|REFERENCES?|SOURCES?|DAFTAR PUSTAKA)\b/.test(clean) && clean.length < 60;
}

function isCreditHeader(line: string): boolean {
  const clean = stripLeadingEmojis(line).toUpperCase();
  return /^(ATTRIBUTION|KREDIT|CREDITS?|LISENSI|LICENSE|MUSIC|MUSIK)\b/.test(clean) && clean.length < 60;
}

const CHAPTER_LINE_RE = /^(\d{1,2}:\d{2}(?::\d{2})?)\s*(?:[-–—|•·]\s*)?(.+)$/;

/** Parser utama deskripsi YouTube -> paragraf, chapters, referensi, kredit, dan hashtag. */
export function parseStructuredDescription(raw: string): ParsedDescription {
  const result: ParsedDescription = {
    paragraphs: [],
    chapters: [],
    references: [],
    credits: [],
    hashtags: extractHashtags(raw),
  };

  if (!raw) return result;

  const lines = raw.replace(/\r\n/g, "\n").split("\n");
  type Section = "prose" | "chapters" | "references" | "credits";
  let section: Section = "prose";
  let proseBuffer: string[] = [];

  const flushProse = () => {
    const joined = proseBuffer
      .join(" ")
      .replace(/(\s+#[\p{L}\p{N}_]+)+\s*$/gu, "")
      .trim();
    if (joined) result.paragraphs.push(joined);
    proseBuffer = [];
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();

    if (!line) {
      flushProse();
      continue;
    }

    // Lewati baris yang murni berisi #hashtag
    if (/^(#[\p{L}\p{N}_]+\s*)+$/u.test(line)) {
      flushProse();
      continue;
    }

    // Lewati baris promo singkat
    if (/^(subscribe|follow|jangan lupa)/i.test(line) && line.length < 90) {
      continue;
    }

    // Deteksi perpindahan seksi dari heading
    if (isChapterHeader(line)) {
      flushProse();
      section = "chapters";
      continue;
    }
    if (isReferenceHeader(line)) {
      flushProse();
      section = "references";
      continue;
    }
    if (isCreditHeader(line)) {
      flushProse();
      section = "credits";
      continue;
    }

    // Deteksi baris timestamp meskipun tanpa heading CHAPTERS
    const chapterMatch = line.match(CHAPTER_LINE_RE);
    if (chapterMatch && (section === "chapters" || (section === "prose" && parseTimestampToSeconds(chapterMatch[1]!) >= 0 && result.chapters.length > 0))) {
      result.chapters.push({
        time: chapterMatch[1]!,
        seconds: parseTimestampToSeconds(chapterMatch[1]!),
        title: chapterMatch[2]!.trim(),
      });
      section = "chapters";
      continue;
    }

    if (section === "chapters") {
      // Baris tidak diawali timestamp -> kembali ke prose atau diabaikan bila header baru
      section = "prose";
      proseBuffer.push(line);
      continue;
    }

    if (section === "references") {
      const cleaned = line.replace(/^(?:\d+[.)]\s*|[-–—•·]\s*)/, "").trim();
      if (cleaned) result.references.push(cleaned);
      continue;
    }

    if (section === "credits") {
      const cleaned = line.replace(/^[-–—•·]\s*/, "").trim();
      if (cleaned) result.credits.push(cleaned);
      continue;
    }

    // Section === "prose"
    // Jika baris adalah item bernomor pendek setelah paragraf kosong, tetap rapikan
    proseBuffer.push(line);
  }

  flushProse();
  return result;
}

/** Hanya ambil paragraf prosa bersih (kompatibel dengan helper lama). */
export function cleanDescriptionParagraphs(raw: string): string[] {
  return parseStructuredDescription(raw).paragraphs;
}

/** Ringkasan 1 paragraf rapi untuk kartu (bebas hashtag spam & daftar chapter/kredit). */
export function cleanExcerpt(raw: string, maxLength = 155): string {
  const paras = parseStructuredDescription(raw).paragraphs;
  const text = paras.join(" ").replace(/\s+/g, " ").trim();
  if (!text) return "";
  if (text.length <= maxLength) return text;
  const cut = text.slice(0, maxLength);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > 60 ? cut.slice(0, lastSpace) : cut).trim()}…`;
}

/** Estimasi waktu baca artikel pembahasan (minimal 1 menit). */
export function estimateReadMinutes(raw: string): number {
  const parsed = parseStructuredDescription(raw);
  const text = [...parsed.paragraphs, ...parsed.references].join(" ");
  const words = text.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 180));
}

/** URL thumbnail resolusi tinggi untuk OpenGraph / hero fallback. */
export function getHdThumbUrl(videoId: string): string {
  return `https://i.ytimg.com/vi/${videoId}/maxresdefault.jpg`;
}
