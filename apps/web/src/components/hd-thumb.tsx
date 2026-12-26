"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import { cn } from "@/lib/cn";

/** Thumbnail HD 16:9 dengan fallback otomatis maxresdefault -> sddefault -> hqdefault. */
export function HdThumb({
  videoId,
  alt,
  fallbackUrl,
  sizes,
  className,
}: {
  videoId: string;
  alt: string;
  fallbackUrl?: string;
  sizes: string;
  className?: string;
}) {
  const candidates = useMemo(() => {
    const list = [
      `https://i.ytimg.com/vi/${videoId}/maxresdefault.jpg`,
      `https://i.ytimg.com/vi/${videoId}/sddefault.jpg`,
      `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
    ];
    if (fallbackUrl && !list.includes(fallbackUrl)) list.push(fallbackUrl);
    return list;
  }, [videoId, fallbackUrl]);

  const [idx, setIdx] = useState(0);
  const src = candidates[Math.min(idx, candidates.length - 1)]!;
  const isFourByThreeFallback = src.includes("hqdefault.jpg") || src.includes("sddefault.jpg");

  const advance = () => setIdx((prev) => (prev < candidates.length - 1 ? prev + 1 : prev));

  return (
    <Image
      src={src}
      alt={alt}
      fill
      unoptimized
      sizes={sizes}
      onError={advance}
      onLoad={(e) => {
        const img = e.currentTarget;
        if (img.naturalWidth === 120 && img.naturalHeight === 90 && idx < candidates.length - 1) {
          advance();
        }
      }}
      className={cn("object-cover", isFourByThreeFallback && "scale-[1.18]", className)}
    />
  );
}
