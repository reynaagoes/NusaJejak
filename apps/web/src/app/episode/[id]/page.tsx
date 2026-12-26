import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Clock, Eye } from "lucide-react";
import { Container } from "@/components/ui";
import { EpisodePlayerAndContent } from "@/components/episode-interactive";
import { getYouTubeChannelData, type YouTubeVideo } from "@/lib/youtube";
import { classifyVideoTopic, getRelatedVideos, getTopicMeta } from "@/lib/youtube-topics";
import {
  cleanExcerpt,
  estimateReadMinutes,
  formatCompact,
  formatPublished,
  getHdThumbUrl,
  parseStructuredDescription,
} from "@/lib/youtube-format";
import { cn } from "@/lib/cn";

export const dynamic = "force-dynamic";

type Params = Promise<{ id: string }>;

function findVideo(videos: YouTubeVideo[], id: string): YouTubeVideo | null {
  return videos.find((v) => v.id === id) ?? null;
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { id } = await params;
  const yt = await getYouTubeChannelData();
  const video = findVideo(yt.videos, id);

  if (!video) {
    return { title: "Pembahasan Tidak Ditemukan" };
  }

  const desc = cleanExcerpt(video.description, 160) || "Tonton video & baca pembahasan lengkap di Hanya Mau Tau.";
  const image = getHdThumbUrl(video.id);

  return {
    title: video.title,
    description: desc,
    openGraph: {
      title: video.title,
      description: desc,
      images: [{ url: image }],
      type: "article",
    },
  };
}

export default async function EpisodeDetailPage({ params }: { params: Params }) {
  const { id } = await params;
  const yt = await getYouTubeChannelData();
  const video = findVideo(yt.videos, id);

  if (!video) {
    notFound();
  }

  const topicId = classifyVideoTopic(video);
  const topic = getTopicMeta(topicId);
  const parsed = parseStructuredDescription(video.description);
  const readMinutes = estimateReadMinutes(video.description);
  const views = formatCompact(video.viewCount);
  const related = getRelatedVideos(video, yt.videos, 4);

  return (
    <article className="pb-12">
      {/* ---------- Header Editorial ---------- */}
      <div className="border-b border-ocean-800/10 bg-white/60">
        <Container className="py-8 sm:py-12">
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <Link
              href="/#video"
              className="inline-flex items-center gap-1.5 font-semibold text-ocean-800/80 transition-colors hover:text-terracotta-600"
            >
              <ArrowLeft className="size-4" aria-hidden /> Kembali ke Beranda
            </Link>
            <span className="text-ocean-800/25" aria-hidden>/</span>
            <Link
              href={`/jelajahi?topik=${topic.id}`}
              className="font-semibold text-terracotta-600 hover:underline"
            >
              {topic.label}
            </Link>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-2">
            <span
              className={cn(
                "rounded-full px-3 py-1 text-[11px] font-extrabold uppercase tracking-wide",
                video.isShort ? "bg-sunny-400 text-ocean-900" : "bg-ocean-800 text-white",
              )}
            >
              {video.isShort ? "Shorts" : "Video Panjang"}
            </span>
            <span className="rounded-full bg-ocean-50 px-3 py-1 text-[11px] font-bold text-terracotta-600">
              {topic.shortLabel}
            </span>
            {parsed.chapters.length > 0 && (
              <span className="rounded-full bg-cream-200 px-2.5 py-1 text-[11px] font-semibold text-ink-muted">
                {parsed.chapters.length} chapter
              </span>
            )}
            {video.durationLabel && (
              <span className="rounded-full bg-cream-200 px-2.5 py-1 text-[11px] font-semibold text-ink-muted">
                {video.durationLabel}
              </span>
            )}
          </div>

          <h1 className="mt-4 max-w-4xl text-2xl font-extrabold leading-[1.18] text-ocean-800 sm:text-4xl lg:text-[2.6rem]">
            {video.title}
          </h1>

          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-ink-muted sm:text-sm">
            <span>@{yt.handle}</span>
            {video.publishedAt && <span>{formatPublished(video.publishedAt)}</span>}
            <span className="inline-flex items-center gap-1.5">
              <Clock className="size-3.5" aria-hidden /> {readMinutes} mnt baca
            </span>
            {views && (
              <span className="inline-flex items-center gap-1.5">
                <Eye className="size-3.5" aria-hidden /> {views} tayangan
              </span>
            )}
          </div>
        </Container>
      </div>

      {/* ---------- Pemutar + Konten Terstruktur (Chapters, Referensi, Kredit) ---------- */}
      <EpisodePlayerAndContent video={video} handle={yt.handle} topic={topic} parsed={parsed} />

      {/* ---------- Episode & Pembahasan Terkait ---------- */}
      {related.length > 0 && (
        <section className="mt-20 border-t border-ocean-800/10 pt-14" aria-labelledby="terkait-h">
          <Container>
            <div className="mb-6 flex items-end justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-terracotta-600">Lanjut Kulik</p>
                <h2 id="terkait-h" className="mt-1 text-2xl font-extrabold text-ocean-800">Pembahasan Terkait</h2>
              </div>
              <Link href="/jelajahi" className="text-sm font-bold text-terracotta-600 hover:underline">
                Lihat semua →
              </Link>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {related.map((item) => {
                const itemTopic = getTopicMeta(classifyVideoTopic(item));
                return (
                  <Link
                    key={item.id}
                    href={`/episode/${item.id}`}
                    className="group flex flex-col overflow-hidden rounded-2xl border border-ocean-800/10 bg-white shadow-[var(--shadow-card)] transition-transform duration-300 hover:-translate-y-1"
                  >
                    <div className="relative aspect-video overflow-hidden bg-ocean-900">
                      <Image
                        src={item.thumbnailUrl}
                        alt={item.title}
                        fill
                        unoptimized
                        sizes="(min-width:1024px) 25vw, (min-width:640px) 50vw, 100vw"
                        className="object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                      <span
                        className={cn(
                          "absolute left-2.5 top-2.5 rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase",
                          item.isShort ? "bg-sunny-400 text-ocean-900" : "bg-ocean-900/85 text-white",
                        )}
                      >
                        {item.isShort ? "Shorts" : "Video"}
                      </span>
                    </div>
                    <div className="flex flex-1 flex-col p-4">
                      <span className="text-[11px] font-bold text-terracotta-600">{itemTopic.shortLabel}</span>
                      <h3 className="mt-1 line-clamp-2 text-sm font-bold leading-snug text-ocean-800 group-hover:text-terracotta-600">
                        {item.title}
                      </h3>
                      <span className="mt-auto pt-3 text-xs font-semibold text-ink-muted">
                        {formatPublished(item.publishedAt)}
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </Container>
        </section>
      )}
    </article>
  );
}
