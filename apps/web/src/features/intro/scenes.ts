/**
 * Konfigurasi adegan intro sinematik Hanya Mau Tau (100% HD vector & maskot, tanpa screenshot blur).
 */
export type IntroScene =
  | { id: "world"; duration: number; title: string; lines: string[] }
  | { id: "curiosity"; duration: number; lines: string[]; pills: string[] }
  | { id: "brand"; duration: number; title: string; subtitle: string };

export const INTRO_SCENES: IntroScene[] = [
  {
    id: "world",
    duration: 2800,
    title: "PENASARAN?",
    lines: ["Dari ujung dunia sampai hal sepele di dekat kita."],
  },
  {
    id: "curiosity",
    duration: 2600,
    lines: ["Kenapa hal-hal di sekitar kita bekerja seperti itu?"],
    pills: ["Psikologi & Otak", "Ekonomi & Trik Bisnis", "Sains Populer", "Fakta Sehari-hari"],
  },
  {
    id: "brand",
    duration: 2000,
    title: "HANYA MAU TAU",
    subtitle: "Pertanyaan Sepele, Jawaban Bikin Mikir.",
  },
];

/** Durasi animasi keluar overlay (ms). */
export const INTRO_EXIT_MS = 850;
export const INTRO_SESSION_KEY = "hmt-world-intro-seen";

/** Skrip gerbang (dijalankan di <head> sebelum paint). Tanpa JS, atribut tidak diset -> overlay tetap tersembunyi. */
export const INTRO_GATE_SCRIPT = `try{if(sessionStorage.getItem("${INTRO_SESSION_KEY}")||location.pathname!=="/"||matchMedia("(prefers-reduced-motion: reduce)").matches)document.documentElement.dataset.intro="skip";else document.documentElement.dataset.intro="play"}catch(e){document.documentElement.dataset.intro="skip"}`;
