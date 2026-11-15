/**
 * Data contoh NusaJejak.
 * - Koordinat diambil dari Wikipedia/Wikidata (diverifikasi saat penyusunan seed).
 * - Foto sampul dari Wikimedia Commons beserta lisensinya.
 * - Ringkasan hanya memuat informasi umum yang terdokumentasi; detail tambahan
 *   ditautkan ke referensi Wikipedia melalui integrasi, bukan ditulis ulang di sini.
 * - Seluruh destinasi ditandai isSample = true. Kegiatan budaya adalah FIKTIF untuk demonstrasi.
 */
import type { CulturalCategory } from "@prisma/client";

const commons = (path: string, file: string) =>
  `https://upload.wikimedia.org/wikipedia/commons/thumb/${path}/${file}/1280px-${file}`;

export interface SeedDestination {
  slug: string;
  name: string;
  province: string;
  regency: string;
  category: CulturalCategory;
  summary: string;
  overview: string;
  etiquette: string[];
  latitude: number;
  longitude: number;
  coverImageUrl: string;
  coverCredit: string;
  wikipediaTitle: string;
  wikipediaLang: "id" | "en";
}

const GENERAL_ETIQUETTE = [
  "Minta izin sebelum memotret warga, rumah, atau upacara adat.",
  "Kenakan pakaian sopan yang menutup bahu dan lutut.",
  "Bawa kembali sampah Anda; jangan meninggalkan plastik di kawasan adat.",
];

