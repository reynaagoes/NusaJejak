import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BookOpenText, Brain, Compass, Lightbulb, Map as MapIcon, Play, Sparkles, TrendingUp } from "lucide-react";
import { Container, SectionHeading } from "@/components/ui";
import { INSTAGRAM_URL, TIKTOK_URL, YOUTUBE_URL } from "@/components/site-header";
import { DiscussionSection } from "@/components/discussion-section";
import { YouTubeChannelSection } from "@/components/youtube-section";
import { Hero } from "@/features/home/hero";
import { ArchipelagoSection } from "@/features/home/archipelago-section";
import { Reveal, Stagger, StaggerItem } from "@/features/motion/motion";
import { getYouTubeChannelData } from "@/lib/youtube";
import { CURIOSITY_TOPICS, classifyVideoTopic } from "@/lib/youtube-topics";

const TOPIC_ICON = {
  psikologi: Brain,
  ekonomi: TrendingUp,
  sains: Lightbulb,
  "sehari-hari": Sparkles,
} as const;

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const yt = await getYouTubeChannelData();

  const topicCounts = new Map<string, number>();
  for (const v of yt.videos) {
    const t = classifyVideoTopic(v);
    topicCounts.set(t, (topicCounts.get(t) ?? 0) + 1);
  }

  const activeTopics = CURIOSITY_TOPICS.filter((t) => (topicCounts.get(t.id) ?? 0) > 0);
  const topicsToShow = activeTopics.length > 0 ? activeTopics : CURIOSITY_TOPICS;
  const topicGridCols =
    topicsToShow.length === 1
      ? "grid-cols-1 max-w-md"
      : topicsToShow.length === 2
        ? "grid-cols-1 sm:grid-cols-2"
        : topicsToShow.length === 3
          ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
          : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4";

  return (
    <>
      <Hero image="/hero-bg.jpg" credit={null} name={null} />

      {/* ---------- Video & Shorts YouTube @HanyaMauTau ---------- */}
      <section id="video" aria-labelledby="video-h" className="scroll-mt-20 pt-16 sm:pt-20">
        <Container>
          <Reveal>
            <SectionHeading
              eyebrow="Langsung dari YouTube"
              title="Video & Shorts Terbaru @HanyaMauTau"
              description="Semua video panjang dan Shorts dari channel Hanya Mau Tau — klik kartu mana saja untuk langsung nonton di sini."
            />
          </Reveal>
          <YouTubeChannelSection data={yt} />
        </Container>
      </section>

      {/* ---------- Artikel & Pembahasan Minimalis ---------- */}
      {yt.videos.length > 0 && (
        <section id="pembahasan" aria-labelledby="pembahasan-h" className="scroll-mt-20 pt-20 sm:pt-24">
          <Container>
            <Reveal>
              <SectionHeading
                eyebrow="Artikel & Pembahasan"
                title="Lebih suka baca? Kulik ringkasannya di sini"
                description="Setiap episode dilengkapi halaman pembahasan bersih — bebas distraksi, langsung ke inti ceritanya."
                action={
                  <Link
                    href="/jelajahi"
                    className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border border-ocean-800/15 bg-white px-4 text-sm font-bold text-ocean-800 transition-colors hover:bg-ocean-50"
                  >
                    Semua episode <ArrowRight className="size-4" aria-hidden />
                  </Link>
                }
              />
            </Reveal>
            <DiscussionSection videos={yt.videos} />
          </Container>
        </section>
      )}

      {/* ---------- Peta Dunia Rasa Ingin Tahu ---------- */}
      <section id="nusantara" aria-labelledby="nusantara-h" className="scroll-mt-20 pt-20 sm:pt-24">
        <Container>
          <Reveal>
            <SectionHeading
              eyebrow="Peta Dunia Rasa Ingin Tahu"
              title="Jelajahi topik Hanya Mau Tau dari seluruh dunia"
              description="Klik benua mana saja di peta untuk membuka zona bahasan — mulai dari ekonomi sehari-hari, psikologi, sains, sampai fakta unik."
            />
          </Reveal>
          <ArchipelagoSection videos={yt.videos} />
        </Container>
      </section>

      {/* ---------- Pilih Topik ---------- */}
      <Container className="mt-20">
        <Reveal>
          <SectionHeading eyebrow="Kategori Bahasan" title="Lagi penasaran soal apa?" />
        </Reveal>
        <Stagger as="ul" className={`grid gap-4 ${topicGridCols}`}>
          {topicsToShow.map((t) => {
            const Icon = TOPIC_ICON[t.id];
            const count = topicCounts.get(t.id) ?? 0;
            return (
              <StaggerItem as="li" key={t.id}>
                <Link
                  href={`/jelajahi?topik=${t.id}`}
                  className="group flex h-full flex-col gap-3 rounded-2xl border-2 border-ocean-800/10 bg-white p-5 transition-all duration-300 hover:-translate-y-1 hover:border-terracotta-500 hover:shadow-[var(--shadow-card)]"
                >
                  <span className="grid size-11 place-items-center rounded-xl bg-ocean-50 text-terracotta-500 transition-colors group-hover:bg-terracotta-500 group-hover:text-white">
                    <Icon className="size-6" aria-hidden />
                  </span>
                  <div>
                    <h3 className="font-extrabold text-ocean-800">{t.label}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-ink-muted">{t.shortDesc}</p>
                  </div>
                  <span className="mt-auto pt-1 text-xs font-bold text-terracotta-600">
                    {count} video &amp; Shorts →
                  </span>
                </Link>
              </StaggerItem>
            );
          })}
        </Stagger>
      </Container>

      {/* ---------- Di Balik Channel ---------- */}
      <section className="mt-24 bg-ocean-800 py-20 text-white" aria-labelledby="tentang-h">
        <Container>
          <Reveal>
            <p className="mb-2 text-xs font-extrabold uppercase tracking-[0.18em] text-sunny-400">Tentang Hanya Mau Tau</p>
            <h2 id="tentang-h" className="max-w-2xl text-3xl font-extrabold text-white sm:text-4xl">
              Pertanyaan sepele, jawaban bikin mikir.
            </h2>
            <p className="mt-3 max-w-2xl text-ocean-100/85">
              Website ini terhubung langsung dengan channel YouTube @HanyaMauTau — setiap upload baru otomatis muncul dan dikelompokkan berdasarkan topik.
            </p>
          </Reveal>
          <Stagger className="mt-12 grid gap-6 md:grid-cols-3" gap={0.1}>
            {[
              {
                icon: BookOpenText,
                t: "Bahasa santai & jelas",
                d: "Nggak pakai bahasa ribet. Topik psikologi, ekonomi, dan sains dikemas singkat supaya langsung nempel.",
              },
              {
                icon: MapIcon,
                t: "Peta rasa ingin tahu",
                d: "Pilih zona pulau di peta interaktif untuk menemukan video dan Shorts yang dikelompokkan sesuai tema.",
              },
              {
                icon: Compass,
                t: "Otomatis dari YouTube",
                d: "Semua kartu video, Shorts, thumbnail, dan pemutar embed disinkronisasi langsung dari channel @HanyaMauTau.",
              },
            ].map((f) => (
              <StaggerItem key={f.t} className="rounded-2xl bg-white/8 p-6 ring-1 ring-white/15">
                <f.icon className="size-7 text-sunny-400" aria-hidden />
                <h3 className="mt-4 text-lg font-bold text-white">{f.t}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ocean-100/85">{f.d}</p>
              </StaggerItem>
            ))}
          </Stagger>
        </Container>
      </section>

      {/* ---------- Penutup ---------- */}
      <Container className="mt-24">
        <Reveal>
          <div className="relative isolate overflow-hidden rounded-[32px] bg-ocean-900 px-6 py-16 text-center sm:px-12 sm:py-20">
            <div
              className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_center,rgba(243,82,49,0.28),transparent_65%)]"
              aria-hidden
            />
            <div className="mx-auto mb-6 relative size-20 overflow-hidden rounded-2xl bg-terracotta-500 shadow-lg ring-4 ring-sunny-400">
              <Image src="/mascot.png" alt="Maskot Hanya Mau Tau" fill sizes="80px" className="object-cover" />
            </div>
            <h2 className="text-3xl font-extrabold text-white sm:text-5xl">Masih Penasaran?</h2>
            <p className="mx-auto mt-4 max-w-xl text-cream-100/85">
              Cari topik tertentu di halaman Eksplorasi, atau langsung subscribe ke channel YouTube Hanya Mau Tau buat bahasan seru berikutnya.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link
                href="/jelajahi"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-terracotta-500 px-7 font-bold text-white transition-colors hover:bg-terracotta-600"
              >
                Eksplorasi Semua Video <ArrowRight className="size-4" aria-hidden />
              </Link>
              <a
                href={YOUTUBE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-sunny-400 px-6 font-bold text-ocean-900 transition-colors hover:bg-sunny-500"
              >
                <Play className="size-4 fill-current" aria-hidden /> YouTube
              </a>
              <a
                href={INSTAGRAM_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-12 items-center justify-center rounded-full bg-white/10 px-6 font-bold text-white ring-1 ring-white/25 transition-colors hover:bg-white/20"
              >
                IG @hanyamautau.id
              </a>
              <a
                href={TIKTOK_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-12 items-center justify-center rounded-full bg-white/10 px-6 font-bold text-white ring-1 ring-white/25 transition-colors hover:bg-white/20"
              >
                TikTok @hanyamautau.id
              </a>
            </div>
          </div>
        </Reveal>
      </Container>
    </>
  );
}
