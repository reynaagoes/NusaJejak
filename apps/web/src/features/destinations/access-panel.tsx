"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import { Bus, Clock, LocateFixed, Navigation, Route as RouteIcon, Ruler } from "lucide-react";
import {
  TRANSIT_KIND_LABEL,
  type DestinationAccessDTO,
  type RouteEstimateDTO,
  type RouteMode,
  type RouteUnavailableDTO,
  type TransitPointDTO,
} from "@nusajejak/shared";
import { api, errorMessage } from "@/lib/api";
import { formatDistance, formatDuration } from "@/lib/format";
import { Alert, Badge, Button, Card, Select, Skeleton } from "@/components/ui";
import { cn } from "@/lib/cn";

const AccessMap = dynamic(() => import("./access-map"), {
  ssr: false,
  loading: () => <Skeleton className="h-[380px] w-full rounded-2xl" />,
});

type Origin = { kind: "transit"; point: TransitPointDTO } | { kind: "me"; lat: number; lon: number };
type RouteState = { loading: boolean; data?: RouteEstimateDTO | RouteUnavailableDTO; error?: string };

export function AccessPanel({ destinationId, name, lat, lon }: { destinationId: string; name: string; lat: number; lon: number }) {
  const [access, setAccess] = useState<DestinationAccessDTO | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [origin, setOrigin] = useState<Origin | null>(null);
  const [mode, setMode] = useState<RouteMode>("driving");
  const [route, setRoute] = useState<RouteState>({ loading: false });
  const [geoMsg, setGeoMsg] = useState<string | null>(null);

  useEffect(() => {
    api<DestinationAccessDTO>(`/api/destinations/${destinationId}/access`)
      .then((a) => {
        setAccess(a);
        if (a.supportedRouteModes[0]) setMode(a.supportedRouteModes[0].mode);
      })
      .catch((e) => setLoadError(errorMessage(e)));
  }, [destinationId]);

  async function calcRoute(o: Origin, m: RouteMode) {
    const from = o.kind === "transit" ? { lat: o.point.latitude, lon: o.point.longitude } : { lat: o.lat, lon: o.lon };
    setRoute({ loading: true });
    try {
      const qs = new URLSearchParams({
        fromLat: String(from.lat),
        fromLon: String(from.lon),
        toLat: String(lat),
        toLon: String(lon),
        mode: m,
      });
      const data = await api<RouteEstimateDTO | RouteUnavailableDTO>(`/api/routes?${qs}`);
      setRoute({ loading: false, data });
    } catch (e) {
      setRoute({ loading: false, error: errorMessage(e) });
    }
  }

  function selectOrigin(o: Origin) {
    setOrigin(o);
    void calcRoute(o, mode);
  }

  function useMyLocation() {
    setGeoMsg(null);
    if (!navigator.geolocation) {
      setGeoMsg("Peramban Anda tidak mendukung geolokasi.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => selectOrigin({ kind: "me", lat: pos.coords.latitude, lon: pos.coords.longitude }),
      () => setGeoMsg("Izin lokasi ditolak atau lokasi tidak dapat ditentukan."),
      { timeout: 10000 },
    );
  }

  const routeLine = useMemo<[number, number][] | null>(() => {
    if (!route.data?.available) return null;
    return route.data.geometry.coordinates.map(([x, y]) => [y, x]);
  }, [route.data]);

  const points = access?.transit.points ?? [];

  return (
    <Card className="p-6">
      <h2 className="flex items-center gap-2 text-xl font-bold">
        <Navigation className="size-5 text-teal-600" aria-hidden /> Lokasi & Akses Transportasi
      </h2>

      <div className="mt-4">
        <AccessMap
          center={[lat, lon]}
          name={name}
          points={points}
          route={routeLine}
          selectedId={origin?.kind === "transit" ? origin.point.id : null}
          onSelect={(p) => selectOrigin({ kind: "transit", point: p })}
        />
        <p className="mt-2 text-[11px] text-ink-muted">{access?.attribution ?? "Data peta © kontributor OpenStreetMap."}</p>
      </div>

      {loadError && <Alert tone="error" className="mt-4">{loadError}</Alert>}

      {/* ---- Rute ---- */}
      <section aria-labelledby="rute-h" className="mt-6 rounded-2xl bg-cream-50 p-4 ring-1 ring-ocean-800/10">
        <h3 id="rute-h" className="flex items-center gap-2 font-bold">
          <RouteIcon className="size-4 text-terracotta-600" aria-hidden /> Estimasi Rute
        </h3>
        <p className="mt-1 text-xs text-ink-muted">
          Pilih titik transit di daftar/peta atau gunakan lokasi Anda sebagai titik awal. Estimasi dihitung OSRM dan dapat berbeda dari kondisi nyata.
        </p>
        <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
          <label htmlFor="mode" className="text-sm font-semibold">Moda</label>
          <Select
            id="mode"
            value={mode}
            onChange={(e) => {
              const m = e.target.value as RouteMode;
              setMode(m);
              if (origin) void calcRoute(origin, m);
            }}
            className="sm:w-64"
            disabled={!access}
          >
            {(access?.supportedRouteModes ?? []).map((m) => (
              <option key={m.mode} value={m.mode}>
                {m.label}
              </option>
            ))}
          </Select>
          <Button type="button" variant="outline" size="md" onClick={useMyLocation}>
            <LocateFixed className="size-4" aria-hidden /> Gunakan lokasi saya
          </Button>
        </div>
        {geoMsg && <p className="mt-2 text-xs text-red-600" role="alert">{geoMsg}</p>}

        <div className="mt-3" aria-live="polite">
          {route.loading && <Skeleton className="h-14 w-full" />}
          {route.error && <Alert tone="warning">{route.error}</Alert>}
          {route.data && !route.data.available && <Alert tone="warning">Rute tidak tersedia: {route.data.reason}</Alert>}
          {route.data?.available && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <Stat icon={Ruler} label="Jarak" value={formatDistance(route.data.distanceMeters)} />
              <Stat icon={Clock} label="Perkiraan waktu" value={formatDuration(route.data.durationSeconds)} />
              <div className="col-span-2 text-xs text-ink-muted sm:col-span-1">
                Moda: <strong>{route.data.modeLabel}</strong>
                <br />
                Dari: {origin?.kind === "me" ? "lokasi Anda" : origin?.point.name ?? "titik transit"}
                <br />
                Penyedia: {route.data.provider}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* ---- Transit ---- */}
      <section aria-labelledby="transit-h" className="mt-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 id="transit-h" className="flex items-center gap-2 font-bold">
            <Bus className="size-4 text-teal-600" aria-hidden /> Titik Transit Terdekat
          </h3>
          {access && (
            <span className="text-xs text-ink-muted">
              Radius {access.transit.radiusMeters / 1000} km · sumber{" "}
              {access.transit.source === "live" ? "OpenStreetMap (langsung)" : access.transit.source === "cache" ? "cache" : "data tersimpan"}
            </span>
          )}
        </div>
        {!access && !loadError && (
          <div className="mt-3 space-y-2" role="status">
            <span className="sr-only">Memuat titik transit…</span>
            {[0, 1, 2].map((i) => <Skeleton key={i} className="h-12" />)}
          </div>
        )}
        {access?.transit.message && (
          <Alert tone={access.transit.status === "ok" ? "info" : "warning"} className="mt-3">
            {access.transit.message}
          </Alert>
        )}
        {points.length > 0 && (
          <ul className="mt-3 divide-y divide-ocean-800/10 overflow-hidden rounded-xl ring-1 ring-ocean-800/10">
            {points.slice(0, 10).map((p) => {
              const selected = origin?.kind === "transit" && origin.point.id === p.id;
              return (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => selectOrigin({ kind: "transit", point: p })}
                    aria-pressed={selected}
                    className={cn("flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-sm hover:bg-ocean-50", selected && "bg-ocean-50")}
                  >
                    <span className="min-w-0">
                      <span className="block truncate font-semibold">{p.name ?? "(tanpa nama di OSM)"}</span>
                      <span className="text-xs text-ink-muted">{TRANSIT_KIND_LABEL[p.kind]}</span>
                    </span>
                    <span className="flex shrink-0 items-center gap-2">
                      <Badge tone="gray">{formatDistance(p.distanceMeters)}</Badge>
                      <span className="text-xs font-semibold text-teal-700">Rute →</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        <p className="mt-3 text-xs text-ink-muted">
          Jadwal dan ketersediaan angkutan tidak ditampilkan karena tidak tercatat di OpenStreetMap — konfirmasikan dengan operator setempat.
        </p>
      </section>
    </Card>
  );
}

function Stat({ icon: Icon, label, value }: { icon: typeof Clock; label: string; value: string }) {
  return (
    <div className="rounded-xl bg-white p-3 ring-1 ring-ocean-800/10">
      <p className="flex items-center gap-1 text-xs text-ink-muted">
        <Icon className="size-3.5" aria-hidden /> {label}
      </p>
      <p className="mt-0.5 text-lg font-bold text-ocean-800">{value}</p>
    </div>
  );
}
