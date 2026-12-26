"use client";

import { RotateCcw } from "lucide-react";

export function ReplayIntroButton() {
  return (
    <button
      type="button"
      onClick={() => {
        window.scrollTo({ top: 0, behavior: "smooth" });
        window.setTimeout(() => {
          window.dispatchEvent(new CustomEvent("hmt:replay-intro"));
        }, 120);
      }}
      className="inline-flex items-center gap-1.5 text-xs font-semibold text-ocean-100/75 transition-colors hover:text-sunny-400"
    >
      <RotateCcw className="size-3.5" aria-hidden />
      Putar Ulang Intro
    </button>
  );
}
