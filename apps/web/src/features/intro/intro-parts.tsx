"use client";

/** Komponen presentasi intro HD: peta dunia Natural Earth (175 negara), garis koneksi, tipografi film. */
import { motion } from "motion/react";
import { WORLD_ARCS, WORLD_CONTINENTS, WORLD_HEIGHT, WORLD_WIDTH } from "@/features/archipelago/world-geo";

const EASE = [0.22, 1, 0.36, 1] as const;

/** Peta dunia vektor Natural Earth HD (175 negara) dengan warna atlas cerah & koneksi rasa ingin tahu. */
export function IntroWorldMap({ dim }: { dim: boolean }) {
  return (
    <motion.svg
      viewBox={`0 0 ${WORLD_WIDTH} ${WORLD_HEIGHT}`}
      className="nj-intro-zoom absolute left-1/2 top-1/2 w-[165vw] max-w-none -translate-x-1/2 -translate-y-1/2 sm:w-[118vw] lg:w-[94vw]"
      initial={false}
      animate={{ opacity: dim ? 0.16 : 0.92 }}
      transition={{ opacity: { duration: 1.1 } }}
      aria-hidden
    >
      {/* 175 negara Natural Earth */}
      {WORLD_CONTINENTS.map((c, i) => (
        <g key={c.id} className="nj-intro-rise" style={{ animationDelay: `${0.1 + i * 0.08}s` }}>
          {c.countries.map((country, j) => (
            <path
              key={`${c.id}-${j}`}
              d={country.d}
              fill={country.fill}
              fillOpacity={0.85}
              stroke="#0E1B33"
              strokeWidth={0.55}
              strokeLinejoin="round"
            />
          ))}
        </g>
      ))}

      {/* Garis koneksi antar benua */}
      {WORLD_ARCS.map((d, i) => (
        <motion.path
          key={d}
          d={d}
          fill="none"
          stroke="#F5C82E"
          strokeWidth={1.6}
          strokeLinecap="round"
          strokeDasharray="4 4"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 0.9 }}
          transition={{ duration: 1.3, delay: 0.35 + i * 0.1, ease: EASE }}
        />
      ))}

      {/* Pin titik rasa ingin tahu */}
      {WORLD_CONTINENTS.flatMap((c) =>
        c.pins.map(([cx, cy], idx) => (
          <g key={`${c.id}-${idx}`}>
            <circle cx={cx} cy={cy} r={8} fill="#F5C82E" opacity={0.32} />
            <circle cx={cx} cy={cy} r={3.5} fill="#F35231" stroke="#FFFFFF" strokeWidth={1.4} />
          </g>
        )),
      )}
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
            <span className="nj-intro-line block" style={{ animationDelay: `${delay + i * gap}s` }}>
              {l}
            </span>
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
      animate={{ opacity: 1, letterSpacing: "0.24em", filter: "blur(0px)" }}
      transition={{ duration: 1.5, ease: EASE }}
    >
      {text}
    </motion.h2>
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
