"use client";

/**
 * Jelajah Nusantara — peta kepulauan interaktif (lapisan presentasi).
 * Geometri: Natural Earth (domain publik), lihat scripts/build-archipelago.mjs.
 * Data destinasi & jumlahnya berasal dari API NusaJejak — tidak ada data yang dikarang.
 */
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion, useInView, useReducedMotion, type PanInfo } from "motion/react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Compass, MapPin, X } from "lucide-react";
import { CATEGORY_LABEL, REGIONS, regionOfProvince, type DestinationCardDTO, type RegionId } from "@nusajejak/shared";
import { cn } from "@/lib/cn";
import { MAP_HEIGHT, MAP_WIDTH, PROJECTION, REGION_SHAPES } from "./geo-data";

const EASE = [0.22, 1, 0.36, 1] as const;
const FULL_VB = `0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`;
const ASPECT = MAP_WIDTH / MAP_HEIGHT;

const project = (lat: number, lon: number) => ({
  x: (lon - PROJECTION.lon0) * PROJECTION.k,
  y: (PROJECTION.lat0 - lat) * PROJECTION.k,
});

/** viewBox fokus pada kotak wilayah, mempertahankan rasio peta; ruang ekstra di kanan untuk panel (desktop). */
function focusViewBox(bbox: readonly number[], desktop: boolean) {
  const [x, y, w, h] = bbox as [number, number, number, number];
  const pad = Math.max(w, h) * 0.35 + 40;
  let vw = w + pad * 2;
  let vh = h + pad * 2;
  if (vw / vh > ASPECT) vh = vw / ASPECT;
  else vw = vh * ASPECT;
  vw = Math.min(vw, MAP_WIDTH);
  vh = Math.min(vh, MAP_HEIGHT);
  const cx = x + w / 2 + (desktop ? vw * 0.18 : 0);
  const cy = y + h / 2;
  const vx = Math.max(0, Math.min(MAP_WIDTH - vw, cx - vw / 2));
  const vy = Math.max(0, Math.min(MAP_HEIGHT - vh, cy - vh / 2));
  return { str: `${vx.toFixed(1)} ${vy.toFixed(1)} ${vw.toFixed(1)} ${vh.toFixed(1)}`, scale: vw / MAP_WIDTH };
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

type Props = {
  destinations: DestinationCardDTO[];
  /** jumlah destinasi per provinsi dari endpoint facets (akurat untuk seluruh katalog) */
  provinceCounts: { value: string; count: number }[];
};

export function ArchipelagoExplorer({ destinations, provinceCounts }: Props) {
  const desktop = useIsDesktop();
  const reduce = useReducedMotion();
  const [hovered, setHovered] = useState<RegionId | null>(null);
  const [selected, setSelected] = useState<RegionId | null>(null);
  const [activeDest, setActiveDest] = useState<string | null>(null);
  const mapRef = useRef<HTMLDivElement>(null);
  const inView = useInView(mapRef, { once: true, amount: 0.25 });
  const shown = inView || !!reduce;

  const regionCounts = useMemo(() => {
    const m = new Map<RegionId, number>();
    for (const p of provinceCounts) {
      const r = regionOfProvince(p.value);
      if (r) m.set(r, (m.get(r) ?? 0) + p.count);
    }
    return m;
  }, [provinceCounts]);

  const byRegion = useMemo(() => {
    const m = new Map<RegionId, DestinationCardDTO[]>();
    for (const d of destinations) {
      const r = regionOfProvince(d.province);
      if (r) m.set(r, [...(m.get(r) ?? []), d]);
    }
    return m;
  }, [destinations]);

  const focus = selected ? focusViewBox(REGION_SHAPES[selected]!.bbox, desktop) : { str: FULL_VB, scale: 1 };
  const select = useCallback((id: RegionId | null) => {
    setSelected(id);
    setActiveDest(null);
  }, []);

  useEffect(() => {
    if (!selected) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && select(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selected, select]);

  const labelRegion = hovered ?? selected;
  const labelShape = labelRegion ? REGION_SHAPES[labelRegion] : null;
  const labelName = labelRegion ? REGIONS.find((r) => r.id === labelRegion)?.name : null;

  return (
    <div className="relative">
      {/* ---------- Peta ---------- */}
      <div className="relative overflow-hidden rounded-[28px] bg-gradient-to-b from-ocean-800 via-ocean-900 to-[#0a2232] shadow-[0_30px_80px_-30px_rgba(8,30,44,0.8)] ring-1 ring-white/10">
        {/* cahaya atmosfer */}
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_30%_20%,rgba(26,163,157,0.28),transparent_55%),radial-gradient(ellipse_at_80%_90%,rgba(200,117,75,0.14),transparent_50%)]" aria-hidden />
        <div className="pointer-events-none absolute inset-0 opacity-[0.07] [background-image:radial-gradient(#fff_1px,transparent_1px)] [background-size:18px_18px]" aria-hidden />

        <div ref={mapRef} className="relative" style={{ aspectRatio: `${MAP_WIDTH} / ${MAP_HEIGHT}` }}>
          <motion.svg
            className="absolute inset-0 size-full touch-manipulation"
            initial={false}
            animate={{ viewBox: focus.str }}
            transition={{ duration: reduce ? 0 : 1.1, ease: EASE }}
            role="group"
            aria-label="Peta interaktif kepulauan Indonesia. Pilih kelompok pulau untuk melihat destinasi."
            onClick={(e) => {
              if (e.target === e.currentTarget) select(null);
            }}
          >
            <defs>
              <linearGradient id="nj-land" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#FBF8F0" />
                <stop offset="100%" stopColor="#E6DCC6" />
              </linearGradient>
              <linearGradient id="nj-land-active" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#E9A27C" />
                <stop offset="100%" stopColor="#C8754B" />
              </linearGradient>
              <filter id="nj-glow" x="-20%" y="-20%" width="140%" height="140%">
                <feDropShadow dx="0" dy="6" stdDeviation="7" floodColor="#0a1f2c" floodOpacity="0.55" />
              </filter>
            </defs>

            {REGIONS.map((r, i) => {
              const shape = REGION_SHAPES[r.id];
              if (!shape) return null;
              const isSel = selected === r.id;
              const isHover = hovered === r.id;
              const dim = selected && !isSel;
              const lift = isSel ? -5 : isHover ? -3.5 : 0;
              const count = regionCounts.get(r.id) ?? 0;
              return (
                <motion.g
                  key={r.id}
                  initial={false}
                  animate={shown ? { opacity: dim ? 0.38 : 1, y: 0, scale: 1 } : { opacity: 0, y: 26, scale: 0.97 }}
                  transition={{ duration: 0.9, ease: EASE, delay: reduce || selected ? 0 : 0.15 + i * 0.12 }}
                  style={{ transformBox: "fill-box", transformOrigin: "center" }}
                >
                  {/* sisi "tebing" 2.5D */}
                  <path d={shape.d} fill="#07202e" opacity={0.75} transform="translate(0 4)" />
                  <motion.path
                    d={shape.d}
                    fill={isSel ? "url(#nj-land-active)" : "url(#nj-land)"}
                    stroke={isSel ? "#fff" : isHover ? "#1AA39D" : "rgba(18,59,82,0.35)"}
                    strokeWidth={(isSel || isHover ? 1.4 : 0.6) * focus.scale}
                    strokeLinejoin="round"
                    filter={isSel || isHover ? "url(#nj-glow)" : undefined}
                    animate={{ y: lift }}
                    transition={{ type: "spring", stiffness: 260, damping: 24 }}
                    className="cursor-pointer outline-none focus-visible:stroke-teal-500"
                    tabIndex={0}
                    role="button"
                    aria-pressed={isSel}
                    aria-label={`${r.name}: ${count} destinasi`}
                    onMouseEnter={() => setHovered(r.id)}
                    onMouseLeave={() => setHovered((h) => (h === r.id ? null : h))}
                    onFocus={() => setHovered(r.id)}
                    onBlur={() => setHovered((h) => (h === r.id ? null : h))}
                    onClick={() => select(isSel ? null : r.id)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        select(isSel ? null : r.id);
                      }
                    }}
                  />
                </motion.g>
              );
            })}

            {/* penanda destinasi */}
            {destinations.map((d, i) => {
              const { x, y } = project(d.latitude, d.longitude);
              const r = regionOfProvince(d.province);
              const visible = !selected || selected === r;
              const active = activeDest === d.id;
              const s = focus.scale;
              return (
                <motion.g
                  key={d.id}
                  initial={false}
                  animate={shown ? { opacity: visible ? 1 : 0.25, scale: 1 } : { opacity: 0, scale: 0 }}
                  transition={{ delay: reduce || selected ? 0 : 1.1 + i * 0.05, duration: 0.5 }}
                  style={{ transformBox: "fill-box", transformOrigin: "center" }}
                  className="cursor-pointer"
                  onClick={() => {
                    if (r) setSelected(r);
                    setActiveDest(d.id);
                  }}
                >
                  <title>{d.name}</title>
                  <circle cx={x} cy={y} r={(active ? 11 : 8) * s} fill="#C8754B" opacity={0.25} />
                  <circle cx={x} cy={y} r={(active ? 5.5 : 4) * s} fill="#C8754B" stroke="#fff" strokeWidth={1.5 * s} />
                </motion.g>
              );
            })}

            {/* label pulau */}
            <AnimatePresence>
              {labelShape && labelName && (
                <motion.g
                  key={labelRegion}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.25 }}
                  pointerEvents="none"
                >
                  <text
                    x={labelShape.bbox[0] + labelShape.bbox[2] / 2}
                    y={labelShape.bbox[1] - 10 * focus.scale}
                    textAnchor="middle"
                    fontSize={15 * focus.scale}
                    fontWeight={700}
                    fill="#fff"
                    stroke="#0c2a3b"
                    strokeWidth={3 * focus.scale}
                    paintOrder="stroke"
                    style={{ letterSpacing: "0.04em" }}
                  >
                    {labelName}
                  </text>
                </motion.g>
              )}
            </AnimatePresence>
          </motion.svg>

          {!selected && (
            <p className="pointer-events-none absolute bottom-3 left-4 flex items-center gap-1.5 text-xs text-ocean-100/70">
              <Compass className="size-3.5" aria-hidden /> Ketuk atau klik sebuah pulau
            </p>
          )}
          <p className="pointer-events-none absolute bottom-3 right-4 text-[10px] text-ocean-100/50">Peta: Natural Earth</p>
        </div>

        {/* ---------- Panel desktop ---------- */}
        {desktop && (
          <AnimatePresence>
            {selected && (
              <motion.aside
                key={selected}
                initial={{ opacity: 0, x: 40, scale: 0.98 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={{ opacity: 0, x: 30 }}
                transition={{ duration: 0.55, ease: EASE }}
                className="absolute bottom-4 right-4 top-4 flex w-[360px] flex-col overflow-hidden rounded-3xl bg-cream-50/95 shadow-2xl ring-1 ring-white/40 backdrop-blur-md lg:w-[380px]"
                aria-label={`Pratinjau wilayah ${REGIONS.find((r) => r.id === selected)?.name}`}
              >
                <RegionPanel
                  regionId={selected}
                  count={regionCounts.get(selected) ?? 0}
                  items={byRegion.get(selected) ?? []}
                  activeDest={activeDest}
                  setActiveDest={setActiveDest}
                  onClose={() => select(null)}
                />
              </motion.aside>
            )}
          </AnimatePresence>
        )}
      </div>

      {/* ---------- Daftar wilayah (aksesibel & ramah sentuh) ---------- */}
      <ul className="mt-5 flex flex-wrap gap-2" aria-label="Daftar kelompok pulau">
        {REGIONS.map((r) => {
          const n = regionCounts.get(r.id) ?? 0;
          const on = selected === r.id;
          return (
            <li key={r.id}>
              <button
                type="button"
                onClick={() => select(on ? null : r.id)}
                onMouseEnter={() => setHovered(r.id)}
                onMouseLeave={() => setHovered(null)}
                aria-pressed={on}
                className={cn(
                  "inline-flex min-h-10 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition-colors",
                  on ? "border-terracotta-500 bg-terracotta-500 text-white" : "border-ocean-800/15 bg-white text-ocean-800 hover:border-teal-600 hover:bg-ocean-50",
                )}
              >
                {r.name}
                <span className={cn("rounded-full px-1.5 text-xs", on ? "bg-white/25" : "bg-ocean-50 text-ink-muted")}>{n}</span>
              </button>
            </li>
          );
        })}
      </ul>

      {/* ---------- Bottom sheet mobile ---------- */}
      {!desktop && (
        <AnimatePresence>
          {selected && (
            <>
              <motion.div
                key="scrim"
                className="fixed inset-0 z-50 bg-ocean-900/40"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => select(null)}
                aria-hidden
              />
              <motion.aside
                key="sheet"
                role="dialog"
                aria-modal="true"
                aria-label={`Pratinjau wilayah ${REGIONS.find((r) => r.id === selected)?.name}`}
                className="fixed inset-x-0 bottom-0 z-50 flex max-h-[78dvh] flex-col overflow-hidden rounded-t-3xl bg-cream-50 pb-[env(safe-area-inset-bottom)] shadow-2xl"
                initial={{ y: "100%" }}
                animate={{ y: 0 }}
                exit={{ y: "100%" }}
                transition={{ type: "spring", stiffness: 320, damping: 34 }}
                drag="y"
                dragConstraints={{ top: 0, bottom: 0 }}
                dragElastic={{ top: 0, bottom: 0.6 }}
                onDragEnd={(_e, info: PanInfo) => {
                  if (info.offset.y > 120 || info.velocity.y > 600) select(null);
                }}
              >
                <div className="flex justify-center pt-2.5" aria-hidden>
                  <span className="h-1.5 w-10 rounded-full bg-ocean-800/20" />
                </div>
                <RegionPanel
                  regionId={selected}
                  count={regionCounts.get(selected) ?? 0}
                  items={byRegion.get(selected) ?? []}
                  activeDest={activeDest}
                  setActiveDest={setActiveDest}
                  onClose={() => select(null)}
                />
              </motion.aside>
            </>
          )}
        </AnimatePresence>
      )}
    </div>
  );
}

