import type { Metadata } from "next";
import Link from "next/link";
import { Button, Container, Input, PageHeader, Select } from "@/components/ui";
import { YouTubeChannelSection } from "@/components/youtube-section";
import { getYouTubeChannelData } from "@/lib/youtube";
import { CURIOSITY_TOPICS, classifyVideoTopic } from "@/lib/youtube-topics";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "Eksplorasi Video & Shorts" };
export const dynamic = "force-dynamic";

type SP = Promise<{ q?: string; topik?: string; format?: string }>;

export default async function ExplorePage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const yt = await getYouTubeChannelData();

  const query = sp.q?.trim().toLowerCase() ?? "";
  const activeTopic = CURIOSITY_TOPICS.find((t) => t.id === sp.topik)?.id ?? "";
  const activeFormat = sp.format === "shorts" || sp.format === "videos" ? sp.format : "";

  const filteredVideos = yt.videos.filter((v) => {
    if (activeFormat === "shorts" && !v.isShort) return false;
    if (activeFormat === "videos" && v.isShort) return false;
    if (activeTopic && classifyVideoTopic(v) !== activeTopic) return false;
    if (query) {
      const hay = `${v.title} ${v.description}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }
    return true;
  });

  const hasFilter = Boolean(query || activeTopic || activeFormat);

  return (
    <>
      <PageHeader
        title="Eksplorasi Hanya Mau Tau"
        description="Cari semua video & Shorts dari channel @HanyaMauTau berdasarkan kata kunci, format, atau topik rasa ingin tahu."
      >
        <form role="search" aria-label="Filter video Hanya Mau Tau" className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_auto]">
          <div>
            <label htmlFor="q" className="sr-only">Kata kunci</label>
            <Input id="q" name="q" defaultValue={sp.q} placeholder="Mau tau soal apa? Misal: mall, lift, antrean…" />
          </div>
          <div>
            <label htmlFor="topik" className="sr-only">Topik</label>
            <Select id="topik" name="topik" defaultValue={activeTopic}>
              <option value="">Semua topik</option>
              {CURIOSITY_TOPICS.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <label htmlFor="format" className="sr-only">Format</label>
            <Select id="format" name="format" defaultValue={activeFormat}>
              <option value="">Video &amp; Shorts</option>
              <option value="shorts">Shorts saja</option>
              <option value="videos">Video panjang saja</option>
            </Select>
          </div>
          <Button type="submit" variant="accent">Cari Tau</Button>
        </form>

        <div className="mt-4 flex flex-wrap gap-2" aria-label="Filter cepat topik">
          {CURIOSITY_TOPICS.map((t) => {
            const active = activeTopic === t.id;
            const params = new URLSearchParams();
            if (sp.q) params.set("q", sp.q);
            if (activeFormat) params.set("format", activeFormat);
            if (!active) params.set("topik", t.id);
            const qs = params.toString();
            return (
              <Link
                key={t.id}
                href={qs ? `/jelajahi?${qs}` : "/jelajahi"}
                aria-pressed={active}
                className={cn(
                  "rounded-full border px-3.5 py-1.5 text-xs font-bold transition-colors",
                  active
                    ? "border-ocean-800 bg-ocean-800 text-white"
                    : "border-ocean-800/15 bg-white text-ocean-800 hover:bg-ocean-50",
                )}
              >
                {t.label}
              </Link>
            );
          })}
          {hasFilter && (
            <Link href="/jelajahi" className="rounded-full px-3 py-1.5 text-xs font-bold text-terracotta-600 hover:underline">
              Reset filter
            </Link>
          )}
        </div>
      </PageHeader>

      <Container className="py-10">
        <YouTubeChannelSection data={{ ...yt, videos: filteredVideos }} />
      </Container>
    </>
  );
}
