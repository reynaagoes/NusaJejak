"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { CalendarPlus, ClipboardList, Flag, Gauge, MapPinned, PenLine, ScrollText } from "lucide-react";
import {
  CATEGORY_LABEL,
  CONTENT_STATUS_LABEL,
  EVENT_STATUS_LABEL,
  type ContentStatus,
  type ContributionDTO,
  type DestinationCardDTO,
  type EventSummaryDTO,
} from "@nusajejak/shared";
import { useAuth } from "@/features/auth/auth-context";
import { api, errorMessage } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/cn";
import { Alert, Badge, Button, Card, Container, EmptyState, PageHeader, Select, Skeleton, Textarea, buttonClass } from "@/components/ui";
import { DestinationAdminForm } from "@/features/dashboard/destination-admin-form";

type Tab = "kegiatan" | "cerita" | "moderasi" | "laporan" | "destinasi" | "integrasi";
const TABS: { id: Tab; label: string; icon: typeof Gauge; admin?: boolean }[] = [
  { id: "kegiatan", label: "Kegiatan", icon: CalendarPlus },
  { id: "cerita", label: "Cerita Saya", icon: PenLine },
  { id: "moderasi", label: "Moderasi", icon: ScrollText, admin: true },
  { id: "laporan", label: "Laporan", icon: Flag, admin: true },
  { id: "destinasi", label: "Destinasi", icon: MapPinned, admin: true },
  { id: "integrasi", label: "Integrasi API", icon: Gauge, admin: true },
];

export default function DashboardPage() {
  const { user, loading } = useAuth();
  const [tab, setTab] = useState<Tab>("kegiatan");

  if (loading) return <Container className="py-10"><Skeleton className="h-96" /></Container>;
  if (!user || user.role === "TRAVELER") {
    return (
      <Container className="py-10">
        <EmptyState
          icon={ClipboardList}
          title="Dasbor khusus kontributor & admin"
          description="Aktifkan peran Kontributor Lokal di profil untuk mengelola kegiatan dan cerita."
          action={<Link href="/profil#peran" className={buttonClass("secondary")}>Buka profil</Link>}
        />
      </Container>
    );
  }
  const isAdmin = user.role === "ADMIN";
  const tabs = TABS.filter((t) => !t.admin || isAdmin);

  return (
    <>
      <PageHeader title={isAdmin ? "Dasbor Admin" : "Dasbor Kontributor"} description="Kelola kegiatan, cerita budaya, dan konten platform.">
        <div role="tablist" aria-label="Bagian dasbor" className="-mx-1 mt-6 flex gap-1 overflow-x-auto pb-1">
          {tabs.map((t) => (
            <button
              key={t.id}
              role="tab"
              id={`tab-${t.id}`}
              aria-selected={tab === t.id}
              aria-controls={`panel-${t.id}`}
              onClick={() => setTab(t.id)}
              className={cn(
                "flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold",
                tab === t.id ? "bg-ocean-800 text-white" : "bg-white text-ocean-800 hover:bg-ocean-50",
              )}
            >
              <t.icon className="size-4" aria-hidden /> {t.label}
            </button>
          ))}
        </div>
      </PageHeader>
      <Container className="py-8">
        <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
          {tab === "kegiatan" && <EventsTab isAdmin={isAdmin} />}
          {tab === "cerita" && <MyStoriesTab />}
          {tab === "moderasi" && <ModerationTab />}
          {tab === "laporan" && <ReportsTab />}
          {tab === "destinasi" && <DestinationsTab />}
          {tab === "integrasi" && <IntegrationTab />}
        </div>
      </Container>
    </>
  );
}

function useLoad<T>(path: string) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const reload = useCallback(() => {
    api<T>(path).then(setData).catch((e) => setError(errorMessage(e)));
  }, [path]);
  useEffect(reload, [reload]);
  return { data, error, reload };
}

function Loading() {
  return <div className="space-y-3" role="status"><span className="sr-only">Memuat…</span><Skeleton className="h-20" /><Skeleton className="h-20" /></div>;
}

