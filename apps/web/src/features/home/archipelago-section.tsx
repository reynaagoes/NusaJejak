"use client";

import dynamic from "next/dynamic";
import type { YouTubeVideo } from "@/lib/youtube";
import { Skeleton } from "@/components/ui";

// Peta dimuat terpisah (code-splitting) agar bundel awal beranda tetap ringan.
const CuriosityMap = dynamic(() => import("@/features/archipelago/curiosity-map").then((m) => m.CuriosityMap), {
  ssr: false,
  loading: () => (
    <div>
      <Skeleton className="aspect-[988/373] w-full rounded-[28px] bg-ocean-800/80" />
      <Skeleton className="mt-4 h-10 w-3/4" />
    </div>
  ),
});

export function ArchipelagoSection({ videos }: { videos: YouTubeVideo[] }) {
  return <CuriosityMap videos={videos} />;
}
