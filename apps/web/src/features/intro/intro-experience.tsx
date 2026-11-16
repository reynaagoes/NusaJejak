"use client";

/**
 * Intro sinematik NusaJejak — orkestrasi timeline, persistensi sesi, aksesibilitas.
 *
 * Anti-kedip: overlay dirender di server; skrip inline (INTRO_GATE_SCRIPT) di <head> menandai
 * <html data-intro="skip"> SEBELUM paint bila sesi sudah melihat intro atau pengguna memilih
 * reduced motion -> CSS menyembunyikan overlay. Markup server & klien identik (tanpa hydration mismatch).
 */
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Logo } from "@/components/site-header";
import { INTRO_EXIT_MS, INTRO_SCENES, INTRO_SESSION_KEY } from "./scenes";
import { IntroArchipelago, IntroImages, IntroLines, IntroSkipButton, IntroTitle } from "./intro-parts";

const EASE = [0.22, 1, 0.36, 1] as const;


type Phase = "playing" | "exiting" | "done";

function markSeen() {
  try {
    sessionStorage.setItem(INTRO_SESSION_KEY, "1");
  } catch {
    /* storage diblokir: intro tetap tidak menghalangi akses */
  }
}

export function IntroExperience() {
  const [phase, setPhase] = useState<Phase>("playing");
  const [scene, setScene] = useState(0);
  const finishing = useRef(false);

  const finish = useCallback(() => {
    if (finishing.current) return;
    finishing.current = true;
    markSeen();
    setPhase("exiting");
  }, []);

  // Keputusan main/lewati dibaca dari atribut yang diset skrip gerbang (sudah ada sebelum hidrasi).
  useEffect(() => {
    if (document.documentElement.dataset.intro !== "play") {
      setPhase("done");
      return;
    }
    markSeen(); // refresh di tengah intro tidak memutar ulang
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, []);

  // Satu timeline terkontrol: tiap adegan menjadwalkan berikutnya; timer selalu dibersihkan
  // (aman untuk React Strict Mode yang menjalankan efek dua kali).
  useEffect(() => {
    if (phase !== "playing") return;
    const s = INTRO_SCENES[scene];
    if (!s) return;
    const t = setTimeout(() => (scene < INTRO_SCENES.length - 1 ? setScene(scene + 1) : finish()), s.duration);
    return () => clearTimeout(t);
  }, [scene, phase, finish]);

  useEffect(() => {
    if (phase !== "exiting") return;
    const t = setTimeout(() => {
      setPhase("done");
      document.documentElement.style.overflow = "";
      document.documentElement.dataset.intro = "skip";
    }, INTRO_EXIT_MS);
    return () => clearTimeout(t);
  }, [phase]);

  useEffect(() => {
    if (phase !== "playing") return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && finish();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, finish]);

  if (phase === "done") return null;
  const current = INTRO_SCENES[scene]!;

  return (
    <motion.div
      className="nj-intro fixed inset-0 z-[100] overflow-hidden bg-ocean-900 text-white"
      role="dialog"
      aria-modal="true"
      aria-label="Intro NusaJejak"
      initial={false}
      animate={
        phase === "exiting"
          ? { opacity: 0, scale: 1.04, clipPath: "inset(0% 0% 100% 0%)" }
          : { opacity: 1, scale: 1, clipPath: "inset(0% 0% 0% 0%)" }
      }
      transition={{ duration: INTRO_EXIT_MS / 1000, ease: EASE }}
    >
      {/* atmosfer laut dalam */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_35%,#1a4d68_0%,#0c2a3b_55%,#06192a_100%)]" aria-hidden />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_25%_15%,rgba(26,163,157,0.22),transparent_50%)]" aria-hidden />

      <IntroArchipelago dim={current.id !== "archipelago"} />

      <AnimatePresence mode="sync">
        <motion.div
          key={current.id}
          className="absolute inset-0 flex items-center justify-center px-6 text-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.6 } }}
          transition={{ duration: 0.8 }}
        >
          {current.id === "archipelago" && (
            <div className="relative drop-shadow-[0_2px_14px_rgba(6,25,42,0.9)]">
              <div className="absolute -inset-x-16 -inset-y-12 -z-10 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(6,25,42,0.78),rgba(6,25,42,0.45)_55%,transparent_75%)]" aria-hidden />
              <IntroTitle css text={current.title} className="text-3xl font-extrabold text-cream-50 sm:text-6xl lg:text-7xl" />
              <IntroLines css lines={current.lines} delay={1.1} className="mx-auto mt-5 max-w-xl text-base text-cream-100/85 sm:text-xl" />
            </div>
          )}

          {(current.id === "journey" || current.id === "stories") && (
            <>
              <IntroImages images={current.images} sceneMs={current.duration} />
              <IntroLines
                lines={current.lines}
                gap={current.id === "stories" ? 1.1 : 0.5}
                delay={0.5}
                className="relative z-10 mx-auto max-w-3xl text-2xl font-bold leading-snug text-white drop-shadow-[0_2px_18px_rgba(6,25,42,0.7)] sm:text-4xl lg:text-5xl"
              />
            </>
          )}

          {current.id === "brand" && (
            <div className="relative flex flex-col items-center">
              <motion.div initial={{ opacity: 0, scale: 0.8, y: 10 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ duration: 0.9, ease: EASE }} className="mb-6 [&_a]:pointer-events-none">
                <div className="scale-150">
                  <Logo light />
                </div>
              </motion.div>
              <IntroTitle text={current.title} className="text-2xl font-extrabold text-cream-50 sm:text-5xl" />
              <motion.p
                className="mt-4 text-lg text-terracotta-500 sm:text-2xl"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.6, duration: 0.7 }}
              >
                {current.subtitle}
              </motion.p>
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      {/* indikator adegan (bukan indikator pemuatan palsu) */}
      <div className="absolute bottom-6 right-6 z-10 flex gap-1.5 sm:right-10" aria-hidden>
        {INTRO_SCENES.map((s, i) => (
          <span key={s.id} className={`h-1 rounded-full transition-all duration-500 ${i === scene ? "w-6 bg-terracotta-500" : "w-2 bg-white/30"}`} />
        ))}
      </div>

      {phase === "playing" && <IntroSkipButton onSkip={finish} />}
    </motion.div>
  );
}
