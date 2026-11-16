"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, PenLine } from "lucide-react";
import {
  CONTENT_STATUS_LABEL,
  contributionSchema,
  type ContributionDTO,
  type ContributionInput,
  type DestinationCardDTO,
  type Paginated,
} from "@nusajejak/shared";
import { useAuth } from "@/features/auth/auth-context";
import { ApiError, api, errorMessage } from "@/lib/api";
import { Alert, Badge, Button, Card, Container, EmptyState, Field, Input, PageHeader, Select, Skeleton, Textarea, buttonClass } from "@/components/ui";

export default function ContributionPage() {
  return (
    <>
      <PageHeader
        title="Kirim Cerita Budaya"
        description="Bagikan narasi, sejarah lisan, atau tradisi dari tempat Anda. Setiap kiriman ditinjau admin sebelum tampil publik."
      />
      <Suspense fallback={<Container className="py-10"><Skeleton className="h-96" /></Container>}>
        <ContributionInner />
      </Suspense>
    </>
  );
}

const STATUS_TONE = { PENDING: "amber", PUBLISHED: "green", REJECTED: "red" } as const;

function ContributionInner() {
  const { user, loading } = useAuth();
  const params = useSearchParams();
  const [destinations, setDestinations] = useState<DestinationCardDTO[]>([]);
  const [mine, setMine] = useState<ContributionDTO[] | null>(null);
  const [success, setSuccess] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const canContribute = user && user.role !== "TRAVELER";

  const { register, handleSubmit, formState, reset, setError, watch } = useForm<ContributionInput>({
    resolver: zodResolver(contributionSchema),
    defaultValues: { destinationId: params.get("destinasi") ?? "", title: "", body: "", source: "", imageUrl: "" },
  });
  const err = formState.errors;
  const bodyLen = watch("body")?.length ?? 0;

  useEffect(() => {
    api<Paginated<DestinationCardDTO>>("/api/destinations?pageSize=48").then((r) => setDestinations(r.items)).catch(() => undefined);
  }, []);
  useEffect(() => {
    if (canContribute) api<{ items: ContributionDTO[] }>("/api/contributions/mine").then((r) => setMine(r.items)).catch(() => setMine([]));
  }, [canContribute, success]);

  if (loading) return <Container className="py-10"><Skeleton className="h-96" /></Container>;

  if (!canContribute) {
    return (
      <Container className="py-10">
        <EmptyState
          icon={PenLine}
          title="Fitur khusus Kontributor Lokal"
          description="Aktifkan peran kontributor di halaman profil untuk mulai berbagi cerita budaya."
          action={<Link href="/profil#peran" className={buttonClass("secondary")}>Buka profil</Link>}
        />
      </Container>
    );
  }

  async function onSubmit(v: ContributionInput) {
    setServerError(null);
    try {
      await api("/api/contributions", { method: "POST", json: v });
      setSuccess(true);
      reset({ destinationId: v.destinationId, title: "", body: "", source: "", imageUrl: "" });
    } catch (e) {
      if (e instanceof ApiError && e.fields) for (const [k, m] of Object.entries(e.fields)) setError(k as keyof ContributionInput, { message: m });
      setServerError(errorMessage(e));
    }
  }

  return (
    <Container className="grid gap-8 py-10 lg:grid-cols-[1fr_380px]">
      <Card className="p-6 sm:p-8">
        {success && (
          <Alert tone="success" className="mb-6">
            <span className="flex items-center gap-1 font-semibold"><CheckCircle2 className="size-4" aria-hidden /> Cerita terkirim!</span>
            Status: menunggu tinjauan admin. Anda dapat memantau statusnya di samping.
          </Alert>
        )}
        <form method="post" noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <Field label="Destinasi" htmlFor="destinationId" error={err.destinationId?.message} required>
            <Select id="destinationId" aria-invalid={!!err.destinationId} {...register("destinationId")}>
              <option value="">Pilih destinasi…</option>
              {destinations.map((d) => (
                <option key={d.id} value={d.id}>{d.name} — {d.province}</option>
              ))}
            </Select>
          </Field>
          <Field label="Judul cerita" htmlFor="title" error={err.title?.message} required>
            <Input id="title" aria-invalid={!!err.title} {...register("title")} />
          </Field>
          <Field label="Isi cerita" htmlFor="body" error={err.body?.message} hint={`${bodyLen}/5000 karakter · minimal 80`} required>
            <Textarea id="body" rows={9} aria-invalid={!!err.body} {...register("body")} />
          </Field>
          <Field
            label="Sumber / asal informasi"
            htmlFor="source"
            error={err.source?.message}
            hint="Mis. wawancara dengan tetua adat (tahun), buku (judul & penulis), atau pengalaman pribadi."
            required
          >
            <Input id="source" aria-invalid={!!err.source} {...register("source")} />
          </Field>
          <Field label="URL gambar (opsional)" htmlFor="imageUrl" error={err.imageUrl?.message} hint="Tautan https ke gambar milik Anda atau berlisensi terbuka.">
            <Input id="imageUrl" type="url" placeholder="https://…" aria-invalid={!!err.imageUrl} {...register("imageUrl")} />
          </Field>
          <Alert tone="info" className="text-xs">
            Tuliskan hanya informasi yang Anda ketahui atau dapat dirujuk. Hormati pengetahuan adat yang bersifat rahasia atau sakral.
          </Alert>
          {serverError && <Alert tone="error">{serverError}</Alert>}
          <Button type="submit" size="lg" loading={formState.isSubmitting}>Kirim untuk ditinjau</Button>
        </form>
      </Card>

      <aside>
        <Card className="p-6">
          <h2 className="text-lg font-bold">Kiriman Saya</h2>
          {!mine ? (
            <Skeleton className="mt-4 h-24" />
          ) : mine.length === 0 ? (
            <p className="mt-3 text-sm text-ink-muted">Belum ada kiriman.</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {mine.map((c) => (
                <li key={c.id} className="rounded-xl bg-cream-50 p-3 ring-1 ring-ocean-800/10">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-semibold">{c.title}</p>
                    <Badge tone={STATUS_TONE[c.status]}>{CONTENT_STATUS_LABEL[c.status]}</Badge>
                  </div>
                  <p className="mt-1 text-xs text-ink-muted">{c.destination.name} · {new Date(c.createdAt).toLocaleDateString("id-ID")}</p>
                  {c.reviewNote && <p className="mt-1 text-xs"><strong>Catatan admin:</strong> {c.reviewNote}</p>}
                </li>
              ))}
            </ul>
          )}
        </Card>
      </aside>
    </Container>
  );
}
