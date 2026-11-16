// Membangun data SVG kepulauan Indonesia dari Natural Earth (domain publik).
// Pemakaian: node scripts/build-archipelago.mjs <ne_10m_admin_0_countries.geojson>
// Keluaran: apps/web/src/features/archipelago/geo-data.ts
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

const src = process.argv[2];
if (!src) throw new Error("Berikan path ne_10m_admin_0_countries.geojson");
const fc = JSON.parse(readFileSync(src, "utf8"));
const idn = fc.features.find((f) => f.properties.ADM0_A3 === "IDN" || f.properties.ISO_A3 === "IDN");
if (!idn) throw new Error("Indonesia tidak ditemukan");

const LON0 = 94.6, LAT0 = 6.4, K = 21.2; // proyeksi equirectangular (ekuator -> distorsi kecil)
const W = Math.round((141.2 - LON0) * K), H = Math.round((LAT0 + 11.2) * K);
const px = ([lon, lat]) => [+((lon - LON0) * K).toFixed(1), +((LAT0 - lat) * K).toFixed(1)];

function region(lon, lat) {
  if (lon >= 136 || (lon >= 130.2 && lat > -4.5 && lat < 1)) return "papua";
  if (lat < -5.5 && lat > -9 && (lon < 114.4 || (lon < 116 && lat > -7.5))) return "jawa";
  if (lat < -7.9 && lon >= 114.4 && lon < 125.5) return "bali-nusa-tenggara";
  if (lat > -6.3 && lon < 108.5) return "sumatra";
  if (lon >= 108.5 && lon < 118.75 && lat > -5) return "kalimantan";
  if ((lon >= 118.5 && lon < 125 && lat > -7.5 && lat < 2.2) || (lon >= 125 && lon < 127.2 && lat > 2.2)) return "sulawesi";
  return "maluku";
}

function area(ring) {
  let a = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) a += (ring[j][0] + ring[i][0]) * (ring[j][1] - ring[i][1]);
  return Math.abs(a / 2);
}
function centroid(ring) {
  let x = 0, y = 0;
  for (const [a, b] of ring) { x += a; y += b; }
  return [x / ring.length, y / ring.length];
}
// Douglas–Peucker
function simplify(pts, tol) {
  if (pts.length < 4) return pts;
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [s, e] = stack.pop();
    let max = 0, idx = -1;
    const [x1, y1] = pts[s], [x2, y2] = pts[e];
    const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy);
    for (let i = s + 1; i < e; i++) {
      // ring tertutup: titik awal = akhir -> gunakan jarak ke titik tersebut
      const d = len === 0
        ? Math.hypot(pts[i][0] - x1, pts[i][1] - y1)
        : Math.abs(dy * pts[i][0] - dx * pts[i][1] + x2 * y1 - y2 * x1) / len;
      if (d > max) { max = d; idx = i; }
    }
    if (max > tol && idx > 0) { keep[idx] = 1; stack.push([s, idx], [idx, e]); }
  }
  return pts.filter((_, i) => keep[i]);
}

const polys = idn.geometry.type === "Polygon" ? [idn.geometry.coordinates] : idn.geometry.coordinates;
const groups = {};
let kept = 0, dropped = 0;
for (const poly of polys) {
  const outer = poly[0];
  if (area(outer) < 0.004) { dropped++; continue; } // pulau sangat kecil tidak terlihat pada skala ini
  const [clon, clat] = centroid(outer);
  const r = region(clon, clat);
  const pts = simplify(outer.map(px), area(outer) > 2 ? 0.55 : 0.35);
  if (pts.length < 3) { dropped++; continue; }
  const d = "M" + pts.map((p) => p.join(",")).join("L") + "Z";
  (groups[r] ??= { paths: [], minX: 1e9, minY: 1e9, maxX: -1e9, maxY: -1e9 });
  const g = groups[r];
  g.paths.push(d);
  for (const [x, y] of pts) { g.minX = Math.min(g.minX, x); g.minY = Math.min(g.minY, y); g.maxX = Math.max(g.maxX, x); g.maxY = Math.max(g.maxY, y); }
  kept++;
}

const out = Object.fromEntries(
  Object.entries(groups).map(([k, g]) => [k, { d: g.paths.join(""), bbox: [g.minX, g.minY, g.maxX - g.minX, g.maxY - g.minY].map((n) => +n.toFixed(1)) }]),
);
const file = `// AUTO-GENERATED oleh scripts/build-archipelago.mjs — jangan diedit manual.
// Sumber: Natural Earth 1:10m Admin 0 Countries (domain publik), poligon Indonesia,
// diproyeksikan equirectangular & disederhanakan (Douglas–Peucker).
export const MAP_WIDTH = ${W};
export const MAP_HEIGHT = ${H};
export const PROJECTION = { lon0: ${LON0}, lat0: ${LAT0}, k: ${K} } as const;
export const REGION_SHAPES: Record<string, { d: string; bbox: [number, number, number, number] }> = ${JSON.stringify(out)};
`;
mkdirSync("apps/web/src/features/archipelago", { recursive: true });
writeFileSync("apps/web/src/features/archipelago/geo-data.ts", file);
console.log(`kept=${kept} dropped=${dropped} size=${(file.length / 1024).toFixed(1)}KB`, Object.fromEntries(Object.entries(groups).map(([k, g]) => [k, g.paths.length])));
