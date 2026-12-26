import type { YouTubeVideo } from "./youtube";

export type TopicId = "psikologi" | "ekonomi" | "sains" | "sehari-hari";

export interface CuriosityTopic {
  id: TopicId;
  label: string;
  shortLabel: string;
  shortDesc: string;
  keywords: string[];
}

export const CURIOSITY_TOPICS: CuriosityTopic[] = [
  {
    id: "psikologi",
    label: "Psikologi & Tubuh",
    shortLabel: "Psikologi",
    shortDesc: "Kenapa otak, tubuh, kebiasaan, dan perasaan kita sering bikin kita kaget.",
    keywords: [
      "psikologi",
      "otak",
      "pikiran",
      "antre",
      "antrian",
      "bias",
      "ilusi",
      "kebiasaan",
      "fokus",
      "tidur",
      "perasaan",
      "takut",
      "malas",
      "stres",
      "memori",
      "ingat",
      "manusia",
      "efek",
      "makan siang",
      "ngantuk",
      "mengantuk",
      "mata langsung berat",
      "hipnotis",
      "tubuh",
      "darah",
    ],
  },
  {
    id: "ekonomi",
    label: "Ekonomi & Geopolitik",
    shortLabel: "Ekonomi",
    shortDesc: "Trik harga, tata letak mall, kekayaan negara, sampai fenomena uang sehari-hari.",
    keywords: [
      "ekonomi",
      "ekonom",
      "harga",
      "uang",
      "mall",
      "gruen",
      "bioskop",
      "popcorn",
      "minimarket",
      "hotelling",
      "lifestyle",
      "creep",
      "gaji",
      "diskon",
      "promo",
      "beli",
      "jual",
      "toko",
      "bisnis",
      "marketing",
      "mahal",
      "murah",
      "gratis",
      "biaya",
      "kemiskinan",
      "miskin",
      "kaya",
      "emas",
      "berlian",
      "kobalt",
      "stabil",
      "konspirasi",
      "dunia",
    ],
  },
  {
    id: "sains",
    label: "Sains & Alam Semesta",
    shortLabel: "Sains",
    shortDesc: "Penjelasan ilmiah di balik luar angkasa, fisika material, dan fenomena bumi.",
    keywords: [
      "sains",
      "fisika",
      "kimia",
      "biologi",
      "teknologi",
      "lift",
      "tombol",
      "hp",
      "listrik",
      "bumi",
      "kerak bumi",
      "palung",
      "jurang",
      "air",
      "langit",
      "cahaya",
      "suhu",
      "panas",
      "dingin",
      "mesin",
      "pesawat",
      "sinyal",
      "internet",
      "ai",
      "algoritma",
      "alam semesta",
      "galaksi",
      "voyager",
      "luar angkasa",
      "supermoon",
      "logam",
      "baja",
      "peluru",
      "kaca",
      "cairan",
      "ilmuwan",
    ],
  },
  {
    id: "sehari-hari",
    label: "Fenomena Sehari-hari",
    shortLabel: "Sehari-hari",
    shortDesc: "Pertanyaan sepele yang sering lewat tapi jarang banget kita cari jawabannya.",
    keywords: ["kenapa", "kok bisa", "alasan", "rahasia", "fakta", "ternyata", "unik", "aneh", "sehari"],
  },
];

export function classifyVideoTopic(video: YouTubeVideo): TopicId {
  const hay = `${video.title} ${video.description}`.toLowerCase();
  let bestTopic: TopicId = "sehari-hari";
  let bestScore = 0;

  for (const topic of CURIOSITY_TOPICS) {
    if (topic.id === "sehari-hari") continue;
    let score = 0;
    for (const kw of topic.keywords) {
      if (video.title.toLowerCase().includes(kw)) score += 3;
      else if (hay.includes(kw)) score += 1;
    }
    if (score > bestScore) {
      bestScore = score;
      bestTopic = topic.id;
    }
  }

  return bestTopic;
}

export function getTopicMeta(id: TopicId): CuriosityTopic {
  return CURIOSITY_TOPICS.find((t) => t.id === id) ?? CURIOSITY_TOPICS[3]!;
}

export interface CuriosityZone {
  regionId: "sumatra" | "jawa" | "kalimantan" | "sulawesi" | "bali_nt" | "maluku_papua";
  name: string;
  tagline: string;
  description: string;
  topicHint: TopicId | "mix";
}

