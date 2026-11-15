import Image from "next/image";
import Link from "next/link";
import { CalendarDays, MapPin, Users } from "lucide-react";
import { CATEGORY_LABEL, type DestinationCardDTO, type EventSummaryDTO } from "@nusajejak/shared";
import { formatDate, formatShortDate, formatTime } from "@/lib/format";
import { Badge } from "./ui";

export function DestinationCard({ d, priority }: { d: DestinationCardDTO; priority?: boolean }) {
  return (
    <article className="group relative flex flex-col overflow-hidden rounded-[var(--radius-card)] bg-white shadow-[var(--shadow-card)] transition-transform duration-300 hover:-translate-y-1">
      <div className="relative aspect-[4/3] overflow-hidden bg-cream-200">
        {d.coverImageUrl ? (
          <Image
            src={d.coverImageUrl}
            alt={`Foto ${d.name}`}
            fill
            priority={priority}
            sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="grid h-full place-items-center text-ink-muted">Tanpa foto</div>
        )}
        <div className="absolute left-3 top-3 flex gap-2">
          <Badge tone="ocean" className="bg-white/95 backdrop-blur">{CATEGORY_LABEL[d.category]}</Badge>
          {d.isSample && <Badge tone="amber" className="bg-amber-100/95">Contoh</Badge>}
        </div>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <p className="flex items-center gap-1 text-xs font-semibold text-teal-700">
          <MapPin className="size-3.5" aria-hidden /> {d.regency}, {d.province}
        </p>
        <h3 className="mt-1.5 text-lg font-bold leading-snug">
          <Link href={`/destinasi/${d.slug}`} className="after:absolute after:inset-0 focus-visible:outline-none">
            {d.name}
          </Link>
        </h3>
        <p className="mt-2 line-clamp-2 text-sm text-ink-muted">{d.summary}</p>
        <span className="mt-auto pt-4 text-sm font-semibold text-terracotta-600 group-hover:underline" aria-hidden>
          Lihat detail →
        </span>
      </div>
    </article>
  );
}

export function EventStatusBadge({ e }: { e: EventSummaryDTO }) {
  if (e.status === "CANCELLED") return <Badge tone="red">Dibatalkan</Badge>;
  if (e.status === "DRAFT") return <Badge tone="gray">Draf</Badge>;
  if (new Date(e.startAt) <= new Date()) return <Badge tone="gray">Pendaftaran ditutup</Badge>;
  if (e.spotsLeft === 0) return <Badge tone="red">Kuota penuh</Badge>;
  return <Badge tone="green">Pendaftaran dibuka</Badge>;
}

export function EventCard({ e }: { e: EventSummaryDTO }) {
  const d = new Date(e.startAt);
  return (
    <article className="group relative flex gap-4 rounded-[var(--radius-card)] bg-white p-5 shadow-[var(--shadow-card)] transition-transform hover:-translate-y-0.5">
      <div className="flex w-16 shrink-0 flex-col items-center justify-center rounded-2xl bg-ocean-800 py-3 text-white" aria-hidden>
        <span className="text-2xl font-extrabold leading-none">{d.toLocaleDateString("id-ID", { day: "numeric", timeZone: "Asia/Jakarta" })}</span>
        <span className="mt-1 text-xs uppercase">{d.toLocaleDateString("id-ID", { month: "short", timeZone: "Asia/Jakarta" })}</span>
      </div>
      <div className="min-w-0 flex-1">
        <div className="mb-1.5 flex flex-wrap gap-2">
          <EventStatusBadge e={e} />
          {e.isSample && <Badge tone="amber">Contoh</Badge>}
        </div>
        <h3 className="font-bold leading-snug">
          <Link href={`/pertukaran-budaya/${e.id}`} className="after:absolute after:inset-0">
            {e.title}
          </Link>
        </h3>
        <ul className="mt-2 space-y-1 text-sm text-ink-muted">
          <li className="flex items-center gap-1.5">
            <MapPin className="size-3.5 shrink-0" aria-hidden /> {e.destination.name}
          </li>
          <li className="flex items-center gap-1.5">
            <CalendarDays className="size-3.5 shrink-0" aria-hidden />
            <span className="sr-only">{formatDate(e.startAt)}</span>
            <span aria-hidden>{formatShortDate(e.startAt)}</span>, {formatTime(e.startAt)}
          </li>
          <li className="flex items-center gap-1.5">
            <Users className="size-3.5 shrink-0" aria-hidden />
            {e.capacity == null ? "Tanpa batas kuota" : `${e.spotsLeft} dari ${e.capacity} kursi tersisa`} · {e.organizer.name}
          </li>
        </ul>
      </div>
    </article>
  );
}
