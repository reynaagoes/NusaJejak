import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BookOpenText, Compass, HandHeart, Landmark, Mountain, Route, Sparkles, Tent, Users } from "lucide-react";
import {
  CATEGORIES,
  CATEGORY_LABEL,
  type DestinationCardDTO,
  type EventSummaryDTO,
  type Paginated,
  type StoryHighlightDTO,
} from "@nusajejak/shared";
import { DestinationCard, EventCard } from "@/components/cards";
import { Alert, ButtonLink, Container, EmptyState, SectionHeading } from "@/components/ui";
import { Hero } from "@/features/home/hero";
import { ArchipelagoSection } from "@/features/home/archipelago-section";
import { MaskReveal, Reveal, Stagger, StaggerItem } from "@/features/motion/motion";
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
  const [dest, events, facets, stories] = await Promise.all([
    serverApiSafe<Paginated<DestinationCardDTO>>("/api/destinations?pageSize=48"),
    serverApiSafe<Paginated<EventSummaryDTO>>("/api/events?pageSize=4"),
    serverApiSafe<{ categories: { value: string; count: number }[]; provinces: { value: string; count: number }[] }>("/api/destinations/facets"),
    serverApiSafe<{ items: StoryHighlightDTO[] }>("/api/stories?limit=3"),
  ]);
  const all = dest?.items ?? [];
  const hero = all.find((d) => d.slug === "wae-rebo") ?? all[0];
  const featured = all.filter((d) => d.id !== hero?.id).slice(0, 5);
  const [lead, ...rest] = featured;
  const counts = new Map(facets?.categories.map((c) => [c.value, c.count]));

  return (
    <>
      <Hero image={hero?.coverImageUrl ?? null} credit={hero?.coverCredit ?? null} name={hero?.name ?? null} />

      {!dest && (
        <Container className="mt-10">
          <Alert tone="error">Data destinasi sedang tidak dapat dimuat. Pastikan server API berjalan, lalu muat ulang halaman.</Alert>
        </Container>
      )}

      {/* ---------- C. Jelajah interaktif kepulauan ---------- */}
      <section id="nusantara" aria-labelledby="nusantara-h" className="scroll-mt-20 pt-16 sm:pt-20">
        <Container>
          <Reveal>
            <SectionHeading
              eyebrow="Jelajah Nusantara"
              title="Setiap gugus pulau menyimpan kisahnya"
              description="Pilih pulau pada peta untuk melihat destinasi tersembunyi yang telah dikurasi di wilayah tersebut."
            />
          </Reveal>
          <ArchipelagoSection destinations={all} provinceCounts={facets?.provinces ?? []} />
        </Container>
      </section>

      {/* ---------- Kategori ---------- */}
      <Container className="mt-20">
        <Reveal>
          <SectionHeading eyebrow="Kategori budaya" title="Mulai dari minat Anda" />
        </Reveal>
        <Stagger as="ul" className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {CATEGORIES.map((c) => {
            const Icon = CATEGORY_ICON[c];
            return (
              <StaggerItem as="li" key={c}>
                <Link
                  href={`/jelajahi?category=${c}`}
                  className="group flex h-full flex-col gap-3 rounded-2xl border border-ocean-800/10 bg-white p-4 transition-all duration-300 hover:-translate-y-1 hover:border-teal-600 hover:shadow-[var(--shadow-card)]"
                >
                  <Icon className="size-6 text-teal-600 transition-transform duration-300 group-hover:scale-110" aria-hidden />
                  <span className="font-bold text-ocean-800">{CATEGORY_LABEL[c]}</span>
                  <span className="text-xs text-ink-muted">{counts.get(c) ?? 0} destinasi</span>
                </Link>
              </StaggerItem>
            );
          })}
        </Stagger>
      </Container>

      {/* ---------- A. Indonesia tersembunyi (editorial) ---------- */}
      <Container className="mt-24">
        <Reveal>
          <SectionHeading
            eyebrow="Destinasi tersembunyi"
            title="Indonesia yang belum banyak dikenal"
            description="Kampung adat, situs sejarah, dan ruang budaya yang jarang masuk daftar wisata arus utama."
            action={<ButtonLink href="/jelajahi" variant="outline">Lihat semua</ButtonLink>}
          />
        </Reveal>
        {lead ? (
          <div className="grid gap-6 lg:grid-cols-[1.25fr_1fr]">
            <Link href={`/destinasi/${lead.slug}`} className="group relative block">
              <MaskReveal className="aspect-[4/3] rounded-[20px] bg-ocean-800 lg:aspect-auto lg:h-full lg:min-h-[460px]">
                {lead.coverImageUrl && (
                  <Image src={lead.coverImageUrl} alt={`Foto ${lead.name}`} fill sizes="(min-width:1024px) 55vw, 100vw" className="object-cover transition-transform duration-700 group-hover:scale-105" />
                )}
              </MaskReveal>
              <div className="pointer-events-none absolute inset-0 rounded-[20px] bg-gradient-to-t from-ocean-900/90 via-ocean-900/20 to-transparent" aria-hidden />
              <Reveal className="absolute inset-x-6 bottom-6 text-white" delay={0.3}>
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-terracotta-500">{CATEGORY_LABEL[lead.category]} · {lead.province}</p>
                <h3 className="mt-2 text-2xl font-extrabold text-white sm:text-3xl">{lead.name}</h3>
                <p className="mt-2 max-w-md text-sm text-cream-100/85">{lead.summary}</p>
                <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold">
                  Baca kisahnya <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
                </span>
              </Reveal>
            </Link>
            <Stagger className="grid gap-6 sm:grid-cols-2" gap={0.1}>
              {rest.slice(0, 4).map((d) => (
                <StaggerItem key={d.id}>
                  <DestinationCard d={d} />
                </StaggerItem>
              ))}
            </Stagger>
          </div>
        ) : (
          <EmptyState icon={Compass} title="Belum ada destinasi" description="Destinasi akan tampil setelah ditambahkan oleh admin." />
        )}
      </Container>

      {/* ---------- B. Kisah budaya ---------- */}
      <section className="mt-24 bg-ocean-800 py-20 text-white" aria-labelledby="kisah-h">
        <Container>
          <Reveal>
            <p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-terracotta-500">Narasi budaya lokal</p>
            <h2 id="kisah-h" className="max-w-2xl text-3xl font-extrabold text-white sm:text-4xl">Kisah dari mereka yang menjaganya.</h2>
            <p className="mt-3 max-w-2xl text-ocean-100/80">Cerita kontributor lokal yang telah melewati moderasi, lengkap dengan sumber informasinya.</p>
          </Reveal>
          {stories?.items.length ? (
            <Stagger className="mt-10 grid gap-6 md:grid-cols-3" gap={0.12}>
              {stories.items.map((s) => (
                <StaggerItem key={s.id}>
                  <Link href={`/destinasi/${s.destination.slug}`} className="group flex h-full flex-col overflow-hidden rounded-3xl bg-white/5 ring-1 ring-white/10 transition hover:bg-white/10">
                    <div className="relative aspect-[16/10] overflow-hidden">
                      {(s.imageUrl ?? s.destination.coverImageUrl) && (
                        <Image src={(s.imageUrl ?? s.destination.coverImageUrl)!} alt="" fill sizes="(min-width:768px) 33vw, 100vw" className="object-cover opacity-90 transition-transform duration-700 group-hover:scale-105" />
                      )}
                    </div>
                    <div className="flex flex-1 flex-col p-6">
                      <p className="text-xs font-semibold text-teal-500">{s.destination.name}</p>
                      <h3 className="mt-1 font-bold leading-snug text-white">{s.title}</h3>
                      <p className="mt-2 line-clamp-3 text-sm text-ocean-100/80">{s.body}</p>
                      <p className="mt-auto pt-4 text-xs text-ocean-100/60">{s.authorName ? `Oleh ${s.authorName}` : "Kontributor lokal"}</p>
                    </div>
                  </Link>
                </StaggerItem>
              ))}
            </Stagger>
          ) : (
            <p className="mt-8 text-ocean-100/70">Belum ada narasi terbit. Jadilah yang pertama berbagi.</p>
          )}
          <Stagger className="mt-14 grid gap-6 md:grid-cols-3" gap={0.1}>
            {[
              { icon: BookOpenText, t: "Narasi & etika", d: "Cerita budaya yang dimoderasi, panduan etika berkunjung, dan referensi Wikipedia beratribusi." },
              { icon: Route, t: "Akses & rute", d: "Peta OpenStreetMap, titik transit terdekat, dan estimasi rute OSRM — ditampilkan apa adanya bila data tidak tersedia." },
              { icon: Users, t: "Pertukaran budaya", d: "Ikuti lokakarya, tur jalan kaki, dan diskusi yang diselenggarakan komunitas setempat." },
            ].map((f) => (
              <StaggerItem key={f.t} className="rounded-2xl bg-white/5 p-6 ring-1 ring-white/10">
                <f.icon className="size-7 text-terracotta-500" aria-hidden />
                <h3 className="mt-4 text-lg font-bold text-white">{f.t}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ocean-100/85">{f.d}</p>
              </StaggerItem>
            ))}
          </Stagger>
        </Container>
      </section>

      {/* ---------- D. Pertukaran budaya ---------- */}
      <Container className="mt-20">
        <Reveal>
          <SectionHeading
            eyebrow="Papan pertukaran budaya"
            title="Kegiatan mendatang"
            action={<ButtonLink href="/pertukaran-budaya" variant="outline">Semua kegiatan</ButtonLink>}
          />
        </Reveal>
        {events?.items.length ? (
          <Stagger className="grid gap-4 md:grid-cols-2">
            {events.items.map((e) => (
              <StaggerItem key={e.id}>
                <EventCard e={e} />
              </StaggerItem>
            ))}
          </Stagger>
        ) : (
          <EmptyState icon={Users} title="Belum ada kegiatan mendatang" description="Kontributor lokal dapat menerbitkan kegiatan melalui dasbor." />
        )}
      </Container>

      {/* ---------- E. Penutup ---------- */}
      <Container className="mt-24">
        <Reveal>
          <div className="relative isolate overflow-hidden rounded-[32px] bg-ocean-900 px-6 py-16 text-center sm:px-12 sm:py-20">
            {lead?.coverImageUrl && <Image src={lead.coverImageUrl} alt="" fill sizes="100vw" className="-z-10 object-cover opacity-25" />}
            <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_center,rgba(200,117,75,0.25),transparent_65%)]" aria-hidden />
            <h2 className="text-3xl font-extrabold text-white sm:text-5xl">Setiap Pulau Punya Cerita.</h2>
            <p className="mx-auto mt-4 max-w-xl text-cream-100/85">
              Telusuri destinasi tersembunyi, atau bagikan narasi budaya dari kampung halaman Anda — setiap kiriman ditinjau sebelum terbit.
            </p>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <Link href="/jelajahi" className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-terracotta-500 px-7 font-semibold text-white transition-colors hover:bg-terracotta-600">
                Temukan Ceritanya <ArrowRight className="size-4" aria-hidden />
              </Link>
              <Link href="/kontribusi" className="inline-flex h-12 items-center justify-center rounded-full bg-white/10 px-7 font-semibold text-white ring-1 ring-white/25 transition-colors hover:bg-white/20">
                Kirim cerita budaya
              </Link>
            </div>
          </div>
        </Reveal>
      </Container>
    </>
  );
}