export const CURIOSITY_ZONES: CuriosityZone[] = [
  {
    regionId: "sumatra",
    name: "Sumatra",
    tagline: "Zona Fakta & Asal-Usul",
    description: "Fakta unik dan cerita di balik hal-hal yang sering kita anggap biasa.",
    topicHint: "sehari-hari",
  },
  {
    regionId: "jawa",
    name: "Jawa",
    tagline: "Zona Ekonomi & Geopolitik",
    description: "Kenapa mall, minimarket, dan stabilitas ekonomi Indonesia jadi sorotan dunia?",
    topicHint: "ekonomi",
  },
  {
    regionId: "kalimantan",
    name: "Kalimantan",
    tagline: "Zona Sains & Teknologi",
    description: "Sains populer di balik material unik, mesin, dan benda yang kita pakai tiap hari.",
    topicHint: "sains",
  },
  {
    regionId: "sulawesi",
    name: "Sulawesi",
    tagline: "Zona Psikologi & Tubuh",
    description: "Rahasia cara otak dan tubuh kita bekerja, merasa, dan mengambil keputusan.",
    topicHint: "psikologi",
  },
  {
    regionId: "bali_nt",
    name: "Bali & Nusa Tenggara",
    tagline: "Zona Desain & Persepsi",
    description: "Hal kecil yang diam-diam memengaruhi pandangan dan kebiasaan kita.",
    topicHint: "mix",
  },
  {
    regionId: "maluku_papua",
    name: "Maluku & Papua",
    tagline: "Zona Misteri Laut & Bumi",
    description: "Termasuk rahasia Palung Weber di Laut Banda hingga misteri alam Nusantara timur.",
    topicHint: "mix",
  },
];

/** Distribusikan video asli @HanyaMauTau ke 6 zona Indonesia berdasarkan lokasi disebut dulu, lalu topik. */
export function mapVideosToZones(videos: YouTubeVideo[]): Record<CuriosityZone["regionId"], YouTubeVideo[]> {
  const buckets: Record<CuriosityZone["regionId"], YouTubeVideo[]> = {
    sumatra: [],
    jawa: [],
    kalimantan: [],
    sulawesi: [],
    bali_nt: [],
    maluku_papua: [],
  };

  videos.forEach((v, idx) => {
    const hay = `${v.title} ${v.description}`.toLowerCase();
    // Prioritaskan kecocokan geografis eksplisit di judul/deskripsi
    if (/(maluku|banda|weber|papua|raja ampat)/.test(hay)) {
      buckets.maluku_papua.push(v);
      return;
    }
    if (/(sulawesi|makassar|toraja|manado)/.test(hay)) {
      buckets.sulawesi.push(v);
      return;
    }
    if (/(bali|lombok|flores|ntt|ntb|komodo)/.test(hay)) {
      buckets.bali_nt.push(v);
      return;
    }
    if (/(kalimantan|borneo|ikn)/.test(hay)) {
      buckets.kalimantan.push(v);
      return;
    }
    if (/(sumatra|sumatera|aceh|medan|padang|palembang)/.test(hay)) {
      buckets.sumatra.push(v);
      return;
    }

    const topic = classifyVideoTopic(v);
    if (topic === "ekonomi") buckets.jawa.push(v);
    else if (topic === "sains") buckets.kalimantan.push(v);
    else if (topic === "psikologi") buckets.sulawesi.push(v);
    else {
      const rest: CuriosityZone["regionId"][] = ["sumatra", "bali_nt", "maluku_papua"];
      buckets[rest[idx % rest.length]!].push(v);
    }
  });

  if (videos.length > 0) {
    (Object.keys(buckets) as CuriosityZone["regionId"][]).forEach((key, idx) => {
      if (buckets[key].length === 0) {
        const start = idx % videos.length;
        buckets[key] = videos.slice(start, start + 3);
        if (buckets[key].length === 0) buckets[key] = videos.slice(0, 3);
      }
    });
  }

  return buckets;
}

/** Cari video terkait berdasarkan topik yang sama, sisanya diisi video terbaru lainnya. */
export function getRelatedVideos(target: YouTubeVideo, allVideos: YouTubeVideo[], limit = 4): YouTubeVideo[] {
  const targetTopic = classifyVideoTopic(target);
  const others = allVideos.filter((v) => v.id !== target.id);
  const sameTopic = others.filter((v) => classifyVideoTopic(v) === targetTopic);
  const rest = others.filter((v) => classifyVideoTopic(v) !== targetTopic);
  return [...sameTopic, ...rest].slice(0, limit);
}
