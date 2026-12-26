import Link from "next/link";
import { ArrowRight, BookOpenText, Clock } from "lucide-react";
import type { YouTubeVideo } from "@/lib/youtube";
import { classifyVideoTopic, getTopicMeta } from "@/lib/youtube-topics";
import { cleanDescriptionParagraphs, cleanExcerpt, estimateReadMinutes, formatPublished } from "@/lib/youtube-format";
import { HdThumb } from "./hd-thumb";

/**
 * Sekmen editorial minimalis "Artikel & Pembahasan".
 * Mengambil deskripsi nyata dari video/Shorts @HanyaMauTau yang paling informatif
 * lalu merangkainya menjadi 1 cerita utama + 3 kartu bacaan ringkas.
 */
export function DiscussionSection({ videos }: { videos: YouTubeVideo[] }) {
  // Prioritaskan video yang punya deskripsi kaya agar artikel benar-benar enak dibaca
  const ranked = [...videos]
    .filter((v) => cleanDescriptionParagraphs(v.description).join(" ").length >= 60)
    .sort((a, b) => {
      // Sedikit prioritaskan video panjang untuk kartu lead
      const aScore = (a.isShort ? 0 : 120) + Math.min(400, cleanDescriptionParagraphs(a.description).join(" ").length);
      const bScore = (b.isShort ? 0 : 120) + Math.min(400, cleanDescriptionParagraphs(b.description).join(" ").length);
      return bScore - aScore;
    });

  const picked = ranked.length > 0 ? ranked.slice(0, 4) : videos.slice(0, 4);
  if (picked.length === 0) return null;

  const [lead, ...others] = picked;
  if (!lead) return null;

  const leadTopic = getTopicMeta(classifyVideoTopic(lead));
  const leadRead = estimateReadMinutes(lead.description);
  const leadExcerpt = cleanExcerpt(lead.description, 220);

  return (
    <div className="space-y-6">
      {/* ---------- Artikel Utama (Lead Editorial Split) ---------- */}
      <Link
        href={`/episode/${lead.id}`}
        className="group grid overflow-hidden rounded-[26px] border border-ocean-800/10 bg-white shadow-[var(--shadow-card)] transition-transform duration-300 hover:-translate-y-0.5 lg:grid-cols-[1.1fr_1fr]"
      >
        <div className="relative aspect-video overflow-hidden bg-ocean-900 lg:aspect-auto lg:min-h-[300px]">
          <HdThumb
            videoId={lead.id}
            alt={lead.title}
            fallbackUrl={lead.thumbnailUrl}
            sizes="(min-width:1024px) 52vw, 100vw"
            className="transition-transform duration-500 group-hover:scale-105"
          />
          <span className="absolute left-4 top-4 rounded-full bg-sunny-400 px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-ocean-900 shadow-sm">
            Pembahasan Pilihan
          </span>
        </div>

        <div className="flex flex-col justify-center p-6 sm:p-8 lg:p-10">
          <div className="flex flex-wrap items-center gap-3 text-xs font-bold text-terracotta-600">
            <span>{leadTopic.label}</span>
            <span className="text-ocean-800/25" aria-hidden>•</span>
            <span className="inline-flex items-center gap-1 font-medium text-ink-muted">
              <Clock className="size-3.5" aria-hidden /> {leadRead} mnt baca
            </span>
          </div>

          <h3 className="mt-3 text-xl font-extrabold leading-snug text-ocean-800 transition-colors group-hover:text-terracotta-600 sm:text-2xl">
            {lead.title}
          </h3>

          {leadExcerpt && (
            <p className="mt-3 text-sm leading-relaxed text-ink-muted sm:text-[15px]">{leadExcerpt}</p>
          )}

          <div className="mt-6 flex items-center justify-between gap-4 border-t border-ocean-800/10 pt-4">
            <span className="text-xs font-medium text-ink-muted">{formatPublished(lead.publishedAt)}</span>
            <span className="inline-flex items-center gap-1.5 text-sm font-bold text-ocean-800 group-hover:text-terracotta-600">
              Baca pembahasan <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
            </span>
          </div>
        </div>
      </Link>

      {/* ---------- 3 Artikel Pembahasan Pendukung ---------- */}
      {others.length > 0 && (
        <div className="grid gap-5 md:grid-cols-3">
          {others.map((item) => {
            const topic = getTopicMeta(classifyVideoTopic(item));
            const readMin = estimateReadMinutes(item.description);
            const excerpt = cleanExcerpt(item.description, 125);
            return (
              <Link
                key={item.id}
                href={`/episode/${item.id}`}
                className="group flex flex-col rounded-2xl border border-ocean-800/10 bg-white p-5 shadow-[var(--shadow-card)] transition-all duration-300 hover:-translate-y-1 hover:border-terracotta-500/50"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="rounded-full bg-ocean-50 px-2.5 py-0.5 font-bold text-terracotta-600">
                    {topic.shortLabel}
                  </span>
                  <span className="inline-flex items-center gap-1 text-ink-muted">
                    <Clock className="size-3" aria-hidden /> {readMin} mnt
                  </span>
                </div>

                <h3 className="mt-3 line-clamp-2 text-base font-extrabold leading-snug text-ocean-800 transition-colors group-hover:text-terracotta-600">
                  {item.title}
                </h3>

                {excerpt && (
                  <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-ink-muted sm:text-[13px]">
                    {excerpt}
                  </p>
                )}

                <div className="mt-auto flex items-center justify-between gap-2 pt-4 text-xs">
                  <span className="text-ink-muted">{formatPublished(item.publishedAt)}</span>
                  <span className="inline-flex items-center gap-1 font-bold text-ocean-800 group-hover:text-terracotta-600">
                    <BookOpenText className="size-3.5" aria-hidden /> Baca
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
