import { ScrollText } from "lucide-react";
import type { CulturalStoryDTO } from "@nusajejak/shared";
import { Card, EmptyState } from "@/components/ui";

export function StoryList({ stories }: { stories: CulturalStoryDTO[]; destinationId?: string }) {
  return (
    <Card className="p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-xl font-bold">
          <ScrollText className="size-5 text-teal-600" aria-hidden /> Narasi Lokal
        </h2>
      </div>
      <div className="mt-4 space-y-5">
        {stories.length === 0 ? (
          <EmptyState icon={ScrollText} title="Belum ada narasi terbit" description="Narasi budaya untuk tempat ini belum tersedia saat ini." />
        ) : (
          stories.map((s) => <StoryItem key={s.id} s={s} />)
        )}
      </div>
    </Card>
  );
}

function StoryItem({ s }: { s: CulturalStoryDTO }) {
  return (
    <article className="border-l-4 border-terracotta-500/60 pl-4">
      <h3 className="font-bold">{s.title}</h3>
      <p className="mt-1 text-xs text-ink-muted">
        {s.authorName ? `Oleh ${s.authorName}` : "Kontributor"} · {new Date(s.createdAt).toLocaleDateString("id-ID")}
      </p>
      <p className="mt-2 whitespace-pre-line text-sm leading-relaxed">{s.body}</p>
      <p className="mt-2 text-xs text-ink-muted">
        <strong>Sumber:</strong> {s.source}
      </p>
    </article>
  );
}
