"use client";

import Image from "next/image";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { useRef } from "react";
import { ChevronDown, Compass } from "lucide-react";
import { Container } from "@/components/ui";
import { EASE_OUT, WordReveal } from "@/features/motion/motion";

/** Hero sinematik: foto destinasi nyata + pengungkapan teks bertahap + parallax ringan. */
export function Hero({ image, credit, name }: { image: string | null; credit: string | null; name: string | null }) {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const imgY = useTransform(scrollYProgress, [0, 1], reduce ? ["0%", "0%"] : ["0%", "18%"]);
  const contentY = useTransform(scrollYProgress, [0, 1], reduce ? ["0%", "0%"] : ["0%", "25%"]);
  const fade = useTransform(scrollYProgress, [0, 0.8], [1, 0.2]);

  const fadeUp = (delay: number) => ({
    initial: { opacity: 0, y: 18 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.8, ease: EASE_OUT, delay },
  });

  return (
    <section ref={ref} className="relative isolate overflow-hidden bg-ocean-900">
      {image && (
        <motion.div className="absolute inset-0 -z-10" style={{ y: imgY }} initial={{ scale: 1.12, opacity: 0 }} animate={{ scale: 1, opacity: 0.5 }} transition={{ duration: 1.8, ease: EASE_OUT }}>
          <Image src={image} alt="" fill priority sizes="100vw" className="object-cover" />
        </motion.div>
      )}
      <div className="absolute inset-0 -z-10 bg-gradient-to-b from-ocean-900/40 via-ocean-900/55 to-ocean-900" aria-hidden />
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_20%_10%,rgba(26,163,157,0.25),transparent_55%)]" aria-hidden />

      <motion.div style={{ y: contentY, opacity: fade }}>
        <Container className="py-20 sm:py-28 lg:py-32">
          <motion.p {...fadeUp(0.1)} className="mb-5 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-cream-100 ring-1 ring-white/15 backdrop-blur">
            <Compass className="size-3.5" aria-hidden /> Wisata budaya Nusantara
          </motion.p>
          <h1 className="max-w-3xl text-4xl font-extrabold leading-[1.1] text-white sm:text-6xl">
            <WordReveal text="Menapak jejak budaya di sudut-sudut" delay={0.2} />{" "}
            <WordReveal text="tersembunyi" delay={0.55} className="text-terracotta-500" />{" "}
            <WordReveal text="Indonesia." delay={0.65} />
          </h1>
          <motion.p {...fadeUp(0.85)} className="mt-5 max-w-xl text-lg text-cream-100/85">
            Kenali narasi setempat, pahami etika berkunjung, cek akses transportasi, dan ikuti kegiatan bersama komunitas lokal.
          </motion.p>
          <motion.form {...fadeUp(1)} action="/jelajahi" role="search" className="mt-8 flex max-w-xl flex-col gap-2 rounded-2xl bg-white p-2 shadow-2xl shadow-ocean-900/40 sm:flex-row">
            <label htmlFor="hero-q" className="sr-only">Cari destinasi</label>
            <input suppressHydrationWarning id="hero-q" name="q" placeholder="Cari kampung adat, situs sejarah, atau provinsi…" className="h-12 flex-1 rounded-xl px-4 text-ink placeholder:text-ink-muted focus:outline-none" />
            <button type="submit" className="h-12 rounded-xl bg-terracotta-500 px-6 font-semibold text-white transition-colors hover:bg-terracotta-600">
              Jelajahi Nusantara
            </button>
          </motion.form>
          <motion.a {...fadeUp(1.15)} href="#nusantara" className="mt-10 inline-flex items-center gap-2 text-sm font-semibold text-cream-100/80 hover:text-white">
            <ChevronDown className="size-4 motion-safe:animate-bounce" aria-hidden /> Jelajahi peta kepulauan
          </motion.a>
          {credit && <p className="mt-8 text-[11px] text-cream-100/55">Foto: {name} — {credit}</p>}
        </Container>
      </motion.div>
    </section>
  );
}
