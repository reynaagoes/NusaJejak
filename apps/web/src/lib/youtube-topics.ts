import type { YouTubeVideo } from "./youtube";

export type TopicId = "psikologi" | "ekonomi" | "sains" | "sehari-hari";

export interface CuriosityTopic {
  id: TopicId;
  label: string;
  shortDesc: string;
  keywords: string[];
}

export const CURIOSITY_TOPICS: CuriosityTopic[] = [
  {
    id: "psikologi",
    label: "Psikologi & Otak",
    shortDesc: "Kenapa otak, kebiasaan, dan perasaan kita sering bikin keputusan aneh.",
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
    ],
  },
  {
    id: "ekonomi",
    label: "Ekonomi & Trik Bisnis",
    shortDesc: "Trik harga, tata letak mall, bioskop, sampai fenomena uang sehari-hari.",
    keywords: [
      "ekonomi",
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
    ],
  },
  {
    id: "sains",
    label: "Sains & Teknologi",
    shortDesc: "Penjelasan ilmiah di balik tombol lift, gadget, dan benda di sekitar kita.",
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
    ],
  },
  {
    id: "sehari-hari",
    label: "Fenomena Sehari-hari",
    shortDesc: "Pertanyaan sepele yang sering lewat tapi jarang banget kita cari jawabannya.",
    keywords: ["kenapa", "kok bisa", "alasan", "rahasia", "fakta", "ternyata", "unik", "aneh", "sehari"],
  },
];

export function classifyVideoTopic(video: YouTubeVideo): TopicId {
  const hay = `${video.title} ${video.description}`.toLowerCase();
  for (const topic of CURIOSITY_TOPICS) {
    if (topic.id === "sehari-hari") continue;
    if (topic.keywords.some((kw) => hay.includes(kw))) {
      return topic.id;
    }
  }
  return "sehari-hari";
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
    tagline: "Zona Ekonomi & Trik Bisnis",
    description: "Kenapa mall, minimarket, dan bioskop dirancang bikin kita betah belanja?",
    topicHint: "ekonomi",
  },
  {
    regionId: "kalimantan",
    name: "Kalimantan",
    tagline: "Zona Sains & Teknologi",
    description: "Sains populer di balik mesin, tombol lift, dan benda yang kita pakai tiap hari.",
    topicHint: "sains",
  },
  {
    regionId: "sulawesi",
    name: "Sulawesi",
    tagline: "Zona Psikologi & Otak",
    description: "Rahasia cara otak kita mengambil keputusan, merasa, dan membandingkan.",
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
    tagline: "Zona Rahasia & Penasaran",
    description: "Pertanyaan random tapi seru yang bikin kita bilang 'oh, ternyata gitu!'.",
    topicHint: "mix",
  },
];

/** Distribusikan video asli @HanyaMauTau ke 6 zona peta kepulauan secara deterministik. */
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
    const topic = classifyVideoTopic(v);
    if (topic === "ekonomi") buckets.jawa.push(v);
    else if (topic === "sains") buckets.kalimantan.push(v);
    else if (topic === "psikologi") buckets.sulawesi.push(v);
    else {
      const rest: CuriosityZone["regionId"][] = ["sumatra", "bali_nt", "maluku_papua"];
      buckets[rest[idx % rest.length]!].push(v);
    }
  });

  // Jika ada zona yang masih kosong sementara total video tersedia, isi merata agar tiap pulau hidup.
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