export const destinations: SeedDestination[] = [
  {
    slug: "wae-rebo",
    name: "Kampung Adat Wae Rebo",
    province: "Nusa Tenggara Timur",
    regency: "Kabupaten Manggarai",
    category: "KAMPUNG_ADAT",
    summary: "Kampung adat Manggarai di dataran tinggi yang dikenal dengan rumah kerucut Mbaru Niang.",
    overview:
      "Wae Rebo adalah kampung adat masyarakat Manggarai yang terletak di dataran tinggi Flores bagian barat dan dicapai dengan berjalan kaki melalui jalur hutan dari desa terdekat. Kampung ini dikenal dengan rumah adat berbentuk kerucut bernama Mbaru Niang. Upaya pelestarian rumah-rumah adatnya mendapat pengakuan UNESCO Asia-Pacific Awards for Cultural Heritage Conservation pada tahun 2012.",
    etiquette: [
      "Kunjungan diawali dengan penyambutan oleh tetua adat di rumah utama; ikuti arahan pemandu setempat.",
      ...GENERAL_ETIQUETTE,
      "Persiapkan fisik untuk pendakian berjalan kaki dan bawa jas hujan.",
    ],
    latitude: -8.77,
    longitude: 120.28416667,
    coverImageUrl: commons("d/d5", "Wae_Rebo_di_Pagi_Hari.jpg"),
    coverCredit: "Mahmur marganti / Wikimedia Commons, CC BY-SA 4.0",
    wikipediaTitle: "Wae Rebo",
    wikipediaLang: "id",
  },
  {
    slug: "kampung-naga",
    name: "Kampung Naga",
    province: "Jawa Barat",
    regency: "Kabupaten Tasikmalaya",
    category: "KAMPUNG_ADAT",
    summary: "Kampung adat Sunda di lembah Sungai Ciwulan yang menjaga tata ruang dan aturan adat leluhur.",
    overview:
      "Kampung Naga adalah permukiman masyarakat adat Sunda yang terletak di lembah dekat Sungai Ciwulan. Warga mempertahankan bentuk rumah panggung tradisional beratap ijuk serta aturan adat yang diwariskan turun-temurun. Pengunjung mencapai kampung dengan menuruni ratusan anak tangga dari area parkir di tepi jalan raya.",
    etiquette: [
      "Beberapa area dianggap sakral dan tidak boleh dimasuki; ikuti petunjuk pemandu warga.",
      ...GENERAL_ETIQUETTE,
    ],
    latitude: -7.360957,
    longitude: 107.992306,
    coverImageUrl: "https://upload.wikimedia.org/wikipedia/commons/e/e0/View_of_Naga_village.jpg",
    coverCredit: "paulus68 / Wikimedia Commons, CC BY 2.0",
    wikipediaTitle: "Kampung Naga",
    wikipediaLang: "id",
  },
  {
    slug: "situs-gunung-padang",
    name: "Situs Megalitikum Gunung Padang",
    province: "Jawa Barat",
    regency: "Kabupaten Cianjur",
    category: "SITUS_SEJARAH",
    summary: "Situs megalitik berundak dengan susunan batu andesit di puncak bukit.",
    overview:
      "Gunung Padang adalah situs megalitik berupa punden berundak yang tersusun dari bebatuan andesit di puncak sebuah bukit. Usia, tahapan pembangunan, dan fungsi situs ini masih menjadi bahan kajian serta perdebatan di kalangan peneliti, sehingga pengunjung dianjurkan merujuk pada sumber ilmiah dan penjelasan juru pelihara situs.",
    etiquette: [
      "Jangan memindahkan, memanjat, atau mencoret batu situs.",
      "Tetap berada di jalur kunjungan yang ditentukan.",
      "Bawa kembali sampah Anda.",
    ],
    latitude: -6.99388889,
    longitude: 107.05638889,
    coverImageUrl: commons("c/c8", "Situs_Megalitikum_Gunung_Padang_Cianjur.jpg"),
    coverCredit: "RaiyaniM / Wikimedia Commons, CC BY-SA 4.0",
    wikipediaTitle: "Situs Gunung Padang",
    wikipediaLang: "id",
  },
  {
    slug: "pulau-penyengat",
    name: "Pulau Penyengat",
    province: "Kepulauan Riau",
    regency: "Kota Tanjungpinang",
    category: "SITUS_SEJARAH",
    summary: "Pulau kecil bekas pusat Kesultanan Riau-Lingga dengan Masjid Raya Sultan Riau.",
    overview:
      "Pulau Penyengat terletak di seberang Kota Tanjungpinang dan pernah menjadi pusat pemerintahan serta kebudayaan Kesultanan Riau-Lingga. Di pulau ini terdapat Masjid Raya Sultan Riau dan makam Raja Ali Haji, pujangga Melayu penulis Gurindam Dua Belas. Pulau dicapai dengan perahu motor dari pelabuhan di Tanjungpinang.",
    etiquette: [
      "Kenakan pakaian sopan, terutama saat memasuki masjid dan kompleks makam.",
      "Hormati waktu salat ketika berkunjung ke masjid.",
      "Minta izin sebelum memotret warga.",
    ],
    latitude: 0.92777778,
    longitude: 104.4175,
    coverImageUrl: commons("7/7c", "Pulau_Penyengat.jpg"),
    coverCredit: "Achmad Rabin Taim / Wikimedia Commons, CC BY 2.0",
    wikipediaTitle: "Pulau Penyengat",
    wikipediaLang: "id",
  },
  {
    slug: "tenganan-pegringsingan",
    name: "Desa Tenganan Pegringsingan",
    province: "Bali",
    regency: "Kabupaten Karangasem",
    category: "KERAJINAN",
    summary: "Desa Bali Aga yang dikenal dengan kain tenun ikat ganda gringsing.",
    overview:
      "Tenganan Pegringsingan adalah desa Bali Aga di Kabupaten Karangasem. Desa ini dikenal luas karena kain gringsing yang dibuat dengan teknik tenun ikat ganda, serta aturan adat desa (awig-awig) yang dijaga oleh warganya.",
    etiquette: [
      "Hormati area pura dan bangunan adat; jangan masuk tanpa izin.",
      "Bila membeli kerajinan, tanyakan langsung asal-usul dan proses pembuatannya kepada perajin.",
      ...GENERAL_ETIQUETTE.slice(0, 2),
    ],
    latitude: -8.4775,
    longitude: 115.56638889,
    coverImageUrl: commons("2/28", "Teganan_200507-1.jpg"),
    coverCredit: "Wikimedia Commons, CC BY-SA 3.0",
    wikipediaTitle: "Tenganan",
    wikipediaLang: "en",
  },
  {
    slug: "desa-trunyan",
    name: "Desa Trunyan",
    province: "Bali",
    regency: "Kabupaten Bangli",
    category: "RELIGI_RITUAL",
    summary: "Desa Bali Aga di tepi Danau Batur dengan tradisi pemakaman yang khas.",
    overview:
      "Trunyan adalah desa Bali Aga yang terletak di tepi timur Danau Batur. Desa ini dikenal karena tradisi pemakaman di mana jenazah tidak dikubur atau dikremasi, melainkan diletakkan di area pemakaman di dekat pohon taru menyan. Area pemakaman dicapai dengan perahu melintasi danau.",
    etiquette: [
      "Area pemakaman adalah tempat sakral; bersikap hormat dan jangan menyentuh apa pun.",
      "Gunakan jasa perahu dan pemandu resmi desa.",
      "Tanyakan terlebih dahulu sebelum memotret.",
    ],
    latitude: -8.2525,
    longitude: 115.42555556,
    coverImageUrl: commons("b/b5", "Trunyan_200507.jpg"),
    coverCredit: "Wikimedia Commons, CC BY-SA 3.0",
    wikipediaTitle: "Trunyan",
    wikipediaLang: "en",
  },
  {
    slug: "desa-penglipuran",
    name: "Desa Adat Penglipuran",
    province: "Bali",
    regency: "Kabupaten Bangli",
    category: "KAMPUNG_ADAT",
    summary: "Desa adat dengan tata ruang tradisional yang tertata dan kawasan hutan bambu.",
    overview:
      "Penglipuran adalah desa adat di Kabupaten Bangli dengan deretan pekarangan rumah tradisional yang tertata simetris di sepanjang jalan utama desa. Warga juga menjaga kawasan hutan bambu di sekitar desa.",
    etiquette: [
      "Jaga kebersihan; desa ini dikenal dengan lingkungannya yang bersih.",
      "Jangan memasuki pekarangan rumah warga tanpa diundang.",
      ...GENERAL_ETIQUETTE.slice(0, 2),
    ],
    latitude: -8.422,
    longitude: 115.359,
    coverImageUrl: commons("8/8d", "ID-bali-penglipuran-2.jpg"),
    coverCredit: "Balou46 / Wikimedia Commons, CC BY-SA 4.0",
    wikipediaTitle: "Penglipuran",
    wikipediaLang: "en",
  },
  {
    slug: "kanekes-baduy",
    name: "Desa Kanekes (Masyarakat Baduy)",
    province: "Banten",
    regency: "Kabupaten Lebak",
    category: "ALAM_BUDAYA",
    summary: "Wilayah masyarakat Baduy yang hidup selaras dengan alam dan memegang teguh adat.",
    overview:
      "Desa Kanekes di Kabupaten Lebak merupakan wilayah tempat tinggal masyarakat Baduy (Urang Kanekes). Masyarakat Baduy dikenal menjaga adat dan hidup selaras dengan alam, dan secara umum dibedakan menjadi Baduy Luar dan Baduy Dalam. Di wilayah Baduy Dalam berlaku larangan adat yang lebih ketat, termasuk terhadap penggunaan peralatan modern.",
    etiquette: [
      "Di wilayah Baduy Dalam, jangan memotret, merekam, atau menggunakan perangkat elektronik.",
      "Jangan menggunakan sabun, sampo, atau pasta gigi di sungai.",
      "Datang bersama pemandu dan ikuti aturan adat yang disampaikan warga.",
      "Bawa kembali seluruh sampah Anda.",
    ],
    latitude: -6.64305556,
    longitude: 106.24277778,
    coverImageUrl: commons("6/67", "Raiyani_Muharramah-Pakaian_badui_luar_DSCF2964.jpg"),
    coverCredit: "RaiyaniM / Wikimedia Commons, CC BY-SA 4.0",
    wikipediaTitle: "Suku Badui",
    wikipediaLang: "id",
  },
];

