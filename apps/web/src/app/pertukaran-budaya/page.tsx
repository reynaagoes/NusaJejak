import type { Metadata } from "next";
import Link from "next/link";
import { CalendarX2 } from "lucide-react";
import type { EventSummaryDTO, Paginated } from "@nusajejak/shared";
import { EventCard } from "@/components/cards";
import { Alert, Button, Container, EmptyState, Input, PageHeader, buttonClass } from "@/components/ui";
import { serverApiSafe } from "@/lib/server-api";

export const metadata: Metadata = { title: "Pertukaran Budaya" };
export const dynamic = "force-dynamic";

export default async function BoardPage({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  const sp = await searchParams;
  const params = new URLSearchParams({ page: String(Math.max(1, Number(sp.page) || 1)), pageSize: "12" });
  if (sp.q) params.set("q", sp.q);
  const data = await serverApiSafe<Paginated<EventSummaryDTO>>(`/api/events?${params}`, { revalidate: 0 });

  return (
    <>
      <PageHeader
        title="Papan Pertukaran Budaya"
        description="Lokakarya kerajinan, tur jalan kaki budaya, dan diskusi sejarah yang diselenggarakan komunitas lokal."
      >
        <form role="search" className="mt-6 flex max-w-xl gap-2">
          <label htmlFor="eq" className="sr-only">Cari kegiatan</label>
          <Input id="eq" name="q" defaultValue={sp.q} placeholder="Cari kegiatan atau destinasi…" />
          <Button type="submit">Cari</Button>
        </form>
      </PageHeader>
      <Container className="py-10">
        {!data ? (
          <Alert tone="error">Gagal memuat kegiatan. Silakan coba lagi.</Alert>
        ) : data.items.length === 0 ? (
          <EmptyState
            icon={CalendarX2}
            title={sp.q ? "Tidak ada kegiatan yang cocok" : "Belum ada kegiatan mendatang"}
            description="Kontributor lokal dapat menerbitkan kegiatan baru melalui dasbor."
            action={sp.q ? <Link href="/pertukaran-budaya" className={buttonClass("outline")}>Lihat semua</Link> : undefined}
          />
        ) : (
          <>
            <div className="grid gap-4 md:grid-cols-2">
              {data.items.map((e) => <EventCard key={e.id} e={e} />)}
            </div>
            {data.totalPages > 1 && (
              <nav aria-label="Halaman" className="mt-10 flex items-center justify-center gap-2">
                {data.page > 1 && (
                  <Link className={buttonClass("outline", "sm")} href={`/pertukaran-budaya?${new URLSearchParams({ ...(sp.q ? { q: sp.q } : {}), page: String(data.page - 1) })}`}>
                    ← Sebelumnya
                  </Link>
                )}
                <span className="px-3 text-sm text-ink-muted">Halaman {data.page} dari {data.totalPages}</span>
                {data.page < data.totalPages && (
                  <Link className={buttonClass("outline", "sm")} href={`/pertukaran-budaya?${new URLSearchParams({ ...(sp.q ? { q: sp.q } : {}), page: String(data.page + 1) })}`}>
                    Berikutnya →
                  </Link>
                )}
              </nav>
            )}
          </>
        )}
      </Container>
    </>
  );
}