/* ---------------- Kegiatan ---------------- */
function EventsTab({ isAdmin }: { isAdmin: boolean }) {
  const { data, error } = useLoad<{ items: EventSummaryDTO[] }>("/api/events/mine");
  return (
    <section>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-xl font-bold">{isAdmin ? "Semua Kegiatan" : "Kegiatan Saya"}</h2>
        <Link href="/dasbor/kegiatan/baru" className={buttonClass("accent", "sm")}><CalendarPlus className="size-4" aria-hidden /> Buat kegiatan</Link>
      </div>
      {error && <Alert tone="error">{error}</Alert>}
      {!data && !error && <Loading />}
      {data?.items.length === 0 && <EmptyState icon={CalendarPlus} title="Belum ada kegiatan" description="Terbitkan kegiatan budaya pertama Anda." />}
      {!!data?.items.length && (
        <div className="overflow-x-auto rounded-2xl bg-white shadow-[var(--shadow-card)]">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="bg-ocean-50 text-xs uppercase text-ink-muted">
              <tr><th className="p-3">Kegiatan</th><th className="p-3">Tanggal</th><th className="p-3">Status</th><th className="p-3">Peserta</th><th className="p-3"><span className="sr-only">Aksi</span></th></tr>
            </thead>
            <tbody className="divide-y divide-ocean-800/10">
              {data.items.map((e) => (
                <tr key={e.id}>
                  <td className="p-3"><Link href={`/pertukaran-budaya/${e.id}`} className="font-semibold hover:underline">{e.title}</Link><p className="text-xs text-ink-muted">{e.destination.name}</p></td>
                  <td className="p-3">{formatDate(e.startAt)}</td>
                  <td className="p-3"><Badge tone={e.status === "PUBLISHED" ? "green" : e.status === "DRAFT" ? "gray" : "red"}>{EVENT_STATUS_LABEL[e.status]}</Badge></td>
                  <td className="p-3">{e.registeredCount}{e.capacity != null && ` / ${e.capacity}`}</td>
                  <td className="space-x-2 whitespace-nowrap p-3 text-right">
                    <Link href={`/dasbor/kegiatan/${e.id}`} className={buttonClass("outline", "sm")}>Ubah</Link>
                    <Link href={`/dasbor/kegiatan/${e.id}/peserta`} className={buttonClass("ghost", "sm")}>Peserta</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

/* ---------------- Cerita saya ---------------- */
function MyStoriesTab() {
  const { data, error } = useLoad<{ items: ContributionDTO[] }>("/api/contributions/mine");
  return (
    <section>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-xl font-bold">Cerita yang Saya Kirim</h2>
        <Link href="/kontribusi" className={buttonClass("accent", "sm")}><PenLine className="size-4" aria-hidden /> Kirim cerita</Link>
      </div>
      {error && <Alert tone="error">{error}</Alert>}
      {!data && !error && <Loading />}
      {data?.items.length === 0 && <EmptyState icon={PenLine} title="Belum ada cerita" />}
      <div className="space-y-3">
        {data?.items.map((c) => <ContributionRow key={c.id} c={c} />)}
      </div>
    </section>
  );
}

const STATUS_TONE = { PENDING: "amber", PUBLISHED: "green", REJECTED: "red" } as const;

function ContributionRow({ c, children }: { c: ContributionDTO; children?: React.ReactNode }) {
  return (
    <Card className="p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="font-bold">{c.title}</h3>
          <p className="text-xs text-ink-muted">
            <Link href={`/destinasi/${c.destination.slug}`} className="hover:underline">{c.destination.name}</Link>
            {c.contributor && ` · oleh ${c.contributor.name}`} · {new Date(c.createdAt).toLocaleDateString("id-ID")}
          </p>
        </div>
        <Badge tone={STATUS_TONE[c.status]}>{CONTENT_STATUS_LABEL[c.status]}</Badge>
      </div>
      {children && <p className="mt-3 whitespace-pre-line text-sm">{c.body}</p>}
      {children && <p className="mt-2 text-xs text-ink-muted"><strong>Sumber:</strong> {c.source}</p>}
      {c.reviewNote && <p className="mt-2 text-xs"><strong>Catatan:</strong> {c.reviewNote}</p>}
      {children}
    </Card>
  );
}

/* ---------------- Moderasi ---------------- */
function ModerationTab() {
  const [status, setStatus] = useState<ContentStatus | "">("PENDING");
  const { data, error, reload } = useLoad<{ items: ContributionDTO[] }>(`/api/admin/contributions${status ? `?status=${status}` : ""}`);
  return (
    <section>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold">Moderasi Kontribusi</h2>
        <label className="flex items-center gap-2 text-sm">
          <span>Status</span>
          <Select value={status} onChange={(e) => setStatus(e.target.value as ContentStatus | "")} className="w-48">
            <option value="">Semua</option>
            {(["PENDING", "PUBLISHED", "REJECTED"] as const).map((s) => <option key={s} value={s}>{CONTENT_STATUS_LABEL[s]}</option>)}
          </Select>
        </label>
      </div>
      {error && <Alert tone="error">{error}</Alert>}
      {!data && !error && <Loading />}
      {data?.items.length === 0 && <EmptyState icon={ScrollText} title="Tidak ada kiriman" description="Semua kiriman sudah ditinjau." />}
      <div className="space-y-4">
        {data?.items.map((c) => (
          <ContributionRow key={c.id} c={c}>
            <ModerateActions c={c} onDone={reload} />
          </ContributionRow>
        ))}
      </div>
    </section>
  );
}

function ModerateActions({ c, onDone }: { c: ContributionDTO; onDone: () => void }) {
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  async function act(status: "PUBLISHED" | "REJECTED") {
    setBusy(status);
    setErr(null);
    try {
      await api(`/api/admin/contributions/${c.id}/status`, { method: "PATCH", json: { status, reviewNote: note || undefined } });
      onDone();
    } catch (e) {
      setErr(errorMessage(e));
    } finally {
      setBusy(null);
    }
  }
  return (
    <div className="mt-4 space-y-2 border-t border-ocean-800/10 pt-4">
      <label htmlFor={`note-${c.id}`} className="text-xs font-semibold">Catatan untuk kontributor (opsional)</label>
      <Textarea id={`note-${c.id}`} value={note} onChange={(e) => setNote(e.target.value)} className="min-h-16 text-sm" />
      {err && <Alert tone="error">{err}</Alert>}
      <div className="flex gap-2">
        {c.status !== "PUBLISHED" && <Button size="sm" variant="secondary" loading={busy === "PUBLISHED"} onClick={() => act("PUBLISHED")}>Terbitkan</Button>}
        {c.status !== "REJECTED" && <Button size="sm" variant="danger" loading={busy === "REJECTED"} onClick={() => act("REJECTED")}>{c.status === "PUBLISHED" ? "Tarik & tolak" : "Tolak"}</Button>}
      </div>
    </div>
  );
}

/* ---------------- Laporan ---------------- */
type Report = { id: string; reason: string; status: string; createdAt: string; reporterName: string; story: { id: string; title: string; isHidden: boolean; destination: { name: string; slug: string } } };
function ReportsTab() {
  const { data, error, reload } = useLoad<{ items: Report[] }>("/api/admin/reports");
  const [err, setErr] = useState<string | null>(null);
  async function resolve(id: string, status: "RESOLVED" | "DISMISSED", hideStory: boolean) {
    try {
      await api(`/api/admin/reports/${id}`, { method: "PATCH", json: { status, hideStory } });
      reload();
    } catch (e) {
      setErr(errorMessage(e));
    }
  }
  return (
    <section>
      <h2 className="mb-4 text-xl font-bold">Laporan Konten</h2>
      {(error || err) && <Alert tone="error">{error ?? err}</Alert>}
      {!data && !error && <Loading />}
      {data?.items.length === 0 && <EmptyState icon={Flag} title="Tidak ada laporan" />}
      <div className="space-y-3">
        {data?.items.map((r) => (
          <Card key={r.id} className="p-5">
            <div className="flex flex-wrap justify-between gap-2">
              <div>
                <Link href={`/destinasi/${r.story.destination.slug}`} className="font-bold hover:underline">{r.story.title}</Link>
                <p className="text-xs text-ink-muted">{r.story.destination.name} · dilaporkan {r.reporterName} · {new Date(r.createdAt).toLocaleDateString("id-ID")}</p>
              </div>
              <div className="flex gap-2">
                {r.story.isHidden && <Badge tone="gray">Disembunyikan</Badge>}
                <Badge tone={r.status === "OPEN" ? "amber" : "green"}>{r.status === "OPEN" ? "Terbuka" : r.status === "RESOLVED" ? "Ditindak" : "Diabaikan"}</Badge>
              </div>
            </div>
            <p className="mt-3 text-sm"><strong>Alasan:</strong> {r.reason}</p>
            {r.status === "OPEN" && (
              <div className="mt-3 flex flex-wrap gap-2">
                <Button size="sm" variant="danger" onClick={() => resolve(r.id, "RESOLVED", true)}>Sembunyikan cerita</Button>
                <Button size="sm" variant="outline" onClick={() => resolve(r.id, "DISMISSED", false)}>Abaikan laporan</Button>
              </div>
            )}
          </Card>
        ))}
      </div>
    </section>
  );
}

/* ---------------- Destinasi ---------------- */
function DestinationsTab() {
  const { data, error, reload } = useLoad<{ items: (DestinationCardDTO & { isPublished: boolean })[] }>("/api/admin/destinations");
  const [showForm, setShowForm] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  async function toggle(id: string, isPublished: boolean) {
    try {
      await api(`/api/admin/destinations/${id}`, { method: "PATCH", json: { isPublished } });
      reload();
    } catch (e) {
      setErr(errorMessage(e));
    }
  }
  return (
    <section>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-xl font-bold">Kelola Destinasi</h2>
        <Button size="sm" variant="accent" onClick={() => setShowForm((s) => !s)}>{showForm ? "Tutup formulir" : "+ Destinasi baru"}</Button>
      </div>
      {showForm && <DestinationAdminForm onCreated={() => { setShowForm(false); reload(); }} />}
      {(error || err) && <Alert tone="error">{error ?? err}</Alert>}
      {!data && !error && <Loading />}
      {!!data?.items.length && (
        <div className="overflow-x-auto rounded-2xl bg-white shadow-[var(--shadow-card)]">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead className="bg-ocean-50 text-xs uppercase text-ink-muted">
              <tr><th className="p-3">Nama</th><th className="p-3">Kategori</th><th className="p-3">Provinsi</th><th className="p-3">Status</th><th className="p-3"><span className="sr-only">Aksi</span></th></tr>
            </thead>
            <tbody className="divide-y divide-ocean-800/10">
              {data.items.map((d) => (
                <tr key={d.id}>
                  <td className="p-3 font-semibold"><Link href={`/destinasi/${d.slug}`} className="hover:underline">{d.name}</Link></td>
                  <td className="p-3">{CATEGORY_LABEL[d.category]}</td>
                  <td className="p-3">{d.province}</td>
                  <td className="p-3"><Badge tone={d.isPublished ? "green" : "gray"}>{d.isPublished ? "Terbit" : "Disembunyikan"}</Badge></td>
                  <td className="p-3 text-right">
                    <Button size="sm" variant="outline" onClick={() => toggle(d.id, !d.isPublished)}>{d.isPublished ? "Sembunyikan" : "Terbitkan"}</Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

/* ---------------- Integrasi ---------------- */
type Overview = { destinations: number; pendingContributions: number; openReports: number; publishedEvents: number; users: number; integrations24h: { provider: string; outcome: string; count: number }[] };
type Log = { id: string; provider: string; operation: string; outcome: string; durationMs: number; httpStatus: number | null; message: string | null; createdAt: string };
function IntegrationTab() {
  const ov = useLoad<Overview>("/api/admin/overview");
  const logs = useLoad<{ items: Log[] }>("/api/admin/integration-logs");
  return (
    <section className="space-y-6">
      <h2 className="text-xl font-bold">Ringkasan & Observabilitas Integrasi</h2>
      {ov.data && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {[
            ["Destinasi", ov.data.destinations],
            ["Menunggu moderasi", ov.data.pendingContributions],
            ["Laporan terbuka", ov.data.openReports],
            ["Kegiatan terbit", ov.data.publishedEvents],
            ["Pengguna", ov.data.users],
          ].map(([l, v]) => (
            <Card key={l} className="p-4"><p className="text-2xl font-extrabold text-ocean-800">{v}</p><p className="text-xs text-ink-muted">{l}</p></Card>
          ))}
        </div>
      )}
      <Card className="p-5">
        <h3 className="font-bold">Panggilan API eksternal (24 jam)</h3>
        {ov.data?.integrations24h.length ? (
          <ul className="mt-3 flex flex-wrap gap-2 text-sm">
            {ov.data.integrations24h.map((i) => (
              <li key={i.provider + i.outcome}><Badge tone={i.outcome === "success" ? "green" : "red"}>{i.provider}: {i.count} {i.outcome === "success" ? "sukses" : "gagal"}</Badge></li>
            ))}
          </ul>
        ) : <p className="mt-2 text-sm text-ink-muted">Belum ada panggilan.</p>}
      </Card>
      <div className="overflow-x-auto rounded-2xl bg-white shadow-[var(--shadow-card)]">
        <table className="w-full min-w-[640px] text-left text-xs">
          <thead className="bg-ocean-50 uppercase text-ink-muted">
            <tr><th className="p-3">Waktu</th><th className="p-3">Penyedia</th><th className="p-3">Operasi</th><th className="p-3">Hasil</th><th className="p-3">HTTP</th><th className="p-3">Durasi</th><th className="p-3">Pesan</th></tr>
          </thead>
          <tbody className="divide-y divide-ocean-800/10">
            {logs.data?.items.map((l) => (
              <tr key={l.id}>
                <td className="p-3 whitespace-nowrap">{new Date(l.createdAt).toLocaleString("id-ID")}</td>
                <td className="p-3">{l.provider}</td>
                <td className="p-3">{l.operation}</td>
                <td className="p-3"><Badge tone={l.outcome === "success" ? "green" : "red"}>{l.outcome}</Badge></td>
                <td className="p-3">{l.httpStatus ?? "—"}</td>
                <td className="p-3">{l.durationMs} ms</td>
                <td className="p-3">{l.message ?? ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {logs.data?.items.length === 0 && <p className="p-4 text-sm text-ink-muted">Log kosong.</p>}
      </div>
    </section>
  );
}
