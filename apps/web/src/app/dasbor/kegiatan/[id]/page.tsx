import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { EventDetailDTO } from "@nusajejak/shared";
import { Alert, Container, PageHeader } from "@/components/ui";
import { EventForm } from "@/features/dashboard/event-form";
import { ServerApiError, serverApi } from "@/lib/server-api";

export const metadata: Metadata = { title: "Ubah Kegiatan" };

export default async function EditEventPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let e: EventDetailDTO;
  try {
    e = await serverApi<EventDetailDTO>(`/api/events/${encodeURIComponent(id)}`, { auth: true });
  } catch (err) {
    if (err instanceof ServerApiError && err.status === 404) notFound();
    throw err;
  }
  return (
    <>
      <PageHeader title="Ubah Kegiatan" description={e.title} />
      <Container className="py-8">
        {e.isOwner ? <EventForm initial={e} /> : <Alert tone="error">Anda tidak memiliki akses untuk mengubah kegiatan ini.</Alert>}
      </Container>
    </>
  );
}
