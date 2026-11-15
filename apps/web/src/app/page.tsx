import Image from "next/image";
import Link from "next/link";
import { BookOpenText, Compass, HandHeart, Landmark, Mountain, Route, Sparkles, Tent, Users } from "lucide-react";
import { CATEGORIES, CATEGORY_LABEL, type DestinationCardDTO, type EventSummaryDTO, type Paginated } from "@nusajejak/shared";
import { DestinationCard, EventCard } from "@/components/cards";
import { Alert, ButtonLink, Container, EmptyState, SectionHeading } from "@/components/ui";
import { serverApiSafe } from "@/lib/server-api";

const CATEGORY_ICON = {
  KAMPUNG_ADAT: Tent,
  SITUS_SEJARAH: Landmark,
  ALAM_BUDAYA: Mountain,
  RELIGI_RITUAL: Sparkles,
  KERAJINAN: HandHeart,
} as const;

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [dest, events, facets] = await Promise.all([
    serverApiSafe<Paginated<DestinationCardDTO>>("/api/destinations?pageSize=6"),
    serverApiSafe<Paginated<EventSummaryDTO>>("/api/events?pageSize=4"),
    serverApiSafe<{ categories: { value: string; count: number }[] }>("/api/destinations/facets"),
  ]);
  const hero = dest?.items[0];
  const counts = new Map(facets?.categories.map((c) => [c.value, c.count]));

  return (
    <>
      {/* ---------- Hero ---------- */}
      <section className="relative isolate overflow-hidden bg-ocean-900">
        {hero?.coverImageUrl && (
          <Image src={hero.coverImageUrl} alt="" fill priority sizes="100vw" className="-z-10 object-cover opacity-45" />
        )}
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-ocean-900/40 via-ocean-900/60 to-ocean-900" aria-hidden />
        <Container className="py-20 sm:py-28">
          <p className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-cream-100 backdrop-blur">
            <Compass className="size-3.5" aria-hidden /> Wisata budaya Nusantara
          </p>
          <h1 className="max-w-3xl text-4xl font-extrabold leading-[1.1] text-white sm:text-6xl">
            Menapak jejak budaya di sudut-sudut <span className="text-terracotta-500">tersembunyi</span> Indonesia.
          </h1>
          <p className="mt-5 max-w-xl text-lg text-cream-100/85">
            Kenali narasi setempat, pahami etika berkunjung, cek akses transportasi, dan ikuti kegiatan bersama komunitas lokal.
          </p>
          <form action="/jelajahi" role="search" className="mt-8 flex max-w-xl flex-col gap-2 rounded-2xl bg-white p-2 shadow-xl sm:flex-row">
            <label htmlFor="hero-q" className="sr-only">Cari destinasi</label>
            <input
              id="hero-q"
              name="q"
              placeholder="Cari kampung adat, situs sejarah, atau provinsi…"
              className="h-12 flex-1 rounded-xl px-4 text-ink placeholder:text-ink-muted focus:outline-none"
            />
            <button type="submit" className="h-12 rounded-xl bg-terracotta-500 px-6 font-semibold text-white hover:bg-terracotta-600">
              Jelajahi Nusantara
            </button>
          </form>
          {hero?.coverCredit && <p className="mt-10 text-[11px] text-cream-100/60">Foto: {hero.name} — {hero.coverCredit}</p>}
        </Container>
      </section>

      {!dest && (
        <Container className="mt-10">
          <Alert tone="error">Data destinasi sedang tidak dapat dimuat. Pastikan server API berjalan, lalu muat ulang halaman.</Alert>
        </Container>
      )}

      {/* ---------- Kategori ---------- */}
      <Container className="mt-16">
        <SectionHeading eyebrow="Kategori budaya" title="Mulai dari minat Anda" />
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {CATEGORIES.map((c) => {
            const Icon = CATEGORY_ICON[c];
            return (
              <li key={c}>
                <Link
                  href={`/jelajahi?category=${c}`}
                  className="flex h-full flex-col gap-3 rounded-2xl border border-ocean-800/10 bg-white p-4 transition-colors hover:border-teal-600 hover:bg-ocean-50"
                >
                  <Icon className="size-6 text-teal-600" aria-hidden />
                  <span className="font-bold text-ocean-800">{CATEGORY_LABEL[c]}</span>
                  <span className="text-xs text-ink-muted">{counts.get(c) ?? 0} destinasi</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </Container>

      {/* ---------- Destinasi unggulan ---------- */}
      <Container className="mt-20">
        <SectionHeading
          eyebrow="Destinasi tersembunyi"
          title="Pilihan untuk dijelajahi"
          description="Kampung adat, situs sejarah, dan ruang budaya yang jarang masuk daftar wisata arus utama."
          action={<ButtonLink href="/jelajahi" variant="outline">Lihat semua</ButtonLink>}
        />
        {dest?.items.length ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {dest.items.map((d, i) => (
              <DestinationCard key={d.id} d={d} priority={i < 3} />
            ))}
          </div>
        ) : (
          <EmptyState icon={Compass} title="Belum ada destinasi" description="Destinasi akan tampil setelah ditambahkan oleh admin." />
        )}
      </Container>

      {/* ---------- Sorotan budaya ---------- */}
      <section className="mt-24 bg-ocean-800 py-16 text-white">
        <Container>
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-terracotta-500">Cara NusaJejak membantu</p>
          <h2 className="max-w-2xl text-3xl font-extrabold text-white">Berkunjung sebagai tamu yang memahami, bukan sekadar penonton.</h2>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {[
              { icon: BookOpenText, t: "Narasi & etika", d: "Cerita budaya dari kontributor lokal yang dimoderasi, dilengkapi panduan etika berkunjung dan referensi Wikipedia beratribusi." },
              { icon: Route, t: "Akses & rute", d: "Peta interaktif OpenStreetMap, titik transit terdekat, dan estimasi rute OSRM — ditampilkan apa adanya bila data tidak tersedia." },
              { icon: Users, t: "Pertukaran budaya", d: "Ikuti lokakarya, tur jalan kaki, dan diskusi yang diselenggarakan komunitas setempat." },
            ].map((f) => (
              <div key={f.t} className="rounded-2xl bg-white/5 p-6 ring-1 ring-white/10">
                <f.icon className="size-7 text-terracotta-500" aria-hidden />
                <h3 className="mt-4 text-lg font-bold text-white">{f.t}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ocean-100/85">{f.d}</p>
              </div>
            ))}
          </div>
        </Container>
      </section>

      {/* ---------- Kegiatan ---------- */}
      <Container className="mt-20">
        <SectionHeading
          eyebrow="Papan pertukaran budaya"
          title="Kegiatan mendatang"
          action={<ButtonLink href="/pertukaran-budaya" variant="outline">Semua kegiatan</ButtonLink>}
        />
        {events?.items.length ? (
          <div className="grid gap-4 md:grid-cols-2">
            {events.items.map((e) => (
              <EventCard key={e.id} e={e} />
            ))}
          </div>
        ) : (
          <EmptyState icon={Users} title="Belum ada kegiatan mendatang" description="Kontributor lokal dapat menerbitkan kegiatan melalui dasbor." />
        )}
      </Container>

      {/* ---------- Ajakan kontributor ---------- */}
      <Container className="mt-20">
        <div className="flex flex-col items-start gap-6 rounded-[var(--radius-card)] bg-terracotta-500 p-8 text-white sm:flex-row sm:items-center sm:justify-between sm:p-10">
          <div>
            <h2 className="text-2xl font-extrabold text-white">Punya cerita budaya dari kampung halaman?</h2>
            <p className="mt-2 max-w-xl text-white/90">Bagikan narasi lokal beserta sumbernya. Tim moderasi meninjau setiap kiriman sebelum terbit.</p>
          </div>
          <Link href="/kontribusi" className="inline-flex h-12 items-center rounded-full bg-white px-6 font-semibold text-terracotta-600 hover:bg-cream-100">
            Kirim cerita
          </Link>
        </div>
      </Container>
    </>
  );
}
