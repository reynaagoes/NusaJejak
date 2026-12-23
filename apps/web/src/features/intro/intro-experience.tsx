"use client";

import Image from "next/image";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { INTRO_EXIT_MS, INTRO_SCENES, INTRO_SESSION_KEY } from "./scenes";
import { IntroLines, IntroSkipButton, IntroTitle, IntroWorldMap } from "./intro-parts";

const EASE = [0.22, 1, 0.36, 1] as const;

type Phase = "init" | "playing" | "exiting" | "done";

function markSeen() {
  try {
    sessionStorage.setItem(INTRO_SESSION_KEY, "1");
  } catch {
    /* storage diblokir */
  }
}

export function IntroExperience() {
  const [phase, setPhase] = useState<Phase>("init");
  const [scene, setScene] = useState(0);
  const finishing = useRef(false);

  const finish = useCallback(() => {
    if (finishing.current) return;
    finishing.current = true;
    markSeen();
    setPhase("exiting");
  }, []);

  // Tentukan apakah intro harus diputar setelah komponen mount di browser.
  // Mendukung juga event kustom "hmt:replay-intro" dari footer untuk putar ulang kapan saja.
  useEffect(() => {
    const startIntro = () => {
      finishing.current = false;
      setScene(0);
      setPhase("playing");
      document.documentElement.dataset.intro = "play";
      document.documentElement.style.overflow = "hidden";
    };

    const attr = document.documentElement.dataset.intro;
    let seen = false;
    try {
      seen = sessionStorage.getItem(INTRO_SESSION_KEY) === "1";
    } catch {
      seen = false;
    }

    if (window.location.pathname === "/" && attr !== "skip" && !seen) {
      startIntro();
    } else {
      document.documentElement.dataset.intro = "skip";
      setPhase("done");
    }

    const onReplay = () => {
      try {
        sessionStorage.removeItem(INTRO_SESSION_KEY);
      } catch {
        /* abaikan */
      }
      startIntro();
    };
    window.addEventListener("hmt:replay-intro", onReplay);
    return () => {
      window.removeEventListener("hmt:replay-intro", onReplay);
      document.documentElement.style.overflow = "";
    };
  }, []);

  // Jadwalkan perpindahan adegan hanya saat phase === "playing".
  useEffect(() => {
    if (phase !== "playing") return;
    const s = INTRO_SCENES[scene];
    if (!s) return;
    const t = window.setTimeout(() => {
      if (scene < INTRO_SCENES.length - 1) {
        setScene(scene + 1);
      } else {
        finish();
      }
    }, s.duration);
    return () => window.clearTimeout(t);
  }, [scene, phase, finish]);

  // Transisi keluar ke beranda.
  useEffect(() => {
    if (phase !== "exiting") return;
    const t = window.setTimeout(() => {
      setPhase("done");
      document.documentElement.style.overflow = "";
      document.documentElement.dataset.intro = "skip";
    }, INTRO_EXIT_MS);
    return () => window.clearTimeout(t);
  }, [phase]);

  // Tutup dengan tombol Escape.
  useEffect(() => {
    if (phase !== "playing") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") finish();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, finish]);

  if (phase === "done") return null;
  const current = INTRO_SCENES[scene]!;

  return (
    <motion.div
      className="nj-intro fixed inset-0 z-[100] overflow-hidden bg-ocean-900 text-white"
      style={phase === "playing" || phase === "exiting" ? { display: "block" } : undefined}
      role="dialog"
      aria-modal="true"
      aria-label="Intro Hanya Mau Tau"
      initial={false}
      animate={
        phase === "exiting"
          ? { opacity: 0, scale: 1.04, clipPath: "inset(0% 0% 100% 0%)" }
          : { opacity: 1, scale: 1, clipPath: "inset(0% 0% 0% 0%)" }
      }
      transition={{ duration: INTRO_EXIT_MS / 1000, ease: EASE }}
    >
      {/* Atmosfer maskot Hanya Mau Tau: deep ink navy + vermilion glow + golden highlight */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_35%,#1b2d4f_0%,#0e1b33_58%,#091324_100%)]" aria-hidden />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_25%_15%,rgba(243,82,49,0.32),transparent_50%)]" aria-hidden />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_80%_80%,rgba(245,200,46,0.22),transparent_48%)]" aria-hidden />

      <IntroWorldMap dim={current.id !== "world"} />

      <AnimatePresence mode="wait">
        <motion.div
          key={current.id}
          className="absolute inset-0 flex items-center justify-center px-6 text-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.45 } }}
          transition={{ duration: 0.6 }}
        >
          {current.id === "world" && (
            <div className="relative drop-shadow-[0_2px_16px_rgba(9,19,36,0.9)]">
              <div
                className="absolute -inset-x-16 -inset-y-12 -z-10 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(9,19,36,0.82),rgba(9,19,36,0.48)_55%,transparent_75%)]"
                aria-hidden
              />
              <IntroTitle text={current.title} className="text-3xl font-extrabold text-cream-50 sm:text-6xl lg:text-7xl" />
              <IntroLines lines={current.lines} delay={0.55} className="mx-auto mt-5 max-w-xl text-base text-cream-100/90 sm:text-xl" />
            </div>
          )}

          {current.id === "curiosity" && (
            <div className="relative flex max-w-3xl flex-col items-center">
              <motion.span
                initial={{ opacity: 0, scale: 0.6, rotate: -12 }}
                animate={{ opacity: 1, scale: 1, rotate: 0 }}
                transition={{ duration: 0.7, ease: EASE }}
                className="mb-5 grid size-16 place-items-center rounded-2xl bg-terracotta-500 text-3xl font-black text-sunny-400 shadow-[0_14px_40px_-10px_rgba(243,82,49,0.75)] ring-2 ring-sunny-400/80"
                aria-hidden
              >
                ?
              </motion.span>
              <IntroLines
                lines={current.lines}
                delay={0.2}
                className="text-2xl font-extrabold leading-snug text-white drop-shadow-[0_2px_18px_rgba(9,19,36,0.8)] sm:text-4xl lg:text-5xl"
              />
              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.55, duration: 0.6, ease: EASE }}
                className="mt-7 flex flex-wrap justify-center gap-2.5"
              >
                {current.pills.map((pill) => (
                  <span
                    key={pill}
                    className="rounded-full bg-white/10 px-4 py-1.5 text-xs font-bold text-sunny-400 ring-1 ring-sunny-400/40 backdrop-blur sm:text-sm"
                  >
                    {pill}
                  </span>
                ))}
              </motion.div>
            </div>
          )}

          {current.id === "brand" && (
            <div className="relative flex flex-col items-center">
              <motion.div
                initial={{ opacity: 0, scale: 0.78, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={{ duration: 0.75, ease: EASE }}
                className="relative mb-6 size-28 overflow-hidden rounded-[28px] bg-terracotta-500 shadow-[0_20px_50px_-14px_rgba(243,82,49,0.7)] ring-4 ring-sunny-400 sm:size-32"
              >
                <Image src="/mascot.png" alt="Maskot Hanya Mau Tau" fill sizes="128px" className="object-cover" />
              </motion.div>
              <IntroTitle text={current.title} className="text-2xl font-extrabold text-cream-50 sm:text-5xl" />
              <motion.p
                className="mt-4 text-lg font-semibold text-sunny-400 sm:text-2xl"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.45, duration: 0.6 }}
              >
                {current.subtitle}
              </motion.p>
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      {/* Indikator adegan */}
      <div className="absolute bottom-6 right-6 z-10 flex items-center gap-2 sm:right-10" aria-hidden>
        {INTRO_SCENES.map((s, i) => (
          <span key={s.id} className="relative h-1.5 w-8 overflow-hidden rounded-full bg-white/25">
            {i < scene && <span className="absolute inset-0 bg-sunny-400" />}
            {i === scene && phase === "playing" && (
              <motion.span
                key={`prog-${s.id}`}
                className="absolute inset-y-0 left-0 bg-sunny-400"
                initial={{ width: "0%" }}
                animate={{ width: "100%" }}
                transition={{ duration: s.duration / 1000, ease: "linear" }}
              />
            )}
          </span>
        ))}
      </div>

      {phase === "playing" && <IntroSkipButton onSkip={finish} />}
    </motion.div>
  );
}
