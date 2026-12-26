"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, BookOpenText, ExternalLink, Eye, Film, Play, Radio, Smartphone, X } from "lucide-react";
import type { YouTubeChannelData, YouTubeVideo } from "@/lib/youtube";
import { classifyVideoTopic, getTopicMeta } from "@/lib/youtube-topics";
import { cleanExcerpt, estimateReadMinutes, formatCompact, formatPublished } from "@/lib/youtube-format";
import { cn } from "@/lib/cn";

type Filter = "all" | "shorts" | "videos";

/**
 * Thumbnail cerdas dengan fallback otomatis:
 * maxresdefault.jpg -> sddefault.jpg -> hqdefault.jpg.
 * Mendeteksi juga placeholder abu-abu 120x90 dari YouTube saat maxres tidak tersedia.
 * Untuk Shorts yang fallback ke 4:3 hqdefault/sddefault, skala diperbesar halus agar
 * bebas bar hitam kiri-kanan (pillarboxing).
 */
function YouTubeThumb({ video, isShortCard }: { video: YouTubeVideo; isShortCard: boolean }) {
  const candidates = useMemo(() => {
    const list = [
      `https://i.ytimg.com/vi/${video.id}/maxresdefault.jpg`,
      `https://i.ytimg.com/vi/${video.id}/sddefault.jpg`,
      `https://i.ytimg.com/vi/${video.id}/hqdefault.jpg`,
    ];
    if (video.thumbnailUrl && !list.includes(video.thumbnailUrl)) {
      list.push(video.thumbnailUrl);
    }
    return list;
  }, [video.id, video.thumbnailUrl]);

  const [idx, setIdx] = useState(0);
  const src = candidates[Math.min(idx, candidates.length - 1)]!;
  const isFourByThreeFallback = src.includes("hqdefault.jpg") || src.includes("sddefault.jpg");

  const advance = () => {
    setIdx((prev) => (prev < candidates.length - 1 ? prev + 1 : prev));
  };

  return (
    <Image
      src={src}
      alt={video.title}
      fill
      unoptimized
      sizes={
        isShortCard
          ? "(min-width:1024px) 25vw, (min-width:640px) 33vw, 50vw"
          : "(min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw"
      }
      onError={advance}
      onLoad={(e) => {
        const img = e.currentTarget;
        if (img.naturalWidth === 120 && img.naturalHeight === 90 && idx < candidates.length - 1) {
          advance();
        }
      }}
      className={cn(
        "object-cover transition-transform duration-300",
        isShortCard
          ? isFourByThreeFallback
            ? "scale-[1.36] group-hover:scale-[1.42]"
            : "group-hover:scale-105"
          : isFourByThreeFallback
            ? "scale-[1.18] group-hover:scale-[1.24]"
            : "group-hover:scale-105",
      )}
    />
  );
}

