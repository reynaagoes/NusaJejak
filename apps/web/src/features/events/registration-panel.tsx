"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, ShieldCheck } from "lucide-react";
import { eventRegistrationSchema, type EventDetailDTO, type EventRegistrationInput, type RegistrationDTO } from "@nusajejak/shared";
import { useAuth } from "@/features/auth/auth-context";
import { ApiError, api, errorMessage } from "@/lib/api";
import { formatDate, formatTime } from "@/lib/format";
import { Alert, Button, Card, Field, Input, Textarea, buttonClass } from "@/components/ui";

export function RegistrationPanel({ event }: { event: EventDetailDTO }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [done, setDone] = useState<RegistrationDTO | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);

  const form = useForm<EventRegistrationInput>({
    resolver: zodResolver(eventRegistrationSchema),
    values: {
      fullName: user?.name ?? "",
      email: user?.email ?? "",
      phone: user?.phone ?? "",
      participants: 1,
      note: "",
      agree: false as unknown as true,
    },
    resetOptions: { keepDirtyValues: true },
  });
  const { register, handleSubmit, formState, setError } = form;
  const err = formState.errors;

  async function onSubmit(values: EventRegistrationInput) {
    setServerError(null);
    try {
      const reg = await api<RegistrationDTO>(`/api/events/${event.id}/register`, { method: "POST", json: values });
      setDone(reg);
      router.refresh();
    } catch (e) {
      if (e instanceof ApiError && e.fields) {
        for (const [k, v] of Object.entries(e.fields)) setError(k as keyof EventRegistrationInput, { message: v });
      }
      setServerError(errorMessage(e));
    }
  }

  async function cancel() {
    setCancelling(true);
    try {
      await api(`/api/events/${event.id}/register`, { method: "DELETE" });
      router.refresh();
    } catch (e) {
      setServerError(errorMessage(e));
    } finally {
      setCancelling(false);
    }
  }

  /* ---------- Konfirmasi ---------- */
  if (done) {
    return (
      <Card className="p-6">
        <div className="flex flex-col items-center text-center">
          <CheckCircle2 className="size-12 text-emerald-600" aria-hidden />
          <h2 className="mt-3 text-xl font-bold">Pendaftaran berhasil!</h2>
          <p className="mt-2 text-sm text-ink-muted" role="status">
            Anda terdaftar untuk <strong>{event.title}</strong> pada {formatDate(event.startAt)} pukul {formatTime(event.startAt)}.
          </p>
          <dl className="mt-4 w-full rounded-xl bg-cream-50 p-4 text-left text-sm">
            <div className="flex justify-between"><dt>Nama</dt><dd className="font-semibold">{done.fullName}</dd></div>
            <div className="flex justify-between"><dt>Jumlah peserta</dt><dd className="font-semibold">{done.participants}</dd></div>
            <div className="flex justify-between"><dt>Kode pendaftaran</dt><dd className="font-mono text-xs">{done.id.slice(-8).toUpperCase()}</dd></div>
          </dl>
          {event.isSample && <Alert tone="warning" className="mt-4 text-left text-xs">Ini kegiatan contoh — tidak ada kegiatan nyata yang akan berlangsung.</Alert>}
          <Link href="/profil#pendaftaran" className={buttonClass("outline", "md", "mt-5")}>Lihat pendaftaran saya</Link>
        </div>
      </Card>
    );
  }

  if (event.isOwner) {
    return (
      <Card className="p-6">
        <h2 className="text-lg font-bold">Anda penyelenggara kegiatan ini</h2>
        <p className="mt-2 text-sm text-ink-muted">{event.registeredCount} peserta terdaftar.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href={`/dasbor/kegiatan/${event.id}`} className={buttonClass("primary", "sm")}>Kelola kegiatan</Link>
          <Link href={`/dasbor/kegiatan/${event.id}/peserta`} className={buttonClass("outline", "sm")}>Lihat peserta</Link>
        </div>
      </Card>
    );
  }

  if (event.myRegistration?.status === "CONFIRMED") {
    return (
      <Card className="p-6">
        <div className="flex items-center gap-2 text-emerald-700">
          <CheckCircle2 className="size-5" aria-hidden />
          <h2 className="text-lg font-bold">Anda sudah terdaftar</h2>
        </div>
        <p className="mt-2 text-sm text-ink-muted">{event.myRegistration.participants} peserta · terdaftar {new Date(event.myRegistration.createdAt).toLocaleDateString("id-ID")}</p>
        {serverError && <Alert tone="error" className="mt-3">{serverError}</Alert>}
        {new Date(event.startAt) > new Date() && (
          <Button variant="outline" size="sm" className="mt-4" loading={cancelling} onClick={cancel}>
            Batalkan pendaftaran
          </Button>
        )}
      </Card>
    );
  }

  if (!event.registrationOpen) {
    return (
      <Card className="p-6">
        <h2 className="text-lg font-bold">Pendaftaran ditutup</h2>
        <p className="mt-2 text-sm text-ink-muted">
          {event.status === "CANCELLED" ? "Kegiatan ini dibatalkan oleh penyelenggara." : event.spotsLeft === 0 ? "Kuota peserta sudah penuh." : "Kegiatan sudah dimulai atau berakhir."}
        </p>
      </Card>
    );
  }

  if (!loading && !user) {
    return (
      <Card className="p-6">
        <h2 className="text-lg font-bold">Ikuti kegiatan ini</h2>
        <p className="mt-2 text-sm text-ink-muted">Masuk atau buat akun untuk mendaftar. Data kontak Anda hanya dibagikan kepada penyelenggara.</p>
        <div className="mt-4 flex gap-2">
          <Link href={`/masuk?next=/pertukaran-budaya/${event.id}`} className={buttonClass("primary")}>Masuk</Link>
          <Link href={`/daftar?next=/pertukaran-budaya/${event.id}`} className={buttonClass("outline")}>Daftar akun</Link>
        </div>
      </Card>
    );
  }

  /* ---------- Formulir ---------- */
  return (
    <Card className="p-6">
      <h2 className="text-lg font-bold">Formulir Pendaftaran</h2>
      <p className="mt-1 text-sm text-ink-muted">Gratis · tanpa pembayaran.</p>
      <form method="post" onSubmit={handleSubmit(onSubmit)} noValidate className="mt-5 space-y-4">
        <Field label="Nama lengkap" htmlFor="fullName" error={err.fullName?.message} required>
          <Input id="fullName" autoComplete="name" aria-invalid={!!err.fullName} {...register("fullName")} />
        </Field>
        <Field label="Email" htmlFor="email" error={err.email?.message} required>
          <Input id="email" type="email" autoComplete="email" aria-invalid={!!err.email} {...register("email")} />
        </Field>
        <Field label="Nomor ponsel" htmlFor="phone" error={err.phone?.message} hint="Contoh: 081234567890" required>
          <Input id="phone" type="tel" autoComplete="tel" inputMode="tel" aria-invalid={!!err.phone} {...register("phone")} />
        </Field>
        <Field label="Jumlah peserta" htmlFor="participants" error={err.participants?.message} hint={event.spotsLeft != null ? `Sisa kuota: ${event.spotsLeft}` : undefined} required>
          <Input id="participants" type="number" min={1} max={Math.min(10, event.spotsLeft ?? 10)} aria-invalid={!!err.participants} {...register("participants")} />
        </Field>
        <Field label="Catatan untuk penyelenggara" htmlFor="note" error={err.note?.message}>
          <Textarea id="note" rows={3} {...register("note")} />
        </Field>
        <div>
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" className="mt-1 size-4 accent-teal-600" aria-invalid={!!err.agree} {...register("agree")} />
            <span>Saya bersedia mematuhi etika berkunjung dan aturan adat setempat, serta setuju data kontak saya dibagikan kepada penyelenggara.</span>
          </label>
          {err.agree && <p className="mt-1 text-xs font-medium text-red-600" role="alert">{err.agree.message}</p>}
        </div>
        {serverError && <Alert tone="error">{serverError}</Alert>}
        <Button type="submit" className="w-full" size="lg" loading={formState.isSubmitting}>
          Kirim Pendaftaran
        </Button>
        <p className="flex items-center gap-1.5 text-xs text-ink-muted">
          <ShieldCheck className="size-3.5" aria-hidden /> Kontak Anda tidak ditampilkan publik.
        </p>
      </form>
    </Card>
  );
}
