"use client";

import Link from "next/link";
import { useState } from "react";
import { Flag, ScrollText } from "lucide-react";
import type { CulturalStoryDTO } from "@nusajejak/shared";
import { useAuth } from "@/features/auth/auth-context";
import { api, errorMessage } from "@/lib/api";
import { Button, Card, EmptyState, Textarea, buttonClass } from "@/components/ui";

export function StoryList({ stories, destinationId }: { stories: CulturalStoryDTO[]; destinationId: string }) {
  return (
    <Card className="p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-xl font-bold">
          <ScrollText className="size-5 text-teal-600" aria-hidden /> Narasi Lokal
        </h2>
        <Link href={`/kontribusi?destinasi=${destinationId}`} className={buttonClass("outline", "sm")}>
          + Bagikan cerita
        </Link>
      </div>
      <div className="mt-4 space-y-5">
        {stories.length === 0 ? (
          <EmptyState icon={ScrollText} title="Belum ada narasi terbit" description="Jadilah yang pertama membagikan cerita budaya dari tempat ini." />
        ) : (
          stories.map((s) => <StoryItem key={s.id} s={s} destinationId={destinationId} />)
        )}
      </div>
    </Card>
  );
}

function StoryItem({ s, destinationId }: { s: CulturalStoryDTO; destinationId: string }) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [state, setState] = useState<{ busy?: boolean; msg?: string; ok?: boolean }>({});

  async function report() {
    setState({ busy: true });
    try {
      await api(`/api/destinations/${destinationId}/stories/${s.id}/report`, { method: "POST", json: { reason } });
      setState({ ok: true, msg: "Terima kasih, laporan Anda akan ditinjau admin." });
      setOpen(false);
    } catch (e) {
      setState({ msg: errorMessage(e) });
    }
  }

  return (
    <article className="border-l-4 border-terracotta-500/60 pl-4">
      <h3 className="font-bold">{s.title}</h3>
      <p className="mt-1 text-xs text-ink-muted">
        {s.authorName ? `Oleh ${s.authorName}` : "Kontributor"} · {new Date(s.createdAt).toLocaleDateString("id-ID")}
      </p>
      <p className="mt-2 whitespace-pre-line text-sm leading-relaxed">{s.body}</p>
      <p className="mt-2 text-xs text-ink-muted">
        <strong>Sumber:</strong> {s.source}
      </p>
      {user && !state.ok && (
        <div className="mt-2">
          {!open ? (
            <button type="button" onClick={() => setOpen(true)} className="inline-flex items-center gap-1 text-xs text-ink-muted hover:text-red-600">
              <Flag className="size-3" aria-hidden /> Laporkan konten
            </button>
          ) : (
            <div className="mt-2 space-y-2">
              <label htmlFor={`r-${s.id}`} className="text-xs font-semibold">Alasan laporan</label>
              <Textarea id={`r-${s.id}`} value={reason} onChange={(e) => setReason(e.target.value)} className="min-h-20 text-sm" />
              <div className="flex gap-2">
                <Button size="sm" variant="danger" loading={state.busy} onClick={report} disabled={reason.trim().length < 10}>
                  Kirim laporan
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setOpen(false)}>Batal</Button>
              </div>
            </div>
          )}
        </div>
      )}
      {state.msg && <p className="mt-1 text-xs text-ink-muted" role="status">{state.msg}</p>}
    </article>
  );
}
