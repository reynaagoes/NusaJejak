"use client";

import Image from "next/image";
import Link from "next/link";
import { Fragment, useRef, useState } from "react";
import {
  ArrowRight,
  BookOpenText,
  ChevronDown,
  Clock,
  ExternalLink,
  Library,
  Play,
  ShieldCheck,
} from "lucide-react";
import { Container } from "@/components/ui";
import { EpisodeShareButton } from "@/components/episode-share-button";
import { YOUTUBE_URL } from "@/components/site-header";
import type { YouTubeVideo } from "@/lib/youtube";
import type { CuriosityTopic } from "@/lib/youtube-topics";
import type { ParsedDescription } from "@/lib/youtube-format";
import { cn } from "@/lib/cn";

/** Ubah URL http/https di dalam teks referensi/kredit menjadi tautan aman yang bisa diklik. */
function LinkedText({ text }: { text: string }) {
  const parts = text.split(/(https?:\/\/[^\s)]+)/g);
  return (
    <>
      {parts.map((part, idx) =>
        /^https?:\/\//.test(part) ? (
          <a
            key={idx}
            href={part}
            target="_blank"
            rel="noopener noreferrer"
            className="break-all font-medium text-terracotta-600 underline decoration-terracotta-500/40 underline-offset-2 hover:text-terracotta-500"
          >
            {part.replace(/^https?:\/\//, "").replace(/\/$/, "")}
          </a>
        ) : (
          <Fragment key={idx}>{part}</Fragment>
        ),
      )}
    </>
  );
}

