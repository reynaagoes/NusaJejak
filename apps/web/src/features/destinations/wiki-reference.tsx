"use client";

import { useEffect, useState } from "react";
import { BookOpen, ExternalLink } from "lucide-react";
import type { WikipediaReferenceDTO } from "@nusajejak/shared";
import { api } from "@/lib/api";
import { Alert, Card, Skeleton } from "@/components/ui";

export function WikiReference({ destinationId }: { destinationId: string }) {
  const [data, setData] = useState<WikipediaReferenceDTO | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    api<WikipediaReferenceDTO>(`/api/destinations/${destinationId}/reference`)
      .then((d) => alive && setData(d))
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, [destinationId]);

  return (
    <Card className="p-6">
      <h2 className="flex items-center gap-2 text-xl font-bold">
        <BookOpen className="size-5 text-teal-600" aria-hidden /> Referensi Sejarah
      </h2>
      <p className="mt-1 text-xs text-ink-muted">
        Ringkasan dari Wikipedia sebagai referensi eksternal — bukan narasi resmi NusaJejak. Selalu periksa sumber aslinya.
      </p>
      <div className="mt-4" aria-live="polite">
        {!data && !failed && (
          <div className="space-y-2" role="status">
            <span className="sr-only">Memuat referensi…</span>
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
          </div>
        )}
        {(failed || data?.status === "unavailable") && (
          <Alert tone="warning">{data?.message ?? "Referensi Wikipedia sementara tidak tersedia."}</Alert>
        )}
        {data?.status === "not_found" && <p className="text-sm text-ink-muted">{data.message}</p>}
        {data?.status === "ok" && (
          <article>
            <h3 className="font-bold">{data.title}</h3>
            <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-ink">{data.extract}</p>
            {data.message && <p className="mt-2 text-xs text-amber-700">{data.message}</p>}
            <p className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-muted">
              <a href={data.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-semibold text-teal-700 hover:underline">
                Baca di Wikipedia ({data.lang?.toUpperCase()}) <ExternalLink className="size-3" aria-hidden />
              </a>
              <span>{data.license}</span>
              {data.fetchedAt && <span>Diambil {new Date(data.fetchedAt).toLocaleDateString("id-ID")}</span>}
            </p>
          </article>
        )}
      </div>
    </Card>
  );
}
