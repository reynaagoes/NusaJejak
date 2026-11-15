import Link from "next/link";
import { Logo } from "./site-header";

export function SiteFooter() {
  return (
    <footer className="mt-20 bg-ocean-900 pb-24 text-ocean-100 md:pb-0">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-4">
        <div className="md:col-span-2">
          <Logo light />
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-ocean-100/80">
            Platform untuk menemukan destinasi tersembunyi, memahami narasi budaya setempat, dan terhubung dengan kegiatan komunitas
            di seluruh Nusantara.
          </p>
        </div>
        <div>
          <h2 className="mb-3 text-sm font-bold text-white">Jelajahi</h2>
          <ul className="space-y-2 text-sm">
            <li><Link className="hover:text-white" href="/jelajahi">Destinasi</Link></li>
            <li><Link className="hover:text-white" href="/pertukaran-budaya">Pertukaran Budaya</Link></li>
            <li><Link className="hover:text-white" href="/kontribusi">Kirim Cerita Budaya</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="mb-3 text-sm font-bold text-white">Sumber Data</h2>
          <ul className="space-y-2 text-sm text-ocean-100/80">
            <li>Peta: © kontributor OpenStreetMap</li>
            <li>Rute: OSRM</li>
            <li>Referensi: Wikipedia (CC BY-SA)</li>
            <li>Foto: Wikimedia Commons</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <p className="mx-auto max-w-6xl px-4 py-5 text-xs text-ocean-100/60 sm:px-6">
          © {new Date().getFullYear()} NusaJejak — proyek akademik (PAWM & TST). Data bertanda “Contoh” hanya untuk demonstrasi.
        </p>
      </div>
    </footer>
  );
}
