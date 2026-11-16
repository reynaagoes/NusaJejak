"use client";

import { useState } from "react";
import { CATEGORIES, CATEGORY_LABEL } from "@nusajejak/shared";
import { ApiError, api, errorMessage } from "@/lib/api";
import { Alert, Button, Card, Field, Input, Select, Textarea } from "@/components/ui";

/** Formulir sederhana admin untuk menambah destinasi baru. */
export function DestinationAdminForm({ onCreated }: { onCreated: () => void }) {
  const [fields, setFields] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const body = {
      slug: String(f.get("slug")),
      name: String(f.get("name")),
      province: String(f.get("province")),
      regency: String(f.get("regency")),
      category: String(f.get("category")),
      summary: String(f.get("summary")),
      overview: String(f.get("overview")),
      etiquette: String(f.get("etiquette") ?? "").split("\n").map((s) => s.trim()).filter(Boolean),
      latitude: Number(f.get("latitude")),
      longitude: Number(f.get("longitude")),
      coverImageUrl: String(f.get("coverImageUrl") ?? ""),
      coverCredit: String(f.get("coverCredit") ?? "") || undefined,
      wikipediaTitle: String(f.get("wikipediaTitle") ?? "") || undefined,
    };
    setBusy(true);
    setError(null);
    setFields({});
    try {
      await api("/api/admin/destinations", { method: "POST", json: body });
      onCreated();
    } catch (err) {
      if (err instanceof ApiError && err.fields) setFields(err.fields);
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  const fe = (k: string) => fields[k];
  return (
    <Card className="mb-6 p-6">
      <form method="post" onSubmit={submit} className="grid gap-4 sm:grid-cols-2" noValidate>
        <Field label="Nama" htmlFor="d-name" error={fe("name")} required><Input id="d-name" name="name" /></Field>
        <Field label="Slug URL" htmlFor="d-slug" error={fe("slug")} hint="mis. kampung-adat-contoh" required><Input id="d-slug" name="slug" /></Field>
        <Field label="Provinsi" htmlFor="d-prov" error={fe("province")} required><Input id="d-prov" name="province" /></Field>
        <Field label="Kabupaten/Kota" htmlFor="d-reg" error={fe("regency")} required><Input id="d-reg" name="regency" /></Field>
        <Field label="Kategori" htmlFor="d-cat" error={fe("category")} required>
          <Select id="d-cat" name="category">{CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY_LABEL[c]}</option>)}</Select>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Lintang" htmlFor="d-lat" error={fe("latitude")} required><Input id="d-lat" name="latitude" inputMode="decimal" /></Field>
          <Field label="Bujur" htmlFor="d-lon" error={fe("longitude")} required><Input id="d-lon" name="longitude" inputMode="decimal" /></Field>
        </div>
        <div className="sm:col-span-2"><Field label="Ringkasan" htmlFor="d-sum" error={fe("summary")} required><Input id="d-sum" name="summary" /></Field></div>
        <div className="sm:col-span-2"><Field label="Ikhtisar budaya & sejarah" htmlFor="d-ov" error={fe("overview")} required><Textarea id="d-ov" name="overview" rows={5} /></Field></div>
        <div className="sm:col-span-2"><Field label="Etika berkunjung (satu per baris)" htmlFor="d-et" error={fe("etiquette")}><Textarea id="d-et" name="etiquette" rows={3} /></Field></div>
        <Field label="URL foto sampul (https)" htmlFor="d-img" error={fe("coverImageUrl")}><Input id="d-img" name="coverImageUrl" type="url" /></Field>
        <Field label="Kredit & lisensi foto" htmlFor="d-cr" error={fe("coverCredit")}><Input id="d-cr" name="coverCredit" /></Field>
        <Field label="Judul artikel Wikipedia (opsional)" htmlFor="d-wiki" error={fe("wikipediaTitle")}><Input id="d-wiki" name="wikipediaTitle" /></Field>
        {error && <Alert tone="error" className="sm:col-span-2">{error}</Alert>}
        <div className="sm:col-span-2"><Button type="submit" loading={busy}>Simpan destinasi</Button></div>
      </form>
    </Card>
  );
}