export function EpisodePlayerAndContent({
  video,
  handle,
  topic,
  parsed,
}: {
  video: YouTubeVideo;
  handle: string;
  topic: CuriosityTopic;
  parsed: ParsedDescription;
}) {
  const playerRef = useRef<HTMLDivElement>(null);
  const [startAt, setStartAt] = useState<number | null>(null);
  const [activeChapter, setActiveChapter] = useState<string | null>(null);

  const [leadParagraph, ...restParagraphs] = parsed.paragraphs;

  const embedSrc =
    startAt !== null
      ? `https://www.youtube-nocookie.com/embed/${video.id}?start=${startAt}&autoplay=1&rel=0`
      : `https://www.youtube-nocookie.com/embed/${video.id}?rel=0`;

  function jumpToChapter(seconds: number, time: string) {
    setStartAt(seconds);
    setActiveChapter(time);
    playerRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  return (
    <>
      {/* ---------- Pemutar Video ---------- */}
      <Container className="mt-8 sm:mt-10">
        <div
          ref={playerRef}
          className={cn(
            "relative scroll-mt-24 overflow-hidden rounded-[24px] bg-ocean-900 shadow-[var(--shadow-card)] ring-1 ring-ocean-800/10",
            video.isShort ? "mx-auto aspect-[9/16] max-h-[76vh] max-w-sm" : "aspect-video w-full",
          )}
        >
          <iframe
            key={embedSrc}
            src={embedSrc}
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
            Subscribe @{handle} <ExternalLink className="size-3.5" aria-hidden />
          </a>
        </div>
      </Container>

      {/* ---------- Pembahasan, Chapters, Referensi & Kredit ---------- */}
      <Container className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1fr)_310px]">
        <div className="min-w-0 max-w-[68ch] space-y-10">
          {/* 1. Ringkasan & Pembahasan */}
          <section aria-labelledby="pembahasan-heading">
            <div className="mb-5 flex items-center gap-2">
              <BookOpenText className="size-5 text-terracotta-500" aria-hidden />
              <h2 id="pembahasan-heading" className="text-xl font-extrabold text-ocean-800">
                Ringkasan &amp; Pembahasan
              </h2>
            </div>

            {parsed.paragraphs.length === 0 ? (
              <p className="rounded-2xl border border-ocean-800/10 bg-white p-6 text-sm leading-relaxed text-ink-muted">
                Deskripsi tertulis untuk episode ini belum tersedia. Langsung tonton videonya di atas untuk penjelasan lengkap!
              </p>
            ) : (
              <div className="space-y-5 text-[15px] leading-[1.85] text-ink/90 sm:text-base">
                {leadParagraph && (
                  <blockquote className="rounded-r-2xl border-l-4 border-terracotta-500 bg-white py-4 pl-5 pr-5 text-base font-medium leading-[1.75] text-ocean-800 shadow-[0_1px_2px_rgba(14,27,51,0.04)] sm:text-lg">
                    {leadParagraph}
                  </blockquote>
                )}
                {restParagraphs.map((para, idx) => (
                  <p key={idx}>{para}</p>
                ))}
              </div>
            )}
          </section>

          {/* 2. Daftar Chapter (interaktif — klik timestamp untuk lompat di video) */}
          {parsed.chapters.length > 0 && (
            <section aria-labelledby="chapters-heading" className="rounded-2xl border border-ocean-800/10 bg-white p-5 shadow-[var(--shadow-card)] sm:p-6">
              <div className="mb-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Clock className="size-5 text-terracotta-500" aria-hidden />
                  <h2 id="chapters-heading" className="text-lg font-extrabold text-ocean-800">
                    Daftar Chapter
                  </h2>
                </div>
                <span className="text-xs font-medium text-ink-muted">
                  Klik waktu untuk lompat
                </span>
              </div>

              <ol className="divide-y divide-ocean-800/8">
                {parsed.chapters.map((ch) => {
                  const isActive = activeChapter === ch.time;
                  return (
                    <li key={`${ch.time}-${ch.title}`}>
                      <button
                        type="button"
                        onClick={() => jumpToChapter(ch.seconds, ch.time)}
                        className={cn(
                          "group flex w-full items-start gap-3.5 rounded-xl px-2 py-3 text-left transition-colors sm:items-center",
                          isActive ? "bg-ocean-50" : "hover:bg-cream-100",
                        )}
                      >
                        <span
                          className={cn(
                            "mt-0.5 inline-flex w-14 shrink-0 items-center justify-center rounded-lg px-2 py-1 font-mono text-xs font-bold tabular-nums transition-colors sm:mt-0",
                            isActive
                              ? "bg-terracotta-500 text-white"
                              : "bg-ocean-800/8 text-ocean-800 group-hover:bg-terracotta-500 group-hover:text-white",
                          )}
                        >
                          {ch.time}
                        </span>
                        <span className="min-w-0 flex-1 text-sm font-semibold leading-snug text-ocean-800 group-hover:text-terracotta-600">
                          {ch.title}
                        </span>
                        <Play
                          className="mt-1 size-3.5 shrink-0 text-ocean-800/30 transition-colors group-hover:text-terracotta-500 sm:mt-0"
                          aria-hidden
                        />
                      </button>
                    </li>
                  );
                })}
              </ol>
            </section>
          )}

          {/* 3. Referensi Data & Sains */}
          {parsed.references.length > 0 && (
            <section aria-labelledby="referensi-heading" className="rounded-2xl border border-ocean-800/10 bg-white p-5 shadow-[var(--shadow-card)] sm:p-6">
              <div className="mb-4 flex items-center gap-2">
                <Library className="size-5 text-terracotta-500" aria-hidden />
                <h2 id="referensi-heading" className="text-lg font-extrabold text-ocean-800">
                  Referensi Data &amp; Sumber
                </h2>
              </div>

              <ol className="space-y-3">
                {parsed.references.map((ref, idx) => (
                  <li key={idx} className="flex items-start gap-3 text-sm leading-relaxed text-ink/85">
                    <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-ocean-50 text-xs font-extrabold text-terracotta-600">
                      {idx + 1}
                    </span>
                    <span className="min-w-0 flex-1">
                      <LinkedText text={ref} />
                    </span>
                  </li>
                ))}
              </ol>
            </section>
          )}

          {/* 4. Kredit & Lisensi (collapsible agar halaman tetap minimalis) */}
          {parsed.credits.length > 0 && (
            <details className="group rounded-2xl border border-ocean-800/10 bg-white/70 px-5 py-4 transition-colors open:bg-white">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-sm font-bold text-ocean-800/80 hover:text-ocean-800">
                <span className="inline-flex items-center gap-2">
                  <ShieldCheck className="size-4 text-ink-muted" aria-hidden />
                  Kredit &amp; Lisensi Creative Commons ({parsed.credits.length})
                </span>
                <ChevronDown className="size-4 text-ink-muted transition-transform duration-200 group-open:rotate-180" aria-hidden />
              </summary>
              <ul className="mt-3 space-y-2 border-t border-ocean-800/10 pt-3 text-xs leading-relaxed text-ink-muted">
                {parsed.credits.map((credit, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-terracotta-500/60" aria-hidden />
                    <span className="min-w-0 flex-1">
                      <LinkedText text={credit} />
                    </span>
                  </li>
                ))}
              </ul>
            </details>
          )}

          {/* 5. Hashtags */}
          {parsed.hashtags.length > 0 && (
            <div className="flex flex-wrap gap-2 border-t border-ocean-800/10 pt-6">
              {parsed.hashtags.map((tag) => (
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
    </>
  );
}
