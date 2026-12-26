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
        <motion.div className="absolute inset-0 -z-10" style={{ y: imgY }} initial={{ scale: 1.08, opacity: 0 }} animate={{ scale: 1, opacity: 0.72 }} transition={{ duration: 1.4, ease: EASE_OUT }}>
          <Image src={image} alt="" fill priority unoptimized={image.startsWith("http")} sizes="100vw" className="object-cover" />
        </motion.div>
      )}
      <div className="absolute inset-0 -z-10 bg-gradient-to-b from-ocean-900/65 via-ocean-900/55 to-ocean-900/80" aria-hidden />
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-ocean-900/70 via-ocean-900/30 to-transparent" aria-hidden />

      <motion.div style={{ y: contentY, opacity: fade }}>
        <Container className="grid items-center gap-10 py-16 sm:py-24 lg:grid-cols-[1.25fr_0.75fr] lg:gap-12 lg:py-28">
          <div>
            <motion.p {...fadeUp(0.1)} className="mb-5 inline-flex items-center gap-2 rounded-full bg-sunny-400 px-3.5 py-1 text-xs font-extrabold uppercase tracking-[0.14em] text-ocean-900 shadow-sm">
              <Compass className="size-3.5" aria-hidden /> Hanya Mau Tau · Edutainment
            </motion.p>
            <h1 className="max-w-3xl text-4xl font-extrabold leading-[1.08] text-white sm:text-6xl">
              <WordReveal text="Jawaban ringan buat pertanyaan yang bikin" delay={0.2} />{" "}
              <WordReveal text="penasaran" delay={0.55} className="text-sunny-400" />{" "}
              <WordReveal text="banget." delay={0.65} />
            </h1>
            <motion.p {...fadeUp(0.85)} className="mt-5 max-w-xl text-lg text-cream-100/90">
              Ngulik video &amp; Shorts terbaru, fakta unik, fenomena sehari-hari, dan cerita tersembunyi di seluruh Indonesia — bahasa santai, tanpa ribet.
            </motion.p>
            <motion.form {...fadeUp(1)} action="/jelajahi" role="search" className="mt-8 flex max-w-xl flex-col gap-2 rounded-2xl bg-white p-2 shadow-2xl shadow-ocean-900/50 sm:flex-row">
              <label htmlFor="hero-q" className="sr-only">Cari topik atau tempat</label>
              <input suppressHydrationWarning id="hero-q" name="q" placeholder="Cari topik atau video yang bikin penasaran…" className="h-12 flex-1 rounded-xl px-4 text-ink placeholder:text-ink-muted focus:outline-none" />
              <button type="submit" className="h-12 rounded-xl bg-terracotta-500 px-6 font-bold text-white transition-all hover:bg-terracotta-600">
                Cari Tau Sekarang
              </button>
            </motion.form>
            <motion.div {...fadeUp(1.15)} className="mt-8 flex flex-wrap items-center gap-6">
              <a href="#video" className="inline-flex items-center gap-2 text-sm font-bold text-sunny-400 hover:underline">
                <ChevronDown className="size-4 motion-safe:animate-bounce" aria-hidden /> Tonton video &amp; Shorts
              </a>
              <a href="#pembahasan" className="inline-flex items-center gap-2 text-sm font-semibold text-cream-100/90 hover:text-white">
                Baca pembahasan
              </a>
              <a href="#nusantara" className="inline-flex items-center gap-2 text-sm font-semibold text-cream-100/75 hover:text-white">
                Lihat peta rasa ingin tahu
              </a>
            </motion.div>
            {credit && <p className="mt-8 text-[11px] text-cream-100/55">Foto: {name} — {credit}</p>}
          </div>

          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.9, ease: EASE_OUT, delay: 0.35 }}
            className="mx-auto w-56 sm:w-72 lg:w-full lg:max-w-sm"
          >
            <motion.div
              animate={reduce ? undefined : { y: [0, -10, 0] }}
              transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut" }}
              className="relative aspect-square overflow-hidden rounded-[36px] bg-terracotta-500 shadow-[0_24px_60px_-16px_rgba(243,82,49,0.65)] ring-4 ring-sunny-400/90"
            >
              <Image
                src="/mascot.png"
                alt="Maskot Hanya Mau Tau"
                fill
                priority
                sizes="(min-width:1024px) 384px, 288px"
                className="object-cover"
              />
            </motion.div>
          </motion.div>
        </Container>
      </motion.div>
    </section>
  );
}
