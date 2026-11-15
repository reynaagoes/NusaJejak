"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Heart } from "lucide-react";
import { useAuth } from "@/features/auth/auth-context";
import { api, errorMessage } from "@/lib/api";
import { cn } from "@/lib/cn";
import { buttonClass } from "@/components/ui";

export function FavoriteButton({ destinationId, initial, slug }: { destinationId: string; initial?: boolean; slug: string }) {
  const { user } = useAuth();
  const router = useRouter();
  const [fav, setFav] = useState(!!initial);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function toggle() {
    if (!user) {
      router.push(`/masuk?next=/destinasi/${slug}`);
      return;
    }
    setBusy(true);
    setMsg(null);
    const next = !fav;
    setFav(next); // optimistik
    try {
      if (next) await api("/api/favorites", { method: "POST", json: { destinationId } });
      else await api(`/api/favorites/${destinationId}`, { method: "DELETE" });
      setMsg(next ? "Disimpan ke favorit" : "Dihapus dari favorit");
    } catch (e) {
      setFav(!next);
      setMsg(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col items-start gap-1">
      <button
        type="button"
        onClick={toggle}
        disabled={busy}
        aria-pressed={fav}
        className={buttonClass(fav ? "accent" : "outline", "md")}
      >
        <Heart className={cn("size-4", fav && "fill-current")} aria-hidden />
        {fav ? "Tersimpan di Favorit" : "Tambah ke Favorit"}
      </button>
      <span className="text-xs text-ink-muted" role="status" aria-live="polite">
        {msg}
      </span>
    </div>
  );
}
