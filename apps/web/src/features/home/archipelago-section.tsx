"use client";

import dynamic from "next/dynamic";
import type { DestinationCardDTO } from "@nusajejak/shared";
import { Skeleton } from "@/components/ui";

// Komponen peta dimuat terpisah (code-splitting) agar bundel awal beranda tetap ringan.
// Placeholder memakai rasio peta yang sama -> tidak ada layout shift.
const ArchipelagoExplorer = dynamic(() => import("@/features/archipelago/archipelago-explorer").then((m) => m.ArchipelagoExplorer), {
  ssr: false,
  loading: () => (
    <div>
      <Skeleton className="aspect-[988/373] w-full rounded-[28px] bg-ocean-800/80" />
      <Skeleton className="mt-5 h-10 w-3/4" />
    </div>
  ),
});

export function ArchipelagoSection(props: { destinations: DestinationCardDTO[]; provinceCounts: { value: string; count: number }[] }) {
  return <ArchipelagoExplorer {...props} />;
}
