import type { Metadata } from "next";
import Link from "next/link";
import { SearchX } from "lucide-react";
import { CATEGORIES, CATEGORY_LABEL, REGIONS, type DestinationCardDTO, type Paginated } from "@nusajejak/shared";
import { DestinationCard } from "@/components/cards";
import { Alert, Button, Container, EmptyState, Input, PageHeader, Select, buttonClass } from "@/components/ui";
import { serverApiSafe } from "@/lib/server-api";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "Jelajahi Destinasi" };

type SP = Promise<{ q?: string; province?: string; category?: string; region?: string; page?: string }>;

export default async function ExplorePage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const params = new URLSearchParams();
  if (sp.q) params.set("q", sp.q);
  if (sp.province) params.set("province", sp.province);
  if (sp.category && (CATEGORIES as readonly string[]).includes(sp.category)) params.set("category", sp.category);
  const region = REGIONS.find((r) => r.id === sp.region);
  if (region && !sp.province) params.set("region", region.id);
  params.set("page", String(Math.max(1, Number(sp.page) || 1)));
  params.set("pageSize", "9");

  const [data, facets] = await Promise.all([
    serverApiSafe<Paginated<DestinationCardDTO>>(`/api/destinations?${params}`, { revalidate: 0 }),
    serverApiSafe<{ provinces: { value: string; count: number }[] }>("/api/destinations/facets"),
  ]);

  const pageHref = (p: number) => {
    const n = new URLSearchParams(params);
    n.set("page", String(p));
    n.delete("pageSize");
    return `/jelajahi?${n}`;
  };
  const hasFilter = !!(sp.q || sp.province || sp.category || region);

  return (
    <>
      <PageHeader
        title={region && !sp.province ? `Jelajahi ${region.name}` : "Jelajahi Destinasi"}
        description={region && !sp.province ? region.intro : "Cari berdasarkan nama, wilayah, atau kategori budaya."}
      >
        <form role="search" aria-label="Filter destinasi" className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_180px_180px_180px_auto]">
          <div>
            <label htmlFor="region" className="sr-only">Kelompok pulau</label>
            <Select id="region" name="region" defaultValue={region?.id ?? ""}>
              <option value="">Semua pulau</option>
              {REGIONS.map((r) => (
                <option key={r.id} value={r.id}>{r.name}</option>
              ))}
            </Select>
          </div>
          <div>
            <label htmlFor="q" className="sr-only">Kata kunci</label>
            <Input id="q" name="q" defaultValue={sp.q} placeholder="Nama destinasi, kabupaten…" />
          </div>
          <div>
            <label htmlFor="province" className="sr-only">Provinsi</label>
            <Select id="province" name="province" defaultValue={sp.province ?? ""}>
              <option value="">Semua provinsi</option>
              {facets?.provinces.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.value} ({p.count})
                </option>
              ))}
            </Select>
          </div>
          <div>
            <label htmlFor="category" className="sr-only">Kategori</label>
            <Select id="category" name="category" defaultValue={sp.category ?? ""}>
              <option value="">Semua kategori</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {CATEGORY_LABEL[c]}
                </option>
              ))}
            </Select>
          </div>
          <Button type="submit">Terapkan</Button>
        </form>
        <div className="mt-4 flex flex-wrap gap-2" aria-label="Kategori cepat">
          {CATEGORIES.map((c) => {
            const n = new URLSearchParams(params);
            n.delete("page");
            n.delete("pageSize");
            const active = sp.category === c;
            if (active) n.delete("category");
            else n.set("category", c);
            return (
              <Link
                key={c}
                href={`/jelajahi?${n}`}
                aria-pressed={active}
                className={cn(
                  "rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors",
                  active ? "border-ocean-800 bg-ocean-800 text-white" : "border-ocean-800/15 bg-white text-ocean-800 hover:bg-ocean-50",
                )}
              >
                {CATEGORY_LABEL[c]}
              </Link>
            );
          })}
        </div>
      </PageHeader>

      <Container className="py-10">
        {!data ? (
          <Alert tone="error">Gagal memuat destinasi. Silakan coba lagi beberapa saat lagi.</Alert>
        ) : data.items.length === 0 ? (
          <EmptyState
            icon={SearchX}
            title="Tidak ada destinasi yang cocok"
            description="Coba kata kunci lain atau hapus beberapa filter."
            action={hasFilter ? <Link href="/jelajahi" className={buttonClass("outline")}>Hapus filter</Link> : undefined}
          />
        ) : (
          <>
            <p className="mb-6 text-sm text-ink-muted" aria-live="polite">
              Menampilkan {data.items.length} dari {data.total} destinasi
            </p>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {data.items.map((d) => (
                <DestinationCard key={d.id} d={d} />
              ))}
            </div>
            {data.totalPages > 1 && (
              <nav aria-label="Halaman" className="mt-10 flex items-center justify-center gap-2">
                {data.page > 1 && <Link className={buttonClass("outline", "sm")} href={pageHref(data.page - 1)}>← Sebelumnya</Link>}
                <span className="px-3 text-sm text-ink-muted">Halaman {data.page} dari {data.totalPages}</span>
                {data.page < data.totalPages && <Link className={buttonClass("outline", "sm")} href={pageHref(data.page + 1)}>Berikutnya →</Link>}
              </nav>
            )}
          </>
        )}
      </Container>
    </>
  );
}
