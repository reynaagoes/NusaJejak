"use client";

import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion, useInView, useReducedMotion } from "motion/react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, ExternalLink, Globe2, Map as MapIcon, Play, Sparkles, X } from "lucide-react";
import { cn } from "@/lib/cn";
import type { YouTubeVideo } from "@/lib/youtube";
import { CURIOSITY_ZONES, classifyVideoTopic, mapVideosToZones, type CuriosityZone } from "@/lib/youtube-topics";
import { MAP_HEIGHT, MAP_WIDTH, REGION_SHAPES } from "./geo-data";
import { WORLD_ARCS, WORLD_CONTINENTS, WORLD_HEIGHT, WORLD_WIDTH, type ContinentId } from "./world-geo";

const EASE = [0.22, 1, 0.36, 1] as const;

type MapMode = "indonesia" | "world";

const INDONESIA_COLORS: Record<CuriosityZone["regionId"], string> = {
  sumatra: "#E85D4A",
  jawa: "#F4B942",
  kalimantan: "#44B5A0",
  sulawesi: "#3B7DD8",
  bali_nt: "#F28C52",
  maluku_papua: "#A267D9",
};

const INDONESIA_REGION_PATHS: Record<CuriosityZone["regionId"], string[]> = {
  sumatra: ["sumatra"],
  jawa: ["jawa"],
  kalimantan: ["kalimantan"],
  sulawesi: ["sulawesi"],
  bali_nt: ["bali-nusa-tenggara"],
  maluku_papua: ["maluku", "papua"],
};

const INDONESIA_PAD = { x: 24, y: 18, right: 32 };
const INDO_VB_MIN_X = -INDONESIA_PAD.x;
const INDO_VB_MIN_Y = -INDONESIA_PAD.y;
const INDO_VB_W = MAP_WIDTH + INDONESIA_PAD.x + INDONESIA_PAD.right;
const INDO_VB_H = MAP_HEIGHT + INDONESIA_PAD.y * 2;

/** Koordinat pin terverifikasi tepat di atas daratan masing-masing pulau (berdasarkan poligon geo-data.ts). */
const INDONESIA_PIN_COORDS: Record<CuriosityZone["regionId"], readonly [number, number]> = {
  sumatra: [177.4, 182.5],
  jawa: [360.4, 295.5],
  kalimantan: [417.5, 152.9],
  sulawesi: [541.8, 177.7],
  bali_nt: [480.4, 321.1],
  maluku_papua: [960.4, 229.2],
};

function getZoneGeometry(regionId: CuriosityZone["regionId"]) {
  const keys = INDONESIA_REGION_PATHS[regionId];
  const shapes = keys.map((k) => REGION_SHAPES[k]).filter((s): s is { d: string; bbox: [number, number, number, number] } => Boolean(s));
  if (shapes.length === 0) return null;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const s of shapes) {
    minX = Math.min(minX, s.bbox[0]);
    minY = Math.min(minY, s.bbox[1]);
    maxX = Math.max(maxX, s.bbox[0] + s.bbox[2]);
    maxY = Math.max(maxY, s.bbox[1] + s.bbox[3]);
  }
  const bbox: readonly [number, number, number, number] = [minX, minY, maxX - minX, maxY - minY];
  return {
    d: shapes.map((s) => s.d).join(" "),
    bbox,
    label: INDONESIA_PIN_COORDS[regionId],
  };
}

function focusViewBox(bbox: readonly number[], minX: number, minY: number, width: number, height: number, desktop: boolean) {
  const aspect = width / height;
  const [x, y, w, h] = bbox as [number, number, number, number];
  const pad = Math.max(w, h) * 0.3 + 32;
  let vw = w + pad * 2;
  let vh = h + pad * 2;
  if (vw / vh > aspect) vh = vw / aspect;
  else vw = vh * aspect;
  vw = Math.min(vw, width);
  vh = Math.min(vh, height);
  const cx = x + w / 2 + (desktop ? vw * 0.16 : 0);
  const cy = y + h / 2;
  const vx = Math.max(minX, Math.min(minX + width - vw, cx - vw / 2));
  const vy = Math.max(minY, Math.min(minY + height - vh, cy - vh / 2));
  return { str: `${vx.toFixed(1)} ${vy.toFixed(1)} ${vw.toFixed(1)} ${vh.toFixed(1)}`, scale: vw / width };
}

