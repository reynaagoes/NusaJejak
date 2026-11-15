import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarDays, ChevronLeft, Clock, MapPin, UserRound, Users } from "lucide-react";
import type { EventDetailDTO } from "@nusajejak/shared";
import { EventStatusBadge } from "@/components/cards";
import { Badge, Card, Container } from "@/components/ui";
import { RegistrationPanel } from "@/features/events/registration-panel";
import { formatDate, formatTime } from "@/lib/format";
import { ServerApiError, serverApi } from "@/lib/server-api";

type Params = Promise<{ id: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  try {
    const e = await serverApi<EventDetailDTO>(`/api/events/${(await params).id}`);
    return { title: e.title };
  } catch {
    return { title: "Kegiatan" };
  }
}

export default async function EventPage({ params }: { params: Params }) {
  const { id } = await params;
  let e: EventDetailDTO;
  try {
    e = await serverApi<EventDetailDTO>(`/api/events/${encodeURIComponent(id)}`, { auth: true });
  } catch (err) {
    if (err instanceof ServerApiError && err.status === 404) notFound();
    throw err;
  }

  return (
    <Container className="py-8">
      <Link href="/pertukaran-budaya" className="inline-flex items-center gap-1 text-sm text-ink-muted hover:text-ocean-800">
        <ChevronLeft className="size-4" aria-hidden /> Papan Pertukaran Budaya
      </Link>
      <div className="mt-4 grid gap-8 lg:grid-cols-[1fr_400px]">
        <div className="min-w-0">
          <div className="flex flex-wrap gap-2">
            <EventStatusBadge e={e} />
            {e.isSample && <Badge tone="amber">Data contoh</Badge>}
          </div>
          <h1 className="mt-3 text-3xl font-extrabold sm:text-4xl">{e.title}</h1>
          <Card className="mt-6 p-6">
            <dl className="grid gap-4 text-sm sm:grid-cols-2">
              <Info icon={MapPin} label="Destinasi">
                <Link href={`/destinasi/${e.destination.slug}`} className="font-semibold text-teal-700 hover:underline">
                  {e.destination.name}
                </Link>
                <span className="block text-ink-muted">{e.destination.province}</span>
              </Info>
              <Info icon={UserRound} label="Penyelenggara">{e.organizer.name}</Info>
              <Info icon={CalendarDays} label="Tanggal">{formatDate(e.startAt)}</Info>
              <Info icon={Clock} label="Waktu">
                {formatTime(e.startAt)} – {formatTime(e.endAt)}
              </Info>
              <Info icon={MapPin} label="Titik kumpul">{e.meetingPoint}</Info>
              <Info icon={Users} label="Kuota">
                {e.capacity == null ? "Tanpa batas" : `${e.registeredCount}/${e.capacity} terdaftar · ${e.spotsLeft} tersisa`}
              </Info>
            </dl>
          </Card>
          <Card className="mt-6 p-6">
            <h2 className="text-xl font-bold">Tentang kegiatan</h2>
            <p className="mt-3 whitespace-pre-line leading-relaxed">{e.description}</p>
          </Card>
        </div>
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <RegistrationPanel event={e} />
        </aside>
      </div>
    </Container>
  );
}

function Info({ icon: Icon, label, children }: { icon: typeof MapPin; label: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-3">
      <Icon className="mt-0.5 size-4 shrink-0 text-teal-600" aria-hidden />
      <div>
        <dt className="text-xs font-semibold uppercase tracking-wide text-ink-muted">{label}</dt>
        <dd className="mt-0.5">{children}</dd>
      </div>
    </div>
  );
}
