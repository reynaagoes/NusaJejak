import fs from "node:fs";

const URL = "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_110m_admin_0_countries.geojson";
const W = 1000;
const H = 500;
const MIN_LAT = -58;
const MAX_LAT = 83;

// Palet warna atlas cerah seperti referensi World Map Countries + aksen maskot Hanya Mau Tau
const PALETTE = [
  "#E85D4A", // coral red
  "#F4B942", // warm yellow
  "#3B7DD8", // atlas blue
  "#44B5A0", // teal green
  "#A267D9", // soft purple
  "#F28C52", // orange
  "#5CB874", // fresh green
];

function proj([lon, lat]) {
  const x = ((lon + 180) / 360) * W;
  const clamped = Math.max(MIN_LAT, Math.min(MAX_LAT, lat));
  const y = ((MAX_LAT - clamped) / (MAX_LAT - MIN_LAT)) * H;
  return [Number(x.toFixed(1)), Number(y.toFixed(1))];
}

function mapContinent(c) {
  if (c === "North America") return "americas_north";
  if (c === "South America") return "americas_south";
  if (c === "Europe") return "europe";
  if (c === "Africa") return "africa";
  if (c === "Asia") return "asia";
  if (c === "Oceania") return "oceania";
  return null;
}

const META = {
  americas_north: {
    name: "Amerika Utara",
    tagline: "Zona Ekonomi & Trik Bisnis",
    description: "Dari Gruen Effect di mall sampai strategi harga popcorn bioskop dan ritel modern.",
    label: [195, 150],
    pins: [[182, 148], [268, 172]],
  },
  americas_south: {
    name: "Amerika Selatan",
    tagline: "Zona Alam & Fenomena Unik",
    description: "Fenomena alam luar biasa dan pertanyaan sains yang bikin melongo.",
    label: [315, 355],
    pins: [[318, 345]],
  },
  europe: {
    name: "Eropa",
    tagline: "Zona Psikologi & Sejarah Ide",
    description: "Asal-usul eksperimen psikologi, bias kognitif, dan desain ruang publik.",
    label: [535, 118],
    pins: [[500, 118], [556, 112]],
  },
  africa: {
    name: "Afrika",
    tagline: "Zona Asal-Usul & Manusia",
    description: "Fakta menarik tentang evolusi kebiasaan manusia dan sejarah peradaban.",
    label: [555, 290],
    pins: [[555, 282]],
  },
  asia: {
    name: "Asia & Indonesia",
    tagline: "Zona Sains & Sehari-hari",
    description: "Dari fenomena minimarket bersebelahan, tombol lift, sampai budaya unik di sekitar kita.",
    label: [770, 180],
    pins: [[818, 304], [765, 175], [882, 165]],
  },
  oceania: {
    name: "Oseania",
    tagline: "Zona Fakta Random & Seru",
    description: "Pertanyaan random tapi seru yang bikin kita bilang 'oh, ternyata gitu!'.",
    label: [872, 385],
    pins: [[874, 386]],
  },
};

const res = await fetch(URL);
if (!res.ok) throw new Error(`HTTP ${res.status}`);
const geo = await res.json();

const countriesByCont = {
  americas_north: [],
  americas_south: [],
  europe: [],
  africa: [],
  asia: [],
  oceania: [],
};

const boxes = {
  americas_north: [Infinity, Infinity, -Infinity, -Infinity],
  americas_south: [Infinity, Infinity, -Infinity, -Infinity],
  europe: [Infinity, Infinity, -Infinity, -Infinity],
  africa: [Infinity, Infinity, -Infinity, -Infinity],
  asia: [Infinity, Infinity, -Infinity, -Infinity],
  oceania: [Infinity, Infinity, -Infinity, -Infinity],
};

let colorIdx = 0;
for (const f of geo.features) {
  const cid = mapContinent(f.properties?.CONTINENT);
  if (!cid || !f.geometry) continue;
  const polys =
    f.geometry.type === "Polygon"
      ? [f.geometry.coordinates]
      : f.geometry.type === "MultiPolygon"
        ? f.geometry.coordinates
        : [];
  const segs = [];
  for (const poly of polys) {
    const ring = poly[0];
    if (!ring || ring.length < 4) continue;
    let wraps = false;
    for (let i = 1; i < ring.length; i++) {
      if (Math.abs(ring[i][0] - ring[i - 1][0]) > 180) {
        wraps = true;
        break;
      }
    }
    if (wraps) continue;
    const pts = ring.map(proj);
    let d = `M${pts[0][0]} ${pts[0][1]}`;
    for (let i = 1; i < pts.length; i++) d += `L${pts[i][0]} ${pts[i][1]}`;
    d += "Z";
    segs.push(d);

    const b = boxes[cid];
    for (const [x, y] of pts) {
      if (x < b[0]) b[0] = x;
      if (y < b[1]) b[1] = y;
      if (x > b[2]) b[2] = x;
      if (y > b[3]) b[3] = y;
    }
  }
  if (segs.length > 0) {
    countriesByCont[cid].push({
      d: segs.join(" "),
      fill: PALETTE[colorIdx % PALETTE.length],
    });
    colorIdx++;
  }
}

const continents = Object.keys(META).map((id) => {
  const b = boxes[id];
  return {
    id,
    ...META[id],
    countries: countriesByCont[id],
    bbox: [
      Number(b[0].toFixed(1)),
      Number(b[1].toFixed(1)),
      Number((b[2] - b[0]).toFixed(1)),
      Number((b[3] - b[1]).toFixed(1)),
    ],
  };
});

const out = `/**
 * Geometri Peta Dunia asli dari Natural Earth 110m (domain publik) dengan pembagian negara.
 * Koordinat pada kanvas ${W} x ${H} (Equirectangular, lat ${MIN_LAT}..${MAX_LAT}).
 */
export const WORLD_WIDTH = ${W};
export const WORLD_HEIGHT = ${H};

export type ContinentId = "americas_north" | "americas_south" | "europe" | "africa" | "asia" | "oceania";

export interface CountryShape {
  d: string;
  fill: string;
}

export interface ContinentShape {
  id: ContinentId;
  name: string;
  tagline: string;
  description: string;
  countries: CountryShape[];
  bbox: readonly [number, number, number, number];
  label: readonly [number, number];
  pins: ReadonlyArray<readonly [number, number]>;
}

export const WORLD_CONTINENTS: ContinentShape[] = ${JSON.stringify(continents)};

export const WORLD_ARCS: ReadonlyArray<string> = [
  "M182 148 Q340 60 500 118",
  "M500 118 Q660 85 818 304",
  "M268 172 Q530 105 765 175",
  "M555 282 Q690 250 818 304",
  "M818 304 Q850 345 874 386",
  "M318 345 Q440 275 555 282",
];
`;

fs.writeFileSync("apps/web/src/features/archipelago/world-geo.ts", out, "utf8");
console.log("Generated world-geo.ts successfully:", continents.map((c) => `${c.id}(${c.countries.length} countries)`).join(", "));