export const SAMPLE_NOTICE =
  "[DATA CONTOH] Kegiatan ini fiktif dan dibuat hanya untuk demonstrasi aplikasi NusaJejak. Tidak ada kegiatan nyata yang diselenggarakan.";

export interface SeedEvent {
  destinationSlug: string;
  title: string;
  description: string;
  meetingPoint: string;
  startInDays: number;
  startHour: number;
  durationHours: number;
  capacity: number | null;
}

export const events: SeedEvent[] = [
  {
    destinationSlug: "tenganan-pegringsingan",
    title: "[Contoh] Lokakarya Pengenalan Tenun Ikat",
    description:
      "Sesi pengenalan dasar proses tenun ikat bersama komunitas contoh. Peserta mendengarkan penjelasan tahapan pewarnaan dan menenun, lalu mencoba alat tenun sederhana.",
    meetingPoint: "Balai pertemuan desa (contoh)",
    startInDays: 10,
    startHour: 9,
    durationHours: 3,
    capacity: 12,
  },
  {
    destinationSlug: "kampung-naga",
    title: "[Contoh] Jalan Kaki Budaya Bersama Pemandu Warga",
    description:
      "Tur jalan kaki santai menuruni anak tangga menuju kampung sambil mendengarkan penjelasan pemandu tentang tata cara berkunjung yang menghormati adat setempat.",
    meetingPoint: "Area parkir pintu masuk (contoh)",
    startInDays: 14,
    startHour: 8,
    durationHours: 4,
    capacity: 20,
  },
  {
    destinationSlug: "pulau-penyengat",
    title: "[Contoh] Diskusi Sejarah: Jejak Sastra Melayu",
    description:
      "Diskusi ringan tentang sejarah sastra Melayu dan tokoh-tokohnya, dilanjutkan kunjungan bersama ke situs-situs bersejarah di pulau.",
    meetingPoint: "Dermaga kedatangan (contoh)",
    startInDays: 21,
    startHour: 15,
    durationHours: 2,
    capacity: 30,
  },
  {
    destinationSlug: "wae-rebo",
    title: "[Contoh] Trekking Pengenalan Kampung Adat",
    description:
      "Perjalanan berjalan kaki bersama untuk mengenal etika berkunjung ke kampung adat, termasuk tata cara penyambutan oleh tetua adat.",
    meetingPoint: "Desa terdekat di kaki jalur pendakian (contoh)",
    startInDays: 30,
    startHour: 7,
    durationHours: 8,
    capacity: 10,
  },
  {
    destinationSlug: "desa-penglipuran",
    title: "[Contoh] Bincang Komunitas: Merawat Lingkungan Desa",
    description:
      "Obrolan santai bersama komunitas contoh tentang upaya menjaga kebersihan dan kawasan hijau di lingkungan desa adat.",
    meetingPoint: "Gerbang utama desa (contoh)",
    startInDays: 45,
    startHour: 16,
    durationHours: 2,
    capacity: null,
  },
];

