"use client";

/** Komponen presentasi intro: peta kepulauan, tipografi, rangkaian gambar, tombol lewati. */
import Image from "next/image";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { REGIONS } from "@nusajejak/shared";
import { MAP_HEIGHT, MAP_WIDTH, REGION_SHAPES } from "@/features/archipelago/geo-data";
import type { IntroImage } from "./scenes";

const EASE = [0.22, 1, 0.36, 1] as const;

/** Siluet kepulauan (Natural Earth) yang muncul bertahap dengan kedalaman 2.5D. */
export function IntroArchipelago({ dim }: { dim: boolean }) {
  return (
    <motion.svg
      viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
      className="nj-intro-zoom absolute left-1/2 top-1/2 w-[160vw] max-w-none -translate-x-1/2 -translate-y-1/2 sm:w-[115vw] lg:w-[92vw]"
      initial={false}
      animate={{ opacity: dim ? 0.18 : 1 }}
      transition={{ opacity: { duration: 1.2 } }}
      aria-hidden
    >
      <defs>
        <linearGradient id="intro-land" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#F7F4EC" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#d9cdb2" stopOpacity="0.85" />
        </linearGradient>
      </defs>
      {REGIONS.map((r, i) => {
        const shape = REGION_SHAPES[r.id];
        if (!shape) return null;
        return (
          <g key={r.id} className="nj-intro-rise" style={{ animationDelay: `${0.15 + i * 0.12}s` }}>
            <path d={shape.d} fill="#06192a" opacity={0.8} transform="translate(0 4)" />
            <path d={shape.d} fill="url(#intro-land)" stroke="rgba(26,163,157,0.6)" strokeWidth={0.6} />
          </g>
        );
      })}
    </motion.svg>
  );
}

/** Baris teks bergaya film: muncul dari balik masker, bertahap. */
export function IntroLines({ lines, gap = 0.5, delay = 0, className, css }: { lines: string[]; gap?: number; delay?: number; className?: string; css?: boolean }) {
  if (css)
    return (
      <div className={className}>
        {lines.map((l, i) => (
          <span key={l} className="block overflow-hidden pb-1">
            <span className="nj-intro-line block" style={{ animationDelay: `${delay + i * gap}s` }}>{l}</span>
          </span>
        ))}
      </div>
    );
  return (
    <div className={className}>
      {lines.map((l, i) => (
        <span key={l} className="block overflow-hidden pb-1">
          <motion.span
            className="block"
            initial={{ y: "110%", opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.9, ease: EASE, delay: delay + i * gap }}
          >
            {l}
          </motion.span>
        </span>
      ))}
    </div>
  );
}

/** Judul berjarak huruf lebar yang “merapat” saat muncul. */
export function IntroTitle({ text, className, css }: { text: string; className?: string; css?: boolean }) {
  if (css) return <h2 className={`nj-intro-title ${className ?? ""}`}>{text}</h2>;
  return (
    <motion.h2
      className={className}
      initial={{ opacity: 0, letterSpacing: "0.6em", filter: "blur(8px)" }}
      animate={{ opacity: 1, letterSpacing: "0.28em", filter: "blur(0px)" }}
      transition={{ duration: 1.6, ease: EASE }}
    >
      {text}
    </motion.h2>
  );
}

/** Rangkaian foto dengan masker & gerak kamera pelan (Ken Burns), crossfade antar gambar. */
export function IntroImages({ images, sceneMs }: { images: IntroImage[]; sceneMs: number }) {
  const [idx, setIdx] = useState(0);
  useEffect(() => {
    if (images.length < 2) return;
    const t = setTimeout(() => setIdx(1), sceneMs / 2);
    return () => clearTimeout(t);
  }, [images.length, sceneMs]);
  const img = images[idx]!;
  return (
    <>
      <motion.div
        className="absolute inset-0"
        initial={{ clipPath: "inset(18% 22% 18% 22% round 32px)" }}
        animate={{ clipPath: "inset(0% 0% 0% 0% round 0px)" }}
        transition={{ duration: 1.2, ease: EASE }}
      >
        <AnimatePresence initial={false}>
          <motion.div
            key={img.src}
            className="absolute inset-0"
            initial={{ opacity: 0, scale: 1.08 }}
            animate={{ opacity: 1, scale: 1.0 }}
            exit={{ opacity: 0 }}
            transition={{ opacity: { duration: 0.9 }, scale: { duration: sceneMs / 1000 + 1, ease: "linear" } }}
          >
            <Image src={img.src} alt="" fill priority sizes="100vw" className="object-cover" />
          </motion.div>
        </AnimatePresence>
        <div className="absolute inset-0 bg-gradient-to-t from-ocean-900 via-ocean-900/45 to-ocean-900/30" />
      </motion.div>
      <AnimatePresence mode="wait">
        <motion.p
          key={img.place}
          className="absolute bottom-6 left-6 z-10 max-w-[70vw] text-[11px] text-cream-100/70 sm:left-10"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.5 }}
        >
          <span className="font-semibold text-cream-100">{img.place}</span> · Foto: {img.credit}
        </motion.p>
      </AnimatePresence>
    </>
  );
}

export function IntroSkipButton({ onSkip }: { onSkip: () => void }) {
  return (
    <button
      type="button"
      onClick={onSkip}
      className="absolute right-4 top-4 z-20 min-h-11 rounded-full bg-white/10 px-4 text-xs font-semibold tracking-wide text-cream-100 ring-1 ring-white/25 backdrop-blur transition-colors hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:right-6 sm:top-6"
    >
      Lewati Intro →
    </button>
  );
}
