"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { BookOpenText, Compass, Home, Map as MapIcon, Play } from "lucide-react";
import { cn } from "@/lib/cn";

export const YOUTUBE_URL = "https://www.youtube.com/@HanyaMauTau";
export const INSTAGRAM_URL = "https://www.instagram.com/hanyamautau.id";
export const TIKTOK_URL = "https://www.tiktok.com/@hanyamautau.id";

export const NAV = [
  { href: "/", label: "Beranda", short: "Beranda", icon: Home },
  { href: "/#video", label: "Video", short: "Video", icon: Play },
  { href: "/#pembahasan", label: "Pembahasan", short: "Baca", icon: BookOpenText },
  { href: "/#nusantara", label: "Peta", short: "Peta", icon: MapIcon },
  { href: "/jelajahi", label: "Eksplorasi", short: "Cari", icon: Compass },
];

const isActive = (path: string, href: string) =>
  href === "/" ? path === "/" : href.startsWith("/#") ? false : path === href || path.startsWith(`${href}/`);

export function Logo({ light }: { light?: boolean }) {
  return (
    <Link href="/" className="flex items-center gap-2.5" aria-label="Hanya Mau Tau — Beranda">
      <span className="relative size-9 overflow-hidden rounded-xl bg-terracotta-500 shadow-sm ring-2 ring-ocean-800/15">
        <Image src="/mascot.png" alt="Maskot Hanya Mau Tau" fill sizes="36px" className="object-cover" />
      </span>
      <span className={cn("text-lg font-extrabold tracking-tight", light ? "text-white" : "text-ocean-800")}>
        Hanya<span className="text-terracotta-500">MauTau</span>
      </span>
    </Link>
  );
}

export function SiteHeader() {
  const path = usePathname();
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  return (
    <header className="sticky top-0 z-40 px-0 transition-[padding] duration-300 md:px-4 md:data-[scrolled=true]:pt-3" data-scrolled={scrolled}>
      <a href="#konten" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-2 focus:rounded focus:bg-white focus:px-3 focus:py-2">
        Lewati ke konten
      </a>
      <div
        className={cn(
          "mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 transition-all duration-300 sm:px-6",
          scrolled
            ? "border-b border-ocean-800/10 bg-cream-50/85 shadow-[0_10px_30px_-18px_rgba(18,59,82,0.45)] backdrop-blur-xl md:rounded-full md:border md:border-white/60"
            : "border-b border-ocean-800/10 bg-cream-100/95 md:border-transparent md:bg-cream-100/0",
        )}
      >
        <Logo />
        <nav aria-label="Navigasi utama" className="hidden md:block">
          <ul className="flex items-center gap-1">
            {NAV.map((n) => (
              <li key={n.href}>
                <Link
                  href={n.href}
                  aria-current={isActive(path, n.href) ? "page" : undefined}
                  className={cn(
                    "relative isolate rounded-full px-3.5 py-2 text-sm font-semibold transition-colors",
                    isActive(path, n.href) ? "text-white" : "text-ocean-800 hover:bg-ocean-50",
                  )}
                >
                  {isActive(path, n.href) && (
                    <motion.span layoutId="nav-pill" className="absolute inset-0 -z-10 rounded-full bg-ocean-800" transition={{ type: "spring", stiffness: 380, damping: 32 }} />
                  )}
                  <span className="relative">{n.label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex items-center gap-1.5">
          <a
            href={INSTAGRAM_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Instagram @hanyamautau.id"
            title="Instagram @hanyamautau.id"
            className="grid size-9 place-items-center rounded-full border border-ocean-800/15 bg-white text-ocean-800 transition-all hover:-translate-y-0.5 hover:border-terracotta-500 hover:text-terracotta-500"
          >
            <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden>
              <rect x="2.5" y="2.5" width="19" height="19" rx="5" />
              <circle cx="12" cy="12" r="4.2" />
              <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
            </svg>
          </a>
          <a
            href={TIKTOK_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="TikTok @hanyamautau.id"
            title="TikTok @hanyamautau.id"
            className="grid size-9 place-items-center rounded-full border border-ocean-800/15 bg-white text-ocean-800 transition-all hover:-translate-y-0.5 hover:border-terracotta-500 hover:text-terracotta-500"
          >
            <svg viewBox="0 0 24 24" className="size-4" fill="currentColor" aria-hidden>
              <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1V9.01a6.33 6.33 0 0 0-.79-.05 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.33-6.34V8.69a8.18 8.18 0 0 0 4.78 1.52V6.76a4.85 4.85 0 0 1-1.01-.07Z" />
            </svg>
          </a>
          <a
            href={YOUTUBE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-terracotta-500 px-3.5 text-xs font-bold text-white shadow-sm transition-all hover:-translate-y-0.5 hover:bg-terracotta-600 sm:text-sm"
          >
            <Play className="size-3.5 fill-current" aria-hidden />
            <span className="hidden sm:inline">YouTube</span>
            <span className="sm:hidden">YT</span>
          </a>
        </div>
      </div>
    </header>
  );
}

/** Navigasi bawah untuk layar kecil. */
export function BottomNav() {
  const path = usePathname();
  return (
    <nav aria-label="Navigasi seluler" className="fixed inset-x-0 bottom-0 z-40 border-t border-ocean-800/10 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
      <ul className="grid grid-cols-5">
        {NAV.map((n) => {
          const active = isActive(path, n.href);
          return (
            <li key={n.href}>
              <Link
                href={n.href}
                aria-current={active ? "page" : undefined}
                className={cn("relative flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold", active ? "text-teal-700" : "text-ink-muted")}
              >
                {active && <motion.span layoutId="bottom-pill" className="absolute top-0 h-0.5 w-8 rounded-full bg-teal-600" transition={{ type: "spring", stiffness: 380, damping: 32 }} />}
                <n.icon className={cn("size-5", active && "stroke-[2.5]")} aria-hidden />
                {n.short}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