export const stories = [
  {
    destinationSlug: "kampung-naga",
    title: "[Contoh] Catatan Kunjungan: Menuruni Anak Tangga ke Kampung Naga",
    body:
      "Ini adalah contoh narasi kontributor untuk keperluan demonstrasi. Perjalanan dimulai dari area parkir di tepi jalan, lalu menuruni anak tangga batu menuju lembah. Pemandu warga mengingatkan agar pengunjung tidak memasuki area tertentu yang dianggap sakral dan selalu meminta izin sebelum memotret. Suasana kampung yang tenang menjadi pengingat bahwa kita datang sebagai tamu.",
    source: "Konten contoh (demonstrasi). Verifikasi informasi langsung kepada pengelola/warga setempat.",
  },
  {
    destinationSlug: "kanekes-baduy",
    title: "[Contoh] Belajar Menjadi Tamu yang Baik di Tanah Baduy",
    body:
      "Ini adalah contoh narasi kontributor untuk keperluan demonstrasi. Sebelum berangkat, pemandu menjelaskan aturan-aturan yang harus dipatuhi, misalnya tidak menggunakan sabun di sungai dan tidak memotret di wilayah Baduy Dalam. Penjelasan itu membantu kami memahami bahwa aturan adat adalah bagian dari cara masyarakat menjaga alam dan kehidupan mereka.",
    source: "Konten contoh (demonstrasi). Verifikasi informasi langsung kepada pemandu/warga setempat.",
  },
];
