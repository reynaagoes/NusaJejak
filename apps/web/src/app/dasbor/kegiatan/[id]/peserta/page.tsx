"use client";

import Link from "next/link";
import { use, useEffect, useState } from "react";
import { ChevronLeft, Users } from "lucide-react";
import type { EventDetailDTO, RegistrationDTO } from "@nusajejak/shared";
import { api, errorMessage } from "@/lib/api";
import { Alert, Badge, Container, EmptyState, PageHeader, Skeleton } from "@/components/ui";

export default function ParticipantsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [event, setEvent] = useState<EventDetailDTO | null>(null);
  const [regs, setRegs] = useState<RegistrationDTO[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<EventDetailDTO>(`/api/events/${id}`).then(setEvent).catch((e) => setError(errorMessage(e)));
    api<{ items: RegistrationDTO[] }>(`/api/events/${id}/registrations`).then((r) => setRegs(r.items)).catch((e) => setError(errorMessage(e)));
  }, [id]);

  const confirmed = regs?.filter((r) => r.status === "CONFIRMED") ?? [];
  const total = confirmed.reduce((n, r) => n + r.participants, 0);

  return (
    <>
      <PageHeader title="Peserta Kegiatan" description={event?.title}>
        <Link href="/dasbor" className="mt-3 inline-flex items-center gap-1 text-sm text-ink-muted hover:text-ocean-800">
          <ChevronLeft className="size-4" aria-hidden /> Dasbor
        </Link>
      </PageHeader>
      <Container className="py-8">
        <Alert tone="info" className="mb-6">Data kontak peserta bersifat pribadi. Gunakan hanya untuk koordinasi kegiatan ini.</Alert>
        {error && <Alert tone="error">{error}</Alert>}
        {!regs && !error && <Skeleton className="h-40" />}
        {regs && regs.length === 0 && <EmptyState icon={Users} title="Belum ada pendaftar" />}
        {regs && regs.length > 0 && (
          <>
            <p className="mb-3 text-sm text-ink-muted">{confirmed.length} pendaftaran terkonfirmasi · {total} peserta{event?.capacity != null && ` dari kuota ${event.capacity}`}</p>
            <div className="overflow-x-auto rounded-2xl bg-white shadow-[var(--shadow-card)]">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead className="bg-ocean-50 text-xs uppercase text-ink-muted">
                  <tr><th className="p-3">Nama</th><th className="p-3">Email</th><th className="p-3">Ponsel</th><th className="p-3">Jumlah</th><th className="p-3">Catatan</th><th className="p-3">Status</th></tr>
                </thead>
                <tbody className="divide-y divide-ocean-800/10">
                  {regs.map((r) => (
                    <tr key={r.id}>
                      <td className="p-3 font-semibold">{r.fullName}</td>
                      <td className="p-3"><a href={`mailto:${r.email}`} className="text-teal-700 hover:underline">{r.email}</a></td>
                      <td className="p-3">{r.phone}</td>
                      <td className="p-3">{r.participants}</td>
                      <td className="p-3 text-ink-muted">{r.note ?? "—"}</td>
                      <td className="p-3"><Badge tone={r.status === "CONFIRMED" ? "green" : "gray"}>{r.status === "CONFIRMED" ? "Terkonfirmasi" : "Dibatalkan"}</Badge></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </Container>
    </>
  );
}