function RegionPanel({
  regionId,
  count,
  items,
  activeDest,
  setActiveDest,
  onClose,
}: {
  regionId: RegionId;
  count: number;
  items: DestinationCardDTO[];
  activeDest: string | null;
  setActiveDest: (id: string | null) => void;
  onClose: () => void;
}) {
  const region = REGIONS.find((r) => r.id === regionId)!;
  const active = items.find((d) => d.id === activeDest) ?? null;
  const cover = active ?? items[0];

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="relative h-44 shrink-0 overflow-hidden bg-ocean-800 md:h-48">
        <AnimatePresence mode="popLayout">
          {cover?.coverImageUrl ? (
            <motion.div
              key={cover.id}
              className="absolute inset-0"
              initial={{ opacity: 0, scale: 1.08 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.7, ease: EASE }}
            >
              <Image src={cover.coverImageUrl} alt={`Foto ${cover.name}`} fill sizes="380px" className="object-cover" />
            </motion.div>
          ) : (
            <div className="absolute inset-0 grid place-items-center bg-gradient-to-br from-ocean-700 to-ocean-900">
              <Compass className="size-10 text-white/30" aria-hidden />
            </div>
          )}
        </AnimatePresence>
        <div className="absolute inset-0 bg-gradient-to-t from-ocean-900/85 via-ocean-900/20 to-transparent" aria-hidden />
        <div className="absolute right-3 top-3 flex gap-2">
          {active && (
            <button type="button" onClick={() => setActiveDest(null)} className="grid size-9 place-items-center rounded-full bg-white/90 text-ocean-800 hover:bg-white" aria-label="Kembali ke daftar wilayah">
              <ArrowLeft className="size-4" aria-hidden />
            </button>
          )}
          <button type="button" onClick={onClose} className="grid size-9 place-items-center rounded-full bg-white/90 text-ocean-800 hover:bg-white" aria-label="Tutup pratinjau">
            <X className="size-4" aria-hidden />
          </button>
        </div>
        <div className="absolute inset-x-5 bottom-4 text-white">
          <motion.p initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="text-[11px] font-bold uppercase tracking-[0.2em] text-terracotta-500">
            {active ? CATEGORY_LABEL[active.category] : `${count} destinasi terkurasi`}
          </motion.p>
          <motion.h3 key={active?.id ?? region.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2, duration: 0.5 }} className="mt-1 text-2xl font-extrabold text-white">
            {active?.name ?? region.name}
          </motion.h3>
          {cover?.coverCredit && <p className="mt-0.5 truncate text-[10px] text-white/60">Foto: {cover.coverCredit}</p>}
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-5">
        <AnimatePresence mode="wait">
          {active ? (
            <motion.div key="dest" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.35 }}>
              <p className="flex items-center gap-1 text-xs font-semibold text-teal-700">
                <MapPin className="size-3.5" aria-hidden /> {active.regency}, {active.province}
              </p>
              <p className="mt-3 text-sm leading-relaxed text-ink">{active.summary}</p>
              {active.isSample && <p className="mt-2 text-[11px] text-amber-700">Data contoh untuk demonstrasi.</p>}
              <Link href={`/destinasi/${active.slug}`} className="mt-5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-ocean-800 text-sm font-semibold text-white hover:bg-ocean-700">
                Lihat detail destinasi <ArrowRight className="size-4" aria-hidden />
              </Link>
            </motion.div>
          ) : (
            <motion.div key="region" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.35 }}>
              <p className="text-sm leading-relaxed text-ink-muted">{region.intro}</p>
              {items.length === 0 ? (
                <div className="mt-5 rounded-2xl border border-dashed border-ocean-800/20 bg-white/70 p-5 text-center">
                  <Compass className="mx-auto size-6 text-teal-600" aria-hidden />
                  <p className="mt-2 text-sm font-semibold text-ocean-800">Belum ada destinasi terkurasi di {region.name}</p>
                  <p className="mt-1 text-xs text-ink-muted">Kenal tempat tersembunyi di sini? Bantu kami melengkapinya.</p>
                  <Link href="/kontribusi" className="mt-3 inline-block text-sm font-semibold text-terracotta-600 hover:underline">
                    Kirim cerita budaya →
                  </Link>
                </div>
              ) : (
                <ul className="mt-4 space-y-2.5">
                  {items.slice(0, 4).map((d, i) => (
                    <motion.li key={d.id} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 + i * 0.07 }}>
                      <button type="button" onClick={() => setActiveDest(d.id)} className="group flex w-full items-center gap-3 rounded-2xl bg-white p-2 text-left ring-1 ring-ocean-800/10 transition hover:ring-teal-600">
                        <span className="relative size-14 shrink-0 overflow-hidden rounded-xl bg-cream-200">
                          {d.coverImageUrl && <Image src={d.coverImageUrl} alt="" fill sizes="56px" className="object-cover transition-transform duration-500 group-hover:scale-110" />}
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-bold text-ocean-800">{d.name}</span>
                          <span className="block truncate text-xs text-ink-muted">
                            {CATEGORY_LABEL[d.category]} · {d.province}
                          </span>
                        </span>
                      </button>
                    </motion.li>
                  ))}
                </ul>
              )}
              {count > 0 && (
                <Link href={`/jelajahi?region=${region.id}`} className="mt-5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-terracotta-500 text-sm font-semibold text-white hover:bg-terracotta-600">
                  Jelajahi Destinasi <ArrowRight className="size-4" aria-hidden />
                </Link>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
