/**
 * Konfigurasi adegan intro sinematik. Ubah teks/durasi di sini tanpa menyentuh logika animasi.
 * Foto: Wikimedia Commons (lisensi tercantum), sama dengan data destinasi contoh — keterangan
 * tempat selalu sesuai foto (tidak ada destinasi yang salah identifikasi).
 */
const commons = (path: string, file: string, w = 1280) =>
  `https://upload.wikimedia.org/wikipedia/commons/thumb/${path}/${file}/${w}px-${file}`;

export interface IntroImage {
  src: string;
  place: string;
  credit: string;
}

export type IntroScene =
  | { id: "archipelago"; duration: number; title: string; lines: string[] }
  | { id: "journey"; duration: number; lines: string[]; images: IntroImage[] }
  | { id: "stories"; duration: number; lines: string[]; images: IntroImage[] }
  | { id: "brand"; duration: number; title: string; subtitle: string };

export const INTRO_SCENES: IntroScene[] = [
  {
    id: "archipelago",
    duration: 3000,
    title: "NUSANTARA",
    lines: ["Ribuan pulau. Beragam budaya. Tak terhitung cerita."],
  },
  {
    id: "journey",
    duration: 2600,
    lines: ["Di setiap sudut Indonesia, tersimpan warisan yang menunggu untuk ditemukan."],
    images: [
      { src: commons("d/d5", "Wae_Rebo_di_Pagi_Hari.jpg"), place: "Wae Rebo, Nusa Tenggara Timur", credit: "Mahmur marganti / Wikimedia Commons, CC BY-SA 4.0" },
      { src: commons("8/8d", "ID-bali-penglipuran-2.jpg"), place: "Desa Penglipuran, Bali", credit: "Balou46 / Wikimedia Commons, CC BY-SA 4.0" },
    ],
  },
  {
    id: "stories",
    duration: 2900,
    lines: ["Setiap tempat punya cerita.", "Setiap perjalanan meninggalkan jejak."],
    images: [
      { src: "https://upload.wikimedia.org/wikipedia/commons/e/e0/View_of_Naga_village.jpg", place: "Kampung Naga, Jawa Barat", credit: "paulus68 / Wikimedia Commons, CC BY 2.0" },
      { src: commons("7/7c", "Pulau_Penyengat.jpg"), place: "Pulau Penyengat, Kepulauan Riau", credit: "Achmad Rabin Taim / Wikimedia Commons, CC BY 2.0" },
    ],
  },
  {
    id: "brand",
    duration: 1900,
    title: "NUSAJEJAK",
    subtitle: "Jelajahi Ceritanya.",
  },
];

/** Durasi animasi keluar overlay (ms). */
export const INTRO_EXIT_MS = 900;
export const INTRO_SESSION_KEY = "nj-intro-seen";

/** Skrip gerbang (dijalankan di <head> sebelum paint). Tanpa JS, atribut tidak diset -> overlay tetap tersembunyi. */
export const INTRO_GATE_SCRIPT = `try{if(sessionStorage.getItem("${INTRO_SESSION_KEY}")||location.pathname!=="/"||matchMedia("(prefers-reduced-motion: reduce)").matches)document.documentElement.dataset.intro="skip";else document.documentElement.dataset.intro="play"}catch(e){document.documentElement.dataset.intro="skip"}`;
