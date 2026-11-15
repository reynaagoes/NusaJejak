import type { Metadata } from "next";
import { Container, PageHeader } from "@/components/ui";
import { EventForm } from "@/features/dashboard/event-form";

export const metadata: Metadata = { title: "Buat Kegiatan" };

export default function NewEventPage() {
  return (
    <>
      <PageHeader title="Buat Kegiatan Budaya" description="Kegiatan berstatus Terbit akan langsung tampil di Papan Pertukaran Budaya." />
      <Container className="py-8">
        <EventForm />
      </Container>
    </>
  );
}
