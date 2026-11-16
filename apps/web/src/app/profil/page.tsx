"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { CalendarCheck, Heart, PenLine } from "lucide-react";
import { ROLE_LABEL, phoneSchema, type EventSummaryDTO, type RegistrationDTO, type UserDTO } from "@nusajejak/shared";
import { useAuth } from "@/features/auth/auth-context";
import { ApiError, api, errorMessage } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { Alert, Badge, Button, Card, Container, Field, Input, PageHeader, Skeleton } from "@/components/ui";

type Profile = { user: UserDTO; stats: { favorites: number; contributions: number; registrations: number } };
type MyReg = RegistrationDTO & { event: EventSummaryDTO };

export default function ProfilePage() {
  const { setUser } = useAuth();
  const [data, setData] = useState<Profile | null>(null);
  const [regs, setRegs] = useState<MyReg[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<Profile>("/api/profile").then(setData).catch((e) => setError(errorMessage(e)));
    api<{ items: MyReg[] }>("/api/events/registrations/mine").then((r) => setRegs(r.items)).catch(() => setRegs([]));
  }, []);

  if (error) return <Container className="py-10"><Alert tone="error">{error}</Alert></Container>;
  if (!data) return <Container className="space-y-4 py-10" ><Skeleton className="h-24" /><Skeleton className="h-64" /></Container>;

  const u = data.user;
  return (
    <>
      <PageHeader title={`Halo, ${u.name}`} description={u.email}>
        <div className="mt-4 flex flex-wrap gap-2">
          <Badge tone="teal">{ROLE_LABEL[u.role]}</Badge>
          <Badge tone="gray">Bergabung {new Date(u.createdAt).toLocaleDateString("id-ID")}</Badge>
        </div>
      </PageHeader>
      <Container className="grid gap-8 py-10 lg:grid-cols-[1fr_380px]">
        <div className="space-y-8">
          <div className="grid grid-cols-3 gap-3">
            <StatLink href="/favorit" icon={Heart} label="Favorit" value={data.stats.favorites} />
            <StatLink href="#pendaftaran" icon={CalendarCheck} label="Kegiatan" value={data.stats.registrations} />
            <StatLink href={u.role === "TRAVELER" ? "#peran" : "/dasbor"} icon={PenLine} label="Kontribusi" value={data.stats.contributions} />
          </div>

          <Card className="p-6" >
            <h2 id="pendaftaran" className="scroll-mt-24 text-xl font-bold">Pendaftaran Kegiatan Saya</h2>
            {!regs ? (
              <Skeleton className="mt-4 h-20" />
            ) : regs.length === 0 ? (
              <p className="mt-3 text-sm text-ink-muted">
                Belum ada pendaftaran. <Link href="/pertukaran-budaya" className="font-semibold text-teal-700 hover:underline">Lihat kegiatan</Link>
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-ocean-800/10">
                {regs.map((r) => (
                  <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                    <div>
                      <Link href={`/pertukaran-budaya/${r.event.id}`} className="font-semibold hover:underline">{r.event.title}</Link>
                      <p className="text-xs text-ink-muted">{formatDate(r.event.startAt)} · {r.participants} peserta</p>
                    </div>
                    <Badge tone={r.status === "CONFIRMED" ? "green" : "gray"}>{r.status === "CONFIRMED" ? "Terkonfirmasi" : "Dibatalkan"}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <div className="space-y-6">
          <ProfileForm user={u} onSaved={(nu) => { setData({ ...data, user: nu }); setUser(nu); }} />
          {u.role === "TRAVELER" && <BecomeContributor onDone={(nu) => { setData({ ...data, user: nu }); setUser(nu); }} />}
          <PasswordForm />
        </div>
      </Container>
    </>
  );
}

function StatLink({ href, icon: Icon, label, value }: { href: string; icon: typeof Heart; label: string; value: number }) {
  return (
    <Link href={href} className="rounded-2xl bg-white p-4 shadow-[var(--shadow-card)] hover:bg-ocean-50">
      <Icon className="size-5 text-teal-600" aria-hidden />
      <p className="mt-2 text-2xl font-extrabold text-ocean-800">{value}</p>
      <p className="text-xs text-ink-muted">{label}</p>
    </Link>
  );
}

function ProfileForm({ user, onSaved }: { user: UserDTO; onSaved: (u: UserDTO) => void }) {
  const [msg, setMsg] = useState<{ tone: "success" | "error"; t: string } | null>(null);
  const { register, handleSubmit, formState, setError } = useForm({ defaultValues: { name: user.name, phone: user.phone ?? "" } });
  const err = formState.errors;

  return (
    <Card className="p-6">
      <h2 className="text-lg font-bold">Informasi Akun</h2>
      <form method="post"
        noValidate
        className="mt-4 space-y-4"
        onSubmit={handleSubmit(async (v) => {
          setMsg(null);
          if (v.phone && !phoneSchema.safeParse(v.phone).success) {
            setError("phone", { message: "Gunakan nomor ponsel Indonesia, mis. 081234567890" });
            return;
          }
          try {
            const r = await api<{ user: UserDTO }>("/api/profile", { method: "PATCH", json: v });
            onSaved(r.user);
            setMsg({ tone: "success", t: "Profil tersimpan." });
          } catch (e) {
            if (e instanceof ApiError && e.fields) for (const [k, m] of Object.entries(e.fields)) setError(k as "name", { message: m });
            setMsg({ tone: "error", t: errorMessage(e) });
          }
        })}
      >
        <Field label="Nama" htmlFor="pname" error={err.name?.message} required>
          <Input id="pname" aria-invalid={!!err.name} {...register("name", { required: "Nama wajib diisi", minLength: { value: 2, message: "Minimal 2 karakter" } })} />
        </Field>
        <Field label="Nomor ponsel" htmlFor="pphone" error={err.phone?.message} hint="Dipakai untuk mengisi otomatis formulir pendaftaran kegiatan.">
          <Input id="pphone" type="tel" aria-invalid={!!err.phone} {...register("phone")} />
        </Field>
        <Field label="Email" htmlFor="pemail" hint="Email tidak dapat diubah.">
          <Input id="pemail" value={user.email} disabled readOnly />
        </Field>
        {msg && <Alert tone={msg.tone}>{msg.t}</Alert>}
        <Button type="submit" loading={formState.isSubmitting}>Simpan</Button>
      </form>
    </Card>
  );
}

function BecomeContributor({ onDone }: { onDone: (u: UserDTO) => void }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  return (
    <Card className="p-6">
      <h2 id="peran" className="scroll-mt-24 text-lg font-bold">Jadi Kontributor Lokal</h2>
      <p className="mt-2 text-sm text-ink-muted">Kontributor dapat mengirim cerita budaya dan menerbitkan kegiatan pertukaran budaya.</p>
      {err && <Alert tone="error" className="mt-3">{err}</Alert>}
      <Button
        className="mt-4"
        variant="secondary"
        loading={busy}
        onClick={async () => {
          setBusy(true);
          try {
            const r = await api<{ user: UserDTO }>("/api/profile/become-contributor", { method: "POST" });
            onDone(r.user);
          } catch (e) {
            setErr(errorMessage(e));
          } finally {
            setBusy(false);
          }
        }}
      >
        Aktifkan peran kontributor
      </Button>
    </Card>
  );
}

function PasswordForm() {
  const [msg, setMsg] = useState<{ tone: "success" | "error"; t: string } | null>(null);
  const { register, handleSubmit, formState, reset } = useForm({ defaultValues: { currentPassword: "", newPassword: "" } });
  return (
    <Card className="p-6">
      <h2 className="text-lg font-bold">Ubah Kata Sandi</h2>
      <form method="post"
        className="mt-4 space-y-4"
        onSubmit={handleSubmit(async (v) => {
          setMsg(null);
          try {
            await api("/api/profile/password", { method: "POST", json: v });
            reset();
            setMsg({ tone: "success", t: "Kata sandi diperbarui." });
          } catch (e) {
            const fields = e instanceof ApiError ? e.fields : undefined;
            setMsg({ tone: "error", t: fields ? Object.values(fields).join(" ") : errorMessage(e) });
          }
        })}
      >
        <Field label="Kata sandi lama" htmlFor="cp">
          <Input id="cp" type="password" autoComplete="current-password" {...register("currentPassword")} />
        </Field>
        <Field label="Kata sandi baru" htmlFor="np" hint="Minimal 8 karakter, berisi huruf dan angka.">
          <Input id="np" type="password" autoComplete="new-password" {...register("newPassword")} />
        </Field>
        {msg && <Alert tone={msg.tone}>{msg.t}</Alert>}
        <Button type="submit" variant="outline" loading={formState.isSubmitting}>Perbarui kata sandi</Button>
      </form>
    </Card>
  );
}
