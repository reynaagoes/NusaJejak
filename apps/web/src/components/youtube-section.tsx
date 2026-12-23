"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { ExternalLink, Eye, Play, Radio, X } from "lucide-react";
import type { YouTubeChannelData, YouTubeVideo } from "@/lib/youtube";
import { cn } from "@/lib/cn";

type Filter = "all" | "shorts" | "videos";

function formatCompact(n?: number): string | null {
  if (n == null || Number.isNaN(n)) return null;
  return new Intl.NumberFormat("id-ID", { notation: "compact", maximumFractionDigits: 1 }).format(n);
}

function formatPublished(iso: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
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

  const shortsCount = data.videos.filter((v) => v.isShort).length;
  const videosCount = data.videos.filter((v) => !v.isShort).length;
  const filtered = data.videos.filter((v) => {
    if (filter === "shorts") return v.isShort;
    if (filter === "videos") return !v.isShort;
    return true;
  });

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
            <p className="text-sunny-400"># Tambahkan di file .env (root proyek)</p>
            <p className="mt-1">YOUTUBE_API_KEY=&quot;AIzaSy...&quot;</p>
            <p>YOUTUBE_HANDLE=&quot;HanyaMauTau&quot;</p>
            <p className="mt-2 text-ocean-100/70"># Atau fallback tanpa API key (cukup pakai Channel ID):</p>
            <p>YOUTUBE_CHANNEL_ID=&quot;UC...&quot;</p>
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
                { id: "shorts", label: `Shorts (${shortsCount})` },
                { id: "videos", label: `Video (${videosCount})` },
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

          {filtered.length === 0 ? (
            <p className="rounded-2xl bg-white p-6 text-center text-sm text-ink-muted">
              Belum ada konten di kategori ini.
            </p>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.slice(0, 12).map((v) => {
                const views = formatCompact(v.viewCount);
                return (
                  <article
                    key={v.id}
                    className="group flex flex-col overflow-hidden rounded-[22px] border border-ocean-800/10 bg-white shadow-[var(--shadow-card)] transition-transform duration-300 hover:-translate-y-1"
                  >
                    <button
                      type="button"
                      onClick={() => setActive(v)}
                      className="relative aspect-video w-full overflow-hidden bg-ocean-900 text-left focus-visible:outline-none"
                      aria-label={`Putar ${v.title}`}
                    >
                      <Image
                        src={v.thumbnailUrl}
                        alt={v.title}
                        fill
                        unoptimized
                        sizes="(min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw"
                        className="object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 grid place-items-center bg-ocean-900/20 transition-colors group-hover:bg-ocean-900/35">
                        <span className="grid size-12 place-items-center rounded-full bg-terracotta-500 text-white shadow-lg transition-transform group-hover:scale-110">
                          <Play className="ml-0.5 size-5 fill-current" aria-hidden />
                        </span>
                      </div>
                      <div className="absolute left-3 top-3 flex gap-1.5">
                        {v.isShort ? (
                          <span className="rounded-full bg-sunny-400 px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wide text-ocean-900">
                            Shorts
                          </span>
                        ) : (
                          <span className="rounded-full bg-ocean-900/85 px-2.5 py-0.5 text-[11px] font-bold text-white backdrop-blur">
                            Video
                          </span>
                        )}
                      </div>
                      {v.durationLabel && (
                        <span className="absolute bottom-2.5 right-2.5 rounded-md bg-ocean-900/85 px-1.5 py-0.5 text-[11px] font-bold text-white">
                          {v.durationLabel}
                        </span>
                      )}
                    </button>

                    <div className="flex flex-1 flex-col p-4">
                      <h4 className="line-clamp-2 font-bold leading-snug text-ocean-800">{v.title}</h4>
                      {v.description && (
                        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-ink-muted">{v.description}</p>
                      )}
                      <div className="mt-auto flex items-center justify-between gap-2 pt-3 text-xs text-ink-muted">
                        <span className="flex items-center gap-3">
                          {views && (
                            <span className="inline-flex items-center gap-1 font-medium">
                              <Eye className="size-3.5" aria-hidden /> {views}
                            </span>
                          )}
                          <span>{formatPublished(v.publishedAt)}</span>
                        </span>
                        <a
                          href={v.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-bold text-terracotta-600 hover:underline"
                        >
                          YouTube <ExternalLink className="size-3" aria-hidden />
                        </a>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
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
                <a
                  href={active.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/20"
                >
                  Buka di YouTube <ExternalLink className="size-3.5" aria-hidden />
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
