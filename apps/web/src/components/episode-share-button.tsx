"use client";

import { useState } from "react";
import { Check, Share2 } from "lucide-react";

export function EpisodeShareButton({ title }: { title: string }) {
  const [copied, setCopied] = useState(false);

  async function handleShare() {
    const url = window.location.href;
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({ title, url });
        return;
      } catch {
        // Pengguna membatalkan share dialog atau browser menolak -> fallback salin tautan
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard diblokir */
    }
  }

  return (
    <button
      type="button"
      onClick={handleShare}
      className="inline-flex h-10 items-center gap-2 rounded-full border border-ocean-800/15 bg-white px-4 text-sm font-semibold text-ocean-800 transition-colors hover:bg-ocean-50"
    >
      {copied ? (
        <>
          <Check className="size-4 text-emerald-600" aria-hidden />
          Tautan disalin
        </>
      ) : (
        <>
          <Share2 className="size-4" aria-hidden />
          Bagikan
        </>
      )}
    </button>
  );
}
