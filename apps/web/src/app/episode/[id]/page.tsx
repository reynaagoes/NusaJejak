import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, BookOpenText, Clock, ExternalLink, Eye, Play } from "lucide-react";
import { Container } from "@/components/ui";
import { EpisodeShareButton } from "@/components/episode-share-button";
import { YOUTUBE_URL } from "@/components/site-header";
import { getYouTubeChannelData, type YouTubeVideo } from "@/lib/youtube";
import { classifyVideoTopic, getRelatedVideos, getTopicMeta } from "@/lib/youtube-topics";
import {
  cleanDescriptionParagraphs,
  cleanExcerpt,
  estimateReadMinutes,
  extractHashtags,
  formatCompact,
  formatPublished,
  getHdThumbUrl,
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
  const paragraphs = cleanDescriptionParagraphs(video.description);
  const hashtags = extractHashtags(video.description);
  const readMinutes = estimateReadMinutes(video.description);
  const views = formatCompact(video.viewCount);
  const related = getRelatedVideos(video, yt.videos, 4);

  const [leadParagraph, ...restParagraphs] = paragraphs;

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

      {/* ---------- Pemutar Video ---------- */}
      <Container className="mt-8 sm:mt-10">
        <div
          className={cn(
            "relative overflow-hidden rounded-[24px] bg-ocean-900 shadow-[var(--shadow-card)] ring-1 ring-ocean-800/10",
            video.isShort ? "mx-auto aspect-[9/16] max-h-[76vh] max-w-sm" : "aspect-video w-full",
          )}
        >
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${video.id}?rel=0`}
            title={video.title}
            className="h-full w-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
          />
        </div>

        {/* Bar aksi minimalis */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-b border-ocean-800/10 pb-6">
          <div className="flex flex-wrap items-center gap-2.5">
            <a
              href={video.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-10 items-center gap-2 rounded-full bg-terracotta-500 px-5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-terracotta-600"
            >
              <Play className="size-3.5 fill-current" aria-hidden />
              Tonton di YouTube
            </a>
            <EpisodeShareButton title={video.title} />
          </div>
          <a
            href={YOUTUBE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-ocean-800/75 transition-colors hover:text-terracotta-600 sm:text-sm"
          >
            Subscribe @{yt.handle} <ExternalLink className="size-3.5" aria-hidden />
          </a>
        </div>
      </Container>

      {/* ---------- Pembahasan / Artikel ---------- */}
      <Container className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0 max-w-[68ch]">
          <div className="mb-5 flex items-center gap-2">
            <BookOpenText className="size-5 text-terracotta-500" aria-hidden />
            <h2 className="text-xl font-extrabold text-ocean-800">Ringkasan &amp; Pembahasan</h2>
          </div>

          {paragraphs.length === 0 ? (
            <p className="rounded-2xl border border-ocean-800/10 bg-white p-6 text-sm leading-relaxed text-ink-muted">
              Deskripsi tertulis untuk episode ini belum tersedia. Langsung tonton videonya di atas untuk penjelasan lengkap!
            </p>
          ) : (
            <div className="space-y-5 text-[15px] leading-[1.85] text-ink/90 sm:text-base">
              {leadParagraph && (
                <p className="border-l-4 border-terracotta-500 bg-white/80 py-3 pl-5 pr-4 text-base font-medium leading-[1.75] text-ocean-800 sm:text-lg">
                  {leadParagraph}
                </p>
              )}
              {restParagraphs.map((para, idx) => (
                <p key={idx}>{para}</p>
              ))}
            </div>
          )}

          {hashtags.length > 0 && (
            <div className="mt-8 flex flex-wrap gap-2 border-t border-ocean-800/10 pt-6">
              {hashtags.map((tag) => (
                <Link
                  key={tag}
                  href={`/jelajahi?q=${encodeURIComponent(tag)}`}
                  className="rounded-full border border-ocean-800/15 bg-white px-3 py-1 text-xs font-semibold text-ocean-800/80 transition-colors hover:border-terracotta-500 hover:text-terracotta-600"
                >
                  #{tag}
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Sidebar ringkas & minimalis */}
        <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-2xl border border-ocean-800/10 bg-white p-5 shadow-[var(--shadow-card)]">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-terracotta-600">
              Topik Bahasan
            </p>
            <h3 className="mt-1.5 text-lg font-extrabold text-ocean-800">{topic.label}</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">{topic.shortDesc}</p>
            <Link
              href={`/jelajahi?topik=${topic.id}`}
              className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-terracotta-600 hover:underline"
            >
              Lihat semua di {topic.shortLabel} <ArrowRight className="size-3.5" aria-hidden />
            </Link>
          </div>

          <div className="rounded-2xl border border-ocean-800/10 bg-ocean-900 p-5 text-white">
            <div className="flex items-center gap-3">
              <div className="relative size-11 shrink-0 overflow-hidden rounded-xl bg-terracotta-500 ring-2 ring-sunny-400">
                <Image src="/mascot.png" alt="Maskot Hanya Mau Tau" fill sizes="44px" className="object-cover" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-extrabold">Hanya Mau Tau</p>
                <p className="text-xs text-ocean-100/75">Pertanyaan sepele, bikin mikir.</p>
              </div>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-ocean-100/80">
              Suka pembahasan seperti ini? Cek juga video &amp; Shorts terbaru lainnya langsung di channel kami.
            </p>
            <Link
              href="/#nusantara"
              className="mt-4 inline-flex h-9 w-full items-center justify-center rounded-full bg-sunny-400 px-4 text-xs font-extrabold text-ocean-900 transition-colors hover:bg-sunny-500"
            >
              Jelajahi lewat Peta
            </Link>
          </div>
        </aside>
      </Container>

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
