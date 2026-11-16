"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { EVENT_STATUSES, EVENT_STATUS_LABEL, type DestinationCardDTO, type EventDetailDTO, type EventStatus, type Paginated } from "@nusajejak/shared";
import { ApiError, api, errorMessage } from "@/lib/api";
import { toLocalInput } from "@/lib/format";
import { Alert, Button, Card, Field, Input, Select, Textarea } from "@/components/ui";

type Values = {
  destinationId: string;
  title: string;
  description: string;
  meetingPoint: string;
  startAt: string;
  endAt: string;
  capacity: string;
  status: EventStatus;
};

export function EventForm({ initial }: { initial?: EventDetailDTO }) {
  const router = useRouter();
  const [destinations, setDestinations] = useState<DestinationCardDTO[]>([]);
  const [serverError, setServerError] = useState<string | null>(null);
  const { register, handleSubmit, formState, setError } = useForm<Values>({
    defaultValues: initial
      ? {
          destinationId: initial.destination.id,
          title: initial.title,
          description: initial.description,
          meetingPoint: initial.meetingPoint,
          startAt: toLocalInput(initial.startAt),
          endAt: toLocalInput(initial.endAt),
          capacity: initial.capacity?.toString() ?? "",
          status: initial.status,
        }
      : { status: "PUBLISHED", capacity: "" },
  });
  const err = formState.errors;

  useEffect(() => {
    api<Paginated<DestinationCardDTO>>("/api/destinations?pageSize=48").then((r) => setDestinations(r.items)).catch(() => undefined);
  }, []);

  async function onSubmit(v: Values) {
    setServerError(null);
    const body = {
      ...v,
      startAt: v.startAt ? new Date(v.startAt).toISOString() : undefined,
      endAt: v.endAt ? new Date(v.endAt).toISOString() : undefined,
      capacity: v.capacity === "" ? null : Number(v.capacity),
    };
    try {
      const saved = await api<EventDetailDTO>(initial ? `/api/events/${initial.id}` : "/api/events", {
        method: initial ? "PATCH" : "POST",
        json: body,
      });
      router.push(`/pertukaran-budaya/${saved.id}`);
      router.refresh();
    } catch (e) {
      if (e instanceof ApiError && e.fields) for (const [k, m] of Object.entries(e.fields)) setError(k as keyof Values, { message: m });
      setServerError(errorMessage(e));
    }
  }

  return (
    <Card className="p-6 sm:p-8">
      <form method="post" noValidate onSubmit={handleSubmit(onSubmit)} className="grid gap-5 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Field label="Judul kegiatan" htmlFor="title" error={err.title?.message} required>
            <Input id="title" aria-invalid={!!err.title} {...register("title", { required: "Judul wajib diisi" })} />
          </Field>
        </div>
        <Field label="Destinasi terkait" htmlFor="destinationId" error={err.destinationId?.message} required>
          <Select id="destinationId" aria-invalid={!!err.destinationId} {...register("destinationId", { required: "Pilih destinasi" })}>
            <option value="">Pilih destinasi…</option>
            {destinations.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </Select>
        </Field>
        <Field label="Titik kumpul" htmlFor="meetingPoint" error={err.meetingPoint?.message} required>
          <Input id="meetingPoint" aria-invalid={!!err.meetingPoint} {...register("meetingPoint", { required: "Titik kumpul wajib diisi" })} />
        </Field>
        <Field label="Mulai" htmlFor="startAt" error={err.startAt?.message} required>
          <Input id="startAt" type="datetime-local" aria-invalid={!!err.startAt} {...register("startAt", { required: "Waktu mulai wajib diisi" })} />
        </Field>
        <Field label="Selesai" htmlFor="endAt" error={err.endAt?.message} required>
          <Input id="endAt" type="datetime-local" aria-invalid={!!err.endAt} {...register("endAt", { required: "Waktu selesai wajib diisi" })} />
        </Field>
        <Field label="Kuota peserta" htmlFor="capacity" error={err.capacity?.message} hint="Kosongkan bila tanpa batas.">
          <Input id="capacity" type="number" min={1} aria-invalid={!!err.capacity} {...register("capacity")} />
        </Field>
        <Field label="Status" htmlFor="status" error={err.status?.message} hint="Draf tidak tampil publik.">
          <Select id="status" {...register("status")}>
            {EVENT_STATUSES.map((s) => <option key={s} value={s}>{EVENT_STATUS_LABEL[s]}</option>)}
          </Select>
        </Field>
        <div className="sm:col-span-2">
          <Field label="Deskripsi" htmlFor="description" error={err.description?.message} hint="Jelaskan kegiatan, perlengkapan, dan etika yang perlu diperhatikan peserta." required>
            <Textarea id="description" rows={7} aria-invalid={!!err.description} {...register("description", { required: "Deskripsi wajib diisi" })} />
          </Field>
        </div>
        {serverError && <Alert tone="error" className="sm:col-span-2">{serverError}</Alert>}
        <div className="flex gap-2 sm:col-span-2">
          <Button type="submit" size="lg" loading={formState.isSubmitting}>{initial ? "Simpan perubahan" : "Terbitkan kegiatan"}</Button>
          <Button type="button" variant="ghost" size="lg" onClick={() => router.back()}>Batal</Button>
        </div>
      </form>
    </Card>
  );
}
