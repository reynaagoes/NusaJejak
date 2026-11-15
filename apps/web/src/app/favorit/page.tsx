"use client";

import { useEffect, useState } from "react";
import { HeartOff, Trash2 } from "lucide-react";
import type { DestinationCardDTO } from "@nusajejak/shared";
import { DestinationCard } from "@/components/cards";
import { Alert, Button, ButtonLink, Container, EmptyState, PageHeader, Skeleton } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";

type Fav = DestinationCardDTO & { savedAt: string };

export default function FavoritesPage() {
  const [items, setItems] = useState<Fav[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [removing, setRemoving] = useState<string | null>(null);

  useEffect(() => {
    api<{ items: Fav[] }>("/api/favorites")
      .then((r) => setItems(r.items))
      .catch((e) => setError(errorMessage(e)));
  }, []);

  async function remove(id: string) {
    setRemoving(id);
    try {
      await api(`/api/favorites/${id}`, { method: "DELETE" });
      setItems((xs) => xs?.filter((x) => x.id !== id) ?? null);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setRemoving(null);
    }
  }

  return (
    <>
      <PageHeader title="Destinasi Favorit" description="Destinasi yang Anda simpan untuk direncanakan nanti." />
      <Container className="py-10">
        {error && <Alert tone="error" className="mb-6">{error}</Alert>}
        {!items && !error && (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3" role="status">
            <span className="sr-only">Memuat favorit…</span>
            {[0, 1, 2].map((i) => <Skeleton key={i} className="h-80" />)}
          </div>
        )}
        {items && items.length === 0 && (
          <EmptyState
            icon={HeartOff}
            title="Belum ada favorit"
            description="Tekan “Tambah ke Favorit” pada halaman destinasi untuk menyimpannya di sini."
            action={<ButtonLink href="/jelajahi">Jelajahi destinasi</ButtonLink>}
          />
        )}
        {items && items.length > 0 && (
          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((d) => (
              <li key={d.id} className="relative">
                <DestinationCard d={d} />
                <Button
                  variant="outline"
                  size="sm"
                  className="absolute right-3 top-3 z-10 bg-white/95"
                  loading={removing === d.id}
                  onClick={() => remove(d.id)}
                  aria-label={`Hapus ${d.name} dari favorit`}
                >
                  <Trash2 className="size-4" aria-hidden /> Hapus
                </Button>
              </li>
            ))}
          </ul>
        )}
      </Container>
    </>
  );
}
