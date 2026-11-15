"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect } from "react";
import { CircleMarker, MapContainer, Marker, Polyline, Popup, TileLayer, Tooltip, useMap } from "react-leaflet";
import { TRANSIT_KIND_LABEL, type TransitKind, type TransitPointDTO } from "@nusajejak/shared";
import { formatDistance } from "@/lib/format";

const KIND_COLOR: Record<TransitKind, string> = {
  BUS_STOP: "#168B86",
  BUS_STATION: "#117470",
  TRAIN_STATION: "#123B52",
  FERRY_TERMINAL: "#2563eb",
  AIRPORT: "#7c3aed",
  OTHER: "#56636b",
};
export const kindColor = (k: TransitKind) => KIND_COLOR[k];

const destIcon = L.divIcon({
  className: "nj-marker",
  iconSize: [34, 44],
  iconAnchor: [17, 42],
  html: `<svg width="34" height="44" viewBox="0 0 34 44" aria-hidden="true"><path d="M17 1C8.2 1 1 8 1 16.8 1 28.5 17 43 17 43s16-14.5 16-26.2C33 8 25.8 1 17 1z" fill="#C8754B" stroke="#fff" stroke-width="2"/><circle cx="17" cy="16.5" r="6" fill="#fff"/></svg>`,
});

function FitBounds({ points }: { points: [number, number][] }) {
  const map = useMap();
  useEffect(() => {
    if (points.length > 1) map.fitBounds(L.latLngBounds(points), { padding: [32, 32], maxZoom: 14 });
  }, [map, points]);
  return null;
}

export default function AccessMap({
  center,
  name,
  points,
  route,
  selectedId,
  onSelect,
}: {
  center: [number, number];
  name: string;
  points: TransitPointDTO[];
  route?: [number, number][] | null;
  selectedId?: string | null;
  onSelect?: (p: TransitPointDTO) => void;
}) {
  const bounds: [number, number][] = route?.length
    ? route
    : [center, ...points.slice(0, 8).map((p) => [p.latitude, p.longitude] as [number, number])];

  return (
    <MapContainer center={center} zoom={12} scrollWheelZoom={false} className="h-[380px] w-full rounded-2xl" aria-label={`Peta lokasi ${name}`}>
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <FitBounds points={bounds} />
      <Marker position={center} icon={destIcon}>
        <Popup>
          <strong>{name}</strong>
        </Popup>
      </Marker>
      {points.map((p) => (
        <CircleMarker
          key={p.id}
          center={[p.latitude, p.longitude]}
          radius={selectedId === p.id ? 10 : 7}
          pathOptions={{ color: "#fff", weight: 2, fillColor: KIND_COLOR[p.kind], fillOpacity: 0.95 }}
          eventHandlers={{ click: () => onSelect?.(p) }}
        >
          <Tooltip>
            {p.name ?? TRANSIT_KIND_LABEL[p.kind]} · {formatDistance(p.distanceMeters)}
          </Tooltip>
        </CircleMarker>
      ))}
      {route && <Polyline positions={route} pathOptions={{ color: "#C8754B", weight: 5, opacity: 0.9 }} />}
    </MapContainer>
  );
}