function VideoCard({ v, onPlay, variant }: { v: YouTubeVideo; onPlay: (v: YouTubeVideo) => void; variant: "short" | "video" }) {
  const isShortCard = variant === "short";
  const views = formatCompact(v.viewCount);
  const topic = getTopicMeta(classifyVideoTopic(v));
  const excerpt = cleanExcerpt(v.description, isShortCard ? 85 : 130);
  const readMin = estimateReadMinutes(v.description);

  return (
    <article className="group flex flex-col overflow-hidden rounded-[22px] border border-ocean-800/10 bg-white shadow-[var(--shadow-card)] transition-transform duration-300 hover:-translate-y-1">
      <button
        type="button"
        onClick={() => onPlay(v)}
        className={cn(
          "relative w-full overflow-hidden bg-ocean-900 text-left focus-visible:outline-none",
          isShortCard ? "aspect-[4/5]" : "aspect-video",
        )}
        aria-label={`Putar ${v.title}`}
      >
        <YouTubeThumb video={v} isShortCard={isShortCard} />

        {/* Overlay tipis hanya saat hover supaya teks & wajah thumbnail tetap bersih */}
        <div className="absolute inset-0 bg-ocean-900/0 transition-colors duration-200 group-hover:bg-ocean-900/15" aria-hidden />

        {/* Badge format di pojok kiri-atas */}
        <div className="absolute left-2.5 top-2.5 flex gap-1.5">
          {v.isShort ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-sunny-400 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-ocean-900 shadow-sm">
              Shorts
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full bg-ocean-900/85 px-2.5 py-0.5 text-[10px] font-bold text-white backdrop-blur">
              Video 16:9
            </span>
          )}
        </div>

        {/* Durasi di pojok kiri-bawah */}
        {v.durationLabel && (
          <span className="absolute bottom-2.5 left-2.5 rounded-md bg-ocean-900/85 px-1.5 py-0.5 text-[11px] font-bold text-white backdrop-blur">
            {v.durationLabel}
          </span>
        )}

        {/* Tombol Play oranye ringkas di pojok kanan-bawah (tidak menutupi tengah thumbnail) */}
        <span
          className="absolute bottom-2.5 right-2.5 grid size-9 place-items-center rounded-full bg-terracotta-500 text-white shadow-md ring-2 ring-white/80 transition-transform duration-200 group-hover:scale-110 group-hover:bg-terracotta-600"
          aria-hidden
        >
          <Play className="ml-0.5 size-4 fill-current" />
        </span>
      </button>

      <div className="flex flex-1 flex-col p-4">
        <div className="mb-1.5 flex items-center justify-between gap-2 text-[11px]">
          <span className="font-bold text-terracotta-600">{topic.shortLabel}</span>
          <span className="text-ink-muted">{formatPublished(v.publishedAt)}</span>
        </div>

        <Link
          href={`/episode/${v.id}`}
          className="line-clamp-2 text-sm font-bold leading-snug text-ocean-800 transition-colors hover:text-terracotta-600 sm:text-[15px]"
        >
          {v.title}
        </Link>

        {!isShortCard && excerpt && (
          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-ink-muted">{excerpt}</p>
        )}

        <div className="mt-auto flex items-center justify-between gap-2 border-t border-ocean-800/8 pt-3 text-xs">
          <Link
            href={`/episode/${v.id}`}
            className="inline-flex items-center gap-1 font-bold text-ocean-800 transition-colors hover:text-terracotta-600"
          >
            <BookOpenText className="size-3.5 text-terracotta-500" aria-hidden />
            {isShortCard ? "Bahasan" : `Baca (${readMin} mnt)`}
          </Link>
          <span className="flex items-center gap-2.5 text-ink-muted">
            {views && (
              <span className="inline-flex items-center gap-1 font-medium">
                <Eye className="size-3.5" aria-hidden /> {views}
              </span>
            )}
            <a
              href={v.url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Buka ${v.title} di YouTube`}
              className="inline-flex items-center gap-1 font-semibold hover:text-terracotta-600"
            >
              <ExternalLink className="size-3.5" aria-hidden />
            </a>
          </span>
        </div>
      </div>
    </article>
  );
}

export function YouTubeChannelSection({ data }: { data: YouTubeChannelData }) {
  const [filter, setFilter] = useState<Filter>("all");
  const [active, setActive] = useState<YouTubeVideo | null>(null);

  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActive(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active]);

  const shorts = data.videos.filter((v) => v.isShort);
  const longVideos = data.videos.filter((v) => !v.isShort);

  const subsLabel = formatCompact(data.subscriberCount);
  const totalLabel = formatCompact(data.videoCount);

  return (
    <div className="space-y-6">
      {/* ---------- Bar status channel ---------- */}
      <div className="flex flex-col gap-4 rounded-[24px] border-2 border-ocean-800/10 bg-white p-5 shadow-[var(--shadow-card)] sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <Image
            src={data.avatarUrl || "/mascot.png"}
            alt={data.title}
            width={56}
            height={56}
            unoptimized={Boolean(data.avatarUrl)}
            className="size-14 rounded-2xl bg-terracotta-500 object-cover ring-2 ring-ocean-800/15"
          />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-lg font-extrabold text-ocean-800">{data.title}</h3>
              <span
                className={cn(
                  "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold",
                  data.source === "api"
                    ? "bg-teal-500/15 text-teal-700"
                    : data.source === "rss"
                      ? "bg-sunny-400/35 text-ocean-900"
                      : "bg-cream-200 text-ink-muted",
                )}
              >
                <Radio className="size-3" aria-hidden />
                {data.source === "api"
                  ? "Live YouTube API"
                  : data.source === "rss"
                    ? "Feed Publik RSS"
                    : "Menunggu Koneksi API"}
              </span>
            </div>
            <p className="mt-0.5 text-sm text-ink-muted">
              @{data.handle}
              {subsLabel ? ` · ${subsLabel} subscriber` : ""}
              {totalLabel ? ` · ${totalLabel} video` : ""}
            </p>
          </div>
        </div>

        <a
          href={data.channelUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-full bg-ocean-800 px-5 text-sm font-bold text-white transition-colors hover:bg-ocean-700"
        >
          <Play className="size-3.5 fill-current" aria-hidden />
          Buka Channel
        </a>
      </div>

      {/* ---------- Konten Video / Shorts ---------- */}
      {data.source === "none" ? (
        <div className="rounded-[24px] border-2 border-dashed border-ocean-800/20 bg-ocean-50/70 p-6 sm:p-8">
          <h3 className="text-lg font-extrabold text-ocean-800">Hubungkan ke YouTube API Kamu</h3>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-muted">
            {data.setupHint}
          </p>
          <div className="mt-4 rounded-2xl bg-ocean-900 p-4 font-mono text-xs text-cream-100">
            <p className="text-sunny-400"># Tambahkan di file apps/web/.env.local</p>
            <p className="mt-1">YOUTUBE_CHANNEL_ID=&quot;UC...&quot;</p>
            <p>YOUTUBE_HANDLE=&quot;HanyaMauTau&quot;</p>
            <p className="mt-2 text-ocean-100/70"># Opsional (untuk statistik &amp; durasi penuh):</p>
            <p>YOUTUBE_API_KEY=&quot;AIzaSy...&quot;</p>
          </div>
          <div className="mt-5 flex flex-wrap gap-3">
            <a
              href={data.channelUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-10 items-center gap-2 rounded-full bg-terracotta-500 px-5 text-sm font-bold text-white hover:bg-terracotta-600"
            >
              <ExternalLink className="size-4" aria-hidden />
              Lihat @HanyaMauTau di YouTube
            </a>
          </div>
        </div>
      ) : data.videos.length === 0 ? (
        <div className="rounded-[24px] border border-ocean-800/10 bg-white p-8 text-center">
          <p className="font-bold text-ocean-800">Belum ada video atau Shorts yang bisa ditampilkan.</p>
          <p className="mt-1 text-sm text-ink-muted">Pastikan channel @{data.handle} memiliki video publik.</p>
        </div>
      ) : (
        <>
          {/* Filter Semua / Shorts / Video */}
          <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Filter video YouTube">
            {(
              [
                { id: "all", label: `Semua (${data.videos.length})` },
                { id: "videos", label: `Video (${longVideos.length})` },
                { id: "shorts", label: `Shorts (${shorts.length})` },
              ] as const
            ).map((tab) => {
              const selected = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setFilter(tab.id)}
                  className={cn(
                    "rounded-full px-4 py-2 text-sm font-bold transition-all",
                    selected
                      ? "bg-terracotta-500 text-white shadow-sm"
                      : "border border-ocean-800/15 bg-white text-ocean-800 hover:bg-ocean-50",
                  )}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Tab Semua: dipisah jelas menjadi Video Panjang & Shorts agar tidak terasa duplikat */}
          {filter === "all" && (
            <div className="space-y-10">
              {longVideos.length > 0 && (
                <div className="space-y-4">
                  <div className="flex items-center gap-2">
                    <Film className="size-5 text-terracotta-500" aria-hidden />
                    <h4 className="text-lg font-extrabold text-ocean-800">Video Panjang</h4>
                    <span className="rounded-full bg-ocean-50 px-2.5 py-0.5 text-xs font-bold text-ocean-800">
                      {longVideos.length}
                    </span>
                  </div>
                  <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    {longVideos.slice(0, 9).map((v) => (
                      <VideoCard key={v.id} v={v} onPlay={setActive} variant="video" />
                    ))}
                  </div>
                </div>
              )}

              {shorts.length > 0 && (
                <div className="space-y-4">
                  <div className="flex items-center gap-2">
                    <Smartphone className="size-5 text-terracotta-500" aria-hidden />
                    <h4 className="text-lg font-extrabold text-ocean-800">Shorts</h4>
                    <span className="rounded-full bg-sunny-400/50 px-2.5 py-0.5 text-xs font-bold text-ocean-900">
                      {shorts.length}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                    {shorts.slice(0, 8).map((v) => (
                      <VideoCard key={v.id} v={v} onPlay={setActive} variant="short" />
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {filter === "videos" && (
            longVideos.length === 0 ? (
              <p className="rounded-2xl bg-white p-6 text-center text-sm text-ink-muted">Belum ada video panjang.</p>
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {longVideos.slice(0, 12).map((v) => (
                  <VideoCard key={v.id} v={v} onPlay={setActive} variant="video" />
                ))}
              </div>
            )
          )}

          {filter === "shorts" && (
            shorts.length === 0 ? (
              <p className="rounded-2xl bg-white p-6 text-center text-sm text-ink-muted">Belum ada Shorts.</p>
            ) : (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                {shorts.slice(0, 12).map((v) => (
                  <VideoCard key={v.id} v={v} onPlay={setActive} variant="short" />
                ))}
              </div>
            )
          )}
        </>
      )}

      {/* ---------- Modal pemutar video embed ---------- */}
      {active && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-ocean-900/85 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={active.title}
          onClick={() => setActive(null)}
        >
          <div
            className="w-full max-w-4xl overflow-hidden rounded-[24px] bg-ocean-900 shadow-2xl ring-1 ring-white/15"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 border-b border-white/10 px-5 py-3.5 text-white">
              <div className="min-w-0">
                <p className="truncate text-sm font-bold">{active.title}</p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <Link
                  href={`/episode/${active.id}`}
                  onClick={() => setActive(null)}
                  className="inline-flex items-center gap-1 rounded-full bg-sunny-400 px-3 py-1.5 text-xs font-extrabold text-ocean-900 hover:bg-sunny-500"
                >
                  Baca Pembahasan <ArrowRight className="size-3.5" aria-hidden />
                </Link>
                <a
                  href={active.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hidden items-center gap-1 rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/20 sm:inline-flex"
                >
                  YouTube <ExternalLink className="size-3.5" aria-hidden />
                </a>
                <button
                  type="button"
                  onClick={() => setActive(null)}
                  className="grid size-8 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20"
                  aria-label="Tutup pemutar video"
                >
                  <X className="size-4" aria-hidden />
                </button>
              </div>
            </div>
            <div className={cn("relative w-full bg-black", active.isShort ? "mx-auto aspect-[9/16] max-h-[72vh] max-w-sm" : "aspect-video")}>
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${active.id}?autoplay=1&rel=0`}
                title={active.title}
                className="h-full w-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