function useIsDesktop() {
  const [desktop, setDesktop] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const on = () => setDesktop(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return desktop;
}

function mapVideosToContinents(videos: YouTubeVideo[]): Record<ContinentId, YouTubeVideo[]> {
  const buckets: Record<ContinentId, YouTubeVideo[]> = {
    americas_north: [],
    americas_south: [],
    europe: [],
    africa: [],
    asia: [],
    oceania: [],
  };

  videos.forEach((v, idx) => {
    const hay = `${v.title} ${v.description}`.toLowerCase();
    // Prioritaskan kecocokan benua/negara eksplisit
    if (/(afrika|africa|sahara|mesir|egypt|kobalt)/.test(hay)) {
      buckets.africa.push(v);
      return;
    }
    if (/(indonesia|maluku|banda|weber|papua|asia|jepang|china|korea|india)/.test(hay)) {
      buckets.asia.push(v);
      return;
    }
    if (/(amerika|usa|nasa|voyager|popcorn|gruen)/.test(hay)) {
      buckets.americas_north.push(v);
      return;
    }
    if (/(eropa|europe|inggris|jerman|prancis|belanda)/.test(hay)) {
      buckets.europe.push(v);
      return;
    }
    if (/(australia|oseania|selandia baru)/.test(hay)) {
      buckets.oceania.push(v);
      return;
    }

    const topic = classifyVideoTopic(v);
    if (topic === "ekonomi") buckets.americas_north.push(v);
    else if (topic === "psikologi") buckets.europe.push(v);
    else if (topic === "sains") buckets.asia.push(v);
    else {
      const rest: ContinentId[] = ["asia", "americas_south", "africa", "oceania"];
      buckets[rest[idx % rest.length]!].push(v);
    }
  });

  if (videos.length > 0) {
    (Object.keys(buckets) as ContinentId[]).forEach((key, idx) => {
      if (buckets[key].length === 0) {
        const start = idx % videos.length;
        buckets[key] = videos.slice(start, start + 3);
        if (buckets[key].length === 0) buckets[key] = videos.slice(0, 3);
      }
    });
  }

  return buckets;
}

export function CuriosityMap({ videos }: { videos: YouTubeVideo[] }) {
  const desktop = useIsDesktop();
  const reduce = useReducedMotion();
  const [mode, setMode] = useState<MapMode>("indonesia");
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [playing, setPlaying] = useState<YouTubeVideo | null>(null);
  const mapRef = useRef<HTMLDivElement>(null);
  const inView = useInView(mapRef, { once: true, amount: 0.15 });
  const shown = inView || !!reduce;

  const indoVideos = useMemo(() => mapVideosToZones(videos), [videos]);
  const worldVideos = useMemo(() => mapVideosToContinents(videos), [videos]);

  const switchMode = (next: MapMode) => {
    setMode(next);
    setSelectedId(null);
    setHoveredId(null);
  };

  const select = useCallback((id: string | null) => {
    setSelectedId(id);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (playing) setPlaying(null);
        else if (selectedId) select(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [playing, selectedId, select]);

  const vbMinX = mode === "indonesia" ? INDO_VB_MIN_X : 0;
  const vbMinY = mode === "indonesia" ? INDO_VB_MIN_Y : 0;
  const width = mode === "indonesia" ? INDO_VB_W : WORLD_WIDTH;
  const height = mode === "indonesia" ? INDO_VB_H : WORLD_HEIGHT;

  const selectedMeta = useMemo(() => {
    if (!selectedId) return null;
    if (mode === "indonesia") {
      const z = CURIOSITY_ZONES.find((item) => item.regionId === selectedId);
      const geom = z ? getZoneGeometry(z.regionId) : null;
      if (!z || !geom) return null;
      return {
        id: z.regionId,
        name: z.name,
        tagline: z.tagline,
        description: z.description,
        bbox: geom.bbox,
        videos: indoVideos[z.regionId] ?? [],
      };
    }
    const c = WORLD_CONTINENTS.find((item) => item.id === selectedId);
    if (!c) return null;
    return {
      id: c.id,
      name: c.name,
      tagline: c.tagline,
      description: c.description,
      bbox: c.bbox,
      videos: worldVideos[c.id] ?? [],
    };
  }, [selectedId, mode, indoVideos, worldVideos]);

  const hoverMeta = useMemo(() => {
    if (!hoveredId || selectedId) return null;
    if (mode === "indonesia") {
      const z = CURIOSITY_ZONES.find((item) => item.regionId === hoveredId);
      const geom = z ? getZoneGeometry(z.regionId) : null;
      if (!z || !geom) return null;
      return { name: z.name, tagline: z.tagline, label: geom.label };
    }
    const c = WORLD_CONTINENTS.find((item) => item.id === hoveredId);
    if (!c) return null;
    return { name: c.name, tagline: c.tagline, label: c.label };
  }, [hoveredId, selectedId, mode]);

  const focus = selectedMeta
    ? focusViewBox(selectedMeta.bbox, vbMinX, vbMinY, width, height, desktop)
    : { str: `${vbMinX} ${vbMinY} ${width} ${height}`, scale: 1 };

  return (
    <div className="relative space-y-4">
      {/* ---------- Switcher Peta Indonesia / Peta Dunia ---------- */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-full border border-ocean-800/15 bg-white p-1 shadow-sm" role="tablist" aria-label="Pilih jenis peta">
          <button
            type="button"
            role="tab"
            aria-selected={mode === "indonesia"}
            onClick={() => switchMode("indonesia")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition-all sm:text-sm",
              mode === "indonesia" ? "bg-terracotta-500 text-white shadow-sm" : "text-ocean-800 hover:bg-ocean-50",
            )}
          >
            <MapIcon className="size-4" aria-hidden /> Peta Indonesia (Lokal)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "world"}
            onClick={() => switchMode("world")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition-all sm:text-sm",
              mode === "world" ? "bg-ocean-800 text-white shadow-sm" : "text-ocean-800 hover:bg-ocean-50",
            )}
          >
            <Globe2 className="size-4" aria-hidden /> Peta Dunia
          </button>
        </div>
        <p className="text-xs font-medium text-ink-muted">
          {mode === "indonesia"
            ? "Fokus bahasan lokal & fenomena sehari-hari di Indonesia"
            : "175 negara Natural Earth — klik benua untuk buka video"}
        </p>
      </div>

      {/* ---------- Kanvas Peta (Solid Atlas Ocean #CFE2F3, tanpa gradasi) ---------- */}
      <div className="relative overflow-hidden rounded-[28px] border-2 border-ocean-800/10 bg-[#CFE2F3] shadow-[var(--shadow-card)]">
        <div ref={mapRef} className="relative" style={{ aspectRatio: `${width} / ${height}` }}>
          <motion.svg
            key={mode}
            className="absolute inset-0 size-full touch-manipulation"
            initial={false}
            animate={{ viewBox: focus.str }}
            transition={{ duration: reduce ? 0 : 0.9, ease: EASE }}
            role="group"
            aria-label={mode === "indonesia" ? "Peta Indonesia interaktif" : "Peta Dunia interaktif"}
            onClick={(e) => {
              if (e.target === e.currentTarget) select(null);
            }}
          >
            {mode === "indonesia" ? (
              <>
                {CURIOSITY_ZONES.map((z, i) => {
                  const geom = getZoneGeometry(z.regionId);
                  if (!geom) return null;
                  const isSel = selectedId === z.regionId;
                  const isHover = hoveredId === z.regionId;
                  const dim = Boolean(selectedId && !isSel);
                  const lift = isSel ? -4 : isHover ? -2.5 : 0;
                  const fill = isSel ? "#F35231" : INDONESIA_COLORS[z.regionId];

                  return (
                    <motion.g
                      key={z.regionId}
                      initial={false}
                      animate={shown ? { opacity: dim ? 0.35 : 1, y: 0 } : { opacity: 0, y: 16 }}
                      transition={{ duration: 0.7, ease: EASE, delay: reduce || selectedId ? 0 : 0.06 + i * 0.07 }}
                      style={{ transformBox: "fill-box", transformOrigin: "center" }}
                    >
                      <motion.path
                        d={geom.d}
                        fill={fill}
                        stroke={isSel || isHover ? "#0E1B33" : "#FFFFFF"}
                        strokeWidth={(isSel || isHover ? 1.6 : 0.75) * focus.scale}
                        strokeLinejoin="round"
                        animate={{ y: lift }}
                        transition={{ type: "spring", stiffness: 260, damping: 24 }}
                        className="cursor-pointer outline-none"
                        tabIndex={0}
                        role="button"
                        aria-pressed={isSel}
                        aria-label={`${z.name} — ${z.tagline}`}
                        onMouseEnter={() => setHoveredId(z.regionId)}
                        onMouseLeave={() => setHoveredId((h) => (h === z.regionId ? null : h))}
                        onFocus={() => setHoveredId(z.regionId)}
                        onBlur={() => setHoveredId((h) => (h === z.regionId ? null : h))}
                        onClick={() => select(isSel ? null : z.regionId)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            select(isSel ? null : z.regionId);
                          }
                        }}
                      />
                      {!selectedId && (
                        <circle
                          cx={geom.label[0]}
                          cy={geom.label[1]}
                          r={isHover ? 5.5 : 4}
                          fill="#0E1B33"
                          stroke="#FFFFFF"
                          strokeWidth={1.6}
                          className="pointer-events-none"
                        />
                      )}
                    </motion.g>
                  );
                })}
              </>
            ) : (
              <>
                {/* Garis koneksi halus antar benua */}
                {!selectedId &&
                  WORLD_ARCS.map((d) => (
                    <path key={d} d={d} fill="none" stroke="rgba(14,27,51,0.22)" strokeWidth={1.1} strokeDasharray="4 4" />
                  ))}

                {WORLD_CONTINENTS.map((c, i) => {
                  const isSel = selectedId === c.id;
                  const isHover = hoveredId === c.id;
                  const dim = Boolean(selectedId && !isSel);
                  const lift = isSel ? -3.5 : isHover ? -2 : 0;

                  return (
                    <motion.g
                      key={c.id}
                      initial={false}
                      animate={shown ? { opacity: dim ? 0.3 : 1, y: lift } : { opacity: 0, y: 14 }}
                      transition={{ duration: 0.65, ease: EASE, delay: reduce || selectedId ? 0 : 0.05 + i * 0.06 }}
                      className="cursor-pointer outline-none"
                      tabIndex={0}
                      role="button"
                      aria-pressed={isSel}
                      aria-label={`${c.name} — ${c.tagline}`}
                      onMouseEnter={() => setHoveredId(c.id)}
                      onMouseLeave={() => setHoveredId((h) => (h === c.id ? null : h))}
                      onFocus={() => setHoveredId(c.id)}
                      onBlur={() => setHoveredId((h) => (h === c.id ? null : h))}
                      onClick={() => select(isSel ? null : c.id)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          select(isSel ? null : c.id);
                        }
                      }}
                    >
                      {c.countries.map((country, idx) => (
                        <path
                          key={`${c.id}-${idx}`}
                          d={country.d}
                          fill={isSel ? "#F35231" : country.fill}
                          stroke={isSel || isHover ? "#0E1B33" : "#CFE2F3"}
                          strokeWidth={(isSel || isHover ? 0.85 : 0.55) * focus.scale}
                          strokeLinejoin="round"
                        />
                      ))}
                      {!selectedId &&
                        c.pins.map(([cx, cy], idx) => (
                          <circle
                            key={`${c.id}-pin-${idx}`}
                            cx={cx}
                            cy={cy}
                            r={isHover ? 5.2 : 3.8}
                            fill="#0E1B33"
                            stroke="#FFFFFF"
                            strokeWidth={1.5}
                            className="pointer-events-none"
                          />
                        ))}
                    </motion.g>
                  );
                })}
              </>
            )}
          </motion.svg>

          {/* Label melayang saat hover */}
          <AnimatePresence>
            {hoverMeta && (
              <motion.div
                key={hoverMeta.name}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 4 }}
                className="pointer-events-none absolute hidden -translate-x-1/2 -translate-y-full rounded-xl bg-ocean-900 px-3.5 py-2 text-center shadow-xl ring-1 ring-white/20 md:block"
                style={{
                  left: `${((hoverMeta.label[0] - vbMinX) / width) * 100}%`,
                  top: `${Math.max(14, ((hoverMeta.label[1] - vbMinY) / height) * 100 - 4)}%`,
                }}
              >
                <p className="text-xs font-extrabold text-sunny-400">{hoverMeta.name}</p>
                <p className="whitespace-nowrap text-[11px] font-medium text-white">{hoverMeta.tagline}</p>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Panel detail zona terpilih (desktop) */}
          <AnimatePresence>
            {selectedMeta && (
              <motion.aside
                key={`${mode}-${selectedMeta.id}`}
                initial={{ opacity: 0, x: 24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                transition={{ duration: 0.3, ease: EASE }}
                className="absolute inset-y-4 right-4 hidden w-[330px] flex-col overflow-hidden rounded-2xl bg-white/95 p-4 text-ink shadow-2xl ring-2 ring-ocean-800/15 backdrop-blur-xl md:flex lg:w-[360px]"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="inline-flex items-center gap-1 text-[11px] font-extrabold uppercase tracking-wider text-terracotta-500">
                      <Sparkles className="size-3" aria-hidden /> {selectedMeta.tagline}
                    </p>
                    <h3 className="text-xl font-extrabold text-ocean-800">{selectedMeta.name}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-ink-muted">{selectedMeta.description}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => select(null)}
                    className="grid size-8 shrink-0 place-items-center rounded-full bg-ocean-800/10 text-ocean-800 hover:bg-ocean-800/20"
                    aria-label="Tutup panel"
                  >
                    <X className="size-4" aria-hidden />
                  </button>
                </div>

                <div className="mt-3 flex-1 space-y-2.5 overflow-y-auto pr-1">
                  {selectedMeta.videos.map((v) => (
                    <div
                      key={v.id}
                      className="group flex items-center gap-3 rounded-xl bg-cream-100 p-2 ring-1 ring-ocean-800/10 transition hover:ring-terracotta-500"
                    >
                      <button
                        type="button"
                        onClick={() => setPlaying(v)}
                        className="relative aspect-video w-24 shrink-0 overflow-hidden rounded-lg bg-ocean-900"
                        aria-label={`Putar ${v.title}`}
                      >
                        <Image src={v.thumbnailUrl} alt={v.title} fill unoptimized sizes="96px" className="object-cover transition-transform group-hover:scale-105" />
                        <span className="absolute inset-0 grid place-items-center bg-ocean-900/25">
                          <Play className="size-4 fill-white text-white" aria-hidden />
                        </span>
                      </button>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-block rounded-full bg-sunny-400/60 px-2 py-0.5 text-[10px] font-bold text-ocean-900">
                            {v.isShort ? "Shorts" : "Video"}
                          </span>
                          <Link
                            href={`/episode/${v.id}`}
                            className="inline-flex items-center gap-0.5 text-[10px] font-bold text-terracotta-600 hover:underline"
                          >
                            Baca <ArrowRight className="size-2.5" aria-hidden />
                          </Link>
                        </div>
                        <button
                          type="button"
                          onClick={() => setPlaying(v)}
                          className="mt-1 line-clamp-2 text-left text-xs font-bold leading-snug text-ocean-800 hover:text-terracotta-600"
                        >
                          {v.title}
                        </button>
                      </div>
                    </div>
                  ))}
                  {selectedMeta.videos.length === 0 && (
                    <p className="rounded-xl bg-cream-100 p-4 text-xs text-ink-muted">Belum ada video di zona ini.</p>
                  )}
                </div>
              </motion.aside>
            )}
          </AnimatePresence>
        </div>

        {/* Bar pilih cepat */}
        <div className="flex flex-wrap items-center gap-2 border-t border-ocean-800/10 bg-white px-4 py-3 sm:px-6">
          <span className="mr-1 text-xs font-extrabold text-ocean-800">
            {mode === "indonesia" ? "Pilih Pulau:" : "Pilih Benua:"}
          </span>
          {(mode === "indonesia"
            ? CURIOSITY_ZONES.map((z) => ({ id: z.regionId, name: z.name }))
            : WORLD_CONTINENTS.map((c) => ({ id: c.id, name: c.name }))
          ).map((item) => {
            const active = selectedId === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => select(active ? null : item.id)}
                className={cn(
                  "rounded-full px-3 py-1.5 text-xs font-bold transition-all",
                  active
                    ? "bg-terracotta-500 text-white shadow-sm"
                    : "bg-cream-100 text-ocean-800 hover:bg-ocean-50",
                )}
              >
                {item.name}
              </button>
            );
          })}
          {selectedId && (
            <button type="button" onClick={() => select(null)} className="ml-auto text-xs font-bold text-terracotta-600 hover:underline">
              Reset Peta
            </button>
          )}
        </div>
      </div>

      {/* Panel detail untuk layar mobile */}
      <AnimatePresence>
        {selectedMeta && (
          <motion.div
            key={`mobile-${mode}-${selectedMeta.id}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            className="rounded-2xl border-2 border-terracotta-500/40 bg-white p-4 shadow-[var(--shadow-card)] md:hidden"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-terracotta-500">{selectedMeta.tagline}</p>
                <h3 className="text-lg font-extrabold text-ocean-800">{selectedMeta.name}</h3>
                <p className="mt-1 text-xs text-ink-muted">{selectedMeta.description}</p>
              </div>
              <button type="button" onClick={() => select(null)} className="grid size-8 place-items-center rounded-full bg-ocean-50 text-ocean-800" aria-label="Tutup">
                <X className="size-4" aria-hidden />
              </button>
            </div>
            <div className="mt-3 space-y-2">
              {selectedMeta.videos.map((v) => (
                <div key={v.id} className="flex items-center gap-3 rounded-xl bg-cream-100 p-2">
                  <button
                    type="button"
                    onClick={() => setPlaying(v)}
                    className="relative aspect-video w-24 shrink-0 overflow-hidden rounded-lg bg-ocean-900"
                    aria-label={`Putar ${v.title}`}
                  >
                    <Image src={v.thumbnailUrl} alt={v.title} fill unoptimized sizes="96px" className="object-cover" />
                  </button>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-bold uppercase text-terracotta-600">{v.isShort ? "Shorts" : "Video"}</span>
                      <Link href={`/episode/${v.id}`} className="text-[10px] font-bold text-ocean-800 hover:text-terracotta-600">
                        Baca →
                      </Link>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPlaying(v)}
                      className="mt-0.5 line-clamp-2 text-left text-xs font-bold text-ocean-800"
                    >
                      {v.title}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal pemutar video dari peta */}
      {playing && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-ocean-900/85 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={playing.title}
          onClick={() => setPlaying(null)}
        >
          <div
            className="w-full max-w-4xl overflow-hidden rounded-[24px] bg-ocean-900 shadow-2xl ring-1 ring-white/15"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 border-b border-white/10 px-5 py-3.5 text-white">
              <p className="truncate text-sm font-bold">{playing.title}</p>
              <div className="flex shrink-0 items-center gap-2">
                <Link
                  href={`/episode/${playing.id}`}
                  onClick={() => setPlaying(null)}
                  className="inline-flex items-center gap-1 rounded-full bg-sunny-400 px-3 py-1.5 text-xs font-extrabold text-ocean-900 hover:bg-sunny-500"
                >
                  Baca Pembahasan <ArrowRight className="size-3.5" aria-hidden />
                </Link>
                <a
                  href={playing.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hidden items-center gap-1 rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/20 sm:inline-flex"
                >
                  YouTube <ExternalLink className="size-3.5" aria-hidden />
                </a>
                <button
                  type="button"
                  onClick={() => setPlaying(null)}
                  className="grid size-8 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20"
                  aria-label="Tutup pemutar"
                >
                  <X className="size-4" aria-hidden />
                </button>
              </div>
            </div>
            <div className={cn("relative w-full bg-black", playing.isShort ? "mx-auto aspect-[9/16] max-h-[72vh] max-w-sm" : "aspect-video")}>
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${playing.id}?autoplay=1&rel=0`}
                title={playing.title}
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
