import Link from "next/link";
import { INSTAGRAM_URL, Logo, TIKTOK_URL, YOUTUBE_URL } from "./site-header";
import { ReplayIntroButton } from "./replay-intro-button";

export function SiteFooter() {
  return (
    <footer className="mt-20 bg-ocean-900 pb-24 text-ocean-100 md:pb-0">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-4">
        <div className="md:col-span-2">
          <Logo light />
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-ocean-100/80">
            Tempat nongkrongnya orang yang penasaran. Bahas fakta unik, psikologi, sains sehari-hari, dan cerita tersembunyi di Indonesia dengan bahasa santai tanpa ribet.
          </p>
        </div>
        <div>
          <h2 className="mb-3 text-sm font-bold text-white">Jelajahi</h2>
          <ul className="space-y-2 text-sm">
            <li><Link className="hover:text-sunny-400" href="/">Beranda</Link></li>
            <li><Link className="hover:text-sunny-400" href="/#pembahasan">Artikel &amp; Pembahasan</Link></li>
            <li><Link className="hover:text-sunny-400" href="/#nusantara">Peta Topik</Link></li>
            <li><Link className="hover:text-sunny-400" href="/jelajahi">Eksplorasi</Link></li>
            <li>
              <a className="hover:text-sunny-400" href={YOUTUBE_URL} target="_blank" rel="noopener noreferrer">
                YouTube @HanyaMauTau
              </a>
            </li>
            <li>
              <a className="hover:text-sunny-400" href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer">
                Instagram @hanyamautau.id
              </a>
            </li>
            <li>
              <a className="hover:text-sunny-400" href={TIKTOK_URL} target="_blank" rel="noopener noreferrer">
                TikTok @hanyamautau.id
              </a>
            </li>
          </ul>
        </div>
        <div>
          <h2 className="mb-3 text-sm font-bold text-white">Sumber Konten</h2>
          <ul className="space-y-2 text-sm text-ocean-100/80">
            <li>Video &amp; Shorts: YouTube @HanyaMauTau</li>
            <li>Pemutar: YouTube Embed (nocookie)</li>
            <li>Peta: Natural Earth (domain publik)</li>
            <li>Sinkronisasi: YouTube Feed RSS / API</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-5 text-xs text-ocean-100/60 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>© {new Date().getFullYear()} Hanya Mau Tau — Pertanyaan Sepele, Jawaban Bikin Mikir.</p>
          <ReplayIntroButton />
        </div>
      </div>
    </footer>
  );
}
