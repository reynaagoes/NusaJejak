import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarDays, ChevronLeft, HandHeart, MapPin } from "lucide-react";
import { CATEGORY_LABEL, type DestinationDetailDTO } from "@nusajejak/shared";
import { EventCard } from "@/components/cards";
import { Alert, Badge, Card, Container } from "@/components/ui";
import { FavoriteButton } from "@/features/destinations/favorite-button";
import { WikiReference } from "@/features/destinations/wiki-reference";
import { AccessPanel } from "@/features/destinations/access-panel";
import { StoryList } from "@/features/destinations/story-list";
import { ServerApiError, serverApi } from "@/lib/server-api";

type Params = Promise<{ slug: string }>;

async function load(slug: string) {
  try {
    return await serverApi<DestinationDetailDTO>(`/api/destinations/${encodeURIComponent(slug)}`, { auth: true });
  } catch (e) {
    if (e instanceof ServerApiError && e.status === 404) notFound();
    throw e;
  }
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  try {
    const d = await serverApi<DestinationDetailDTO>(`/api/destinations/${encodeURIComponent((await params).slug)}`);
    return { title: d.name, description: d.summary };
  } catch {
    return { title: "Destinasi" };
  }
}

export default async function DestinationPage({ params }: { params: Params }) {
  const d = await load((await params).slug);
  const gallery = d.images.length ? d.images : d.coverImageUrl ? [{ id: "cover", url: d.coverImageUrl, caption: d.name, credit: d.coverCredit }] : [];

  return (
    <>
      {/* ---------- Galeri / sampul ---------- */}
      <section className="relative bg-ocean-900">
        <div className="relative mx-auto h-[42vh] max-h-[520px] min-h-[280px] max-w-7xl">
          {gallery[0] && (
            <Image src={gallery[0].url} alt={gallery[0].caption ?? d.name} fill priority sizes="100vw" className="object-cover opacity-85" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-ocean-900 via-ocean-900/30 to-transparent" aria-hidden />
          <Container className="absolute inset-x-0 bottom-0 pb-8">
            <Link href="/jelajahi" className="mb-4 inline-flex items-center gap-1 text-sm text-cream-100/90 hover:text-white">
              <ChevronLeft className="size-4" aria-hidden /> Kembali ke Jelajahi
            </Link>
            <div className="flex flex-wrap gap-2">
              <Badge tone="ocean" className="bg-white/95">{CATEGORY_LABEL[d.category]}</Badge>
              {d.isSample && <Badge tone="amber">Data contoh</Badge>}
            </div>
            <h1 className="mt-3 text-3xl font-extrabold text-white sm:text-5xl">{d.name}</h1>
            <p className="mt-2 flex items-center gap-1.5 text-cream-100/90">
              <MapPin className="size-4" aria-hidden /> {d.regency}, {d.province}
            </p>
          </Container>
        </div>
        {gallery[0]?.credit && <p className="mx-auto max-w-6xl px-4 pb-2 text-right text-[11px] text-cream-100/60 sm:px-6">Foto: {gallery[0].credit}</p>}
      </section>

      <Container className="mt-8 grid gap-8 lg:grid-cols-[1fr_360px]">
        <div className="min-w-0 space-y-8">
          <Card className="p-6">
            <h2 className="text-xl font-bold">Ikhtisar Budaya & Sejarah</h2>
            <p className="mt-3 whitespace-pre-line leading-relaxed">{d.overview}</p>
            {d.isSample && (
              <p className="mt-4 text-xs text-ink-muted">
                Ringkasan ini disusun dari informasi umum yang terdokumentasi untuk keperluan demonstrasi. Lihat referensi di bawah dan konfirmasikan kepada pengelola setempat.
              </p>
            )}
          </Card>

          {gallery.length > 1 && (
            <Card className="p-6">
              <h2 className="text-xl font-bold">Galeri</h2>
              <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {gallery.map((g) => (
                  <li key={g.id} className="relative aspect-square overflow-hidden rounded-xl">
                    <Image src={g.url} alt={g.caption ?? d.name} fill sizes="33vw" className="object-cover" />
                  </li>
                ))}
              </ul>
            </Card>
          )}

          <StoryList stories={d.stories} destinationId={d.id} />
          <AccessPanel destinationId={d.id} name={d.name} lat={d.latitude} lon={d.longitude} />
          <WikiReference destinationId={d.id} />
        </div>

        <aside className="space-y-6 lg:sticky lg:top-24 lg:self-start">
          <Card className="p-6">
            <FavoriteButton destinationId={d.id} initial={d.isFavorite} slug={d.slug} />
            <p className="mt-4 text-sm text-ink-muted">{d.summary}</p>
          </Card>

          <Card className="p-6">
            <h2 className="flex items-center gap-2 text-lg font-bold">
              <HandHeart className="size-5 text-terracotta-600" aria-hidden /> Etika Berkunjung
            </h2>
            {d.etiquette.length ? (
              <ul className="mt-3 space-y-2.5 text-sm">
                {d.etiquette.map((e, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-teal-600" aria-hidden />
                    {e}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-ink-muted">Belum ada panduan etika.</p>
            )}
            <Alert tone="info" className="mt-4 text-xs">Aturan adat dapat berubah. Selalu ikuti arahan warga dan pemandu setempat.</Alert>
          </Card>

          <Card className="p-6">
            <h2 className="flex items-center gap-2 text-lg font-bold">
              <CalendarDays className="size-5 text-teal-600" aria-hidden /> Kegiatan di Sini
            </h2>
            {d.upcomingEvents.length ? (
              <div className="mt-3 space-y-3">
                {d.upcomingEvents.map((e) => <EventCard key={e.id} e={e} />)}
              </div>
            ) : (
              <p className="mt-3 text-sm text-ink-muted">Belum ada kegiatan mendatang di destinasi ini.</p>
            )}
          </Card>
        </aside>
      </Container>
    </>
  );
}
