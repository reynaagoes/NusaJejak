"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { Compass, Heart, Home, LayoutDashboard, LogOut, Users, UserRound } from "lucide-react";
import { useAuth } from "@/features/auth/auth-context";
import { cn } from "@/lib/cn";
import { buttonClass } from "./ui";

export const NAV = [
  { href: "/", label: "Beranda", icon: Home },
  { href: "/jelajahi", label: "Jelajahi", icon: Compass },
  { href: "/pertukaran-budaya", label: "Pertukaran Budaya", short: "Budaya", icon: Users },
  { href: "/favorit", label: "Favorit", icon: Heart },
  { href: "/profil", label: "Profil", icon: UserRound },
];

const isActive = (path: string, href: string) => (href === "/" ? path === "/" : path === href || path.startsWith(`${href}/`));

export function Logo({ light }: { light?: boolean }) {
  return (
    <Link href="/" className="flex items-center gap-2" aria-label="NusaJejak — Beranda">
      <span className="grid size-9 place-items-center rounded-xl bg-gradient-to-br from-teal-600 to-ocean-800 text-white shadow-sm">
        <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden>
          <path d="M3 18c3-1 5-4 7-8s4-6 7-6" strokeLinecap="round" />
          <circle cx="17" cy="4" r="1.6" fill="currentColor" />
          <path d="M3 21h18" strokeLinecap="round" />
        </svg>
      </span>
      <span className={cn("text-lg font-extrabold tracking-tight", light ? "text-white" : "text-ocean-800")}>
        Nusa<span className="text-terracotta-500">Jejak</span>
      </span>
    </Link>
  );
}

export function SiteHeader() {
  const path = usePathname();
  const router = useRouter();
  const { user, loading, logout } = useAuth();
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
        <div className="flex items-center gap-2">
          {loading ? (
            <span className="h-9 w-20 animate-pulse rounded-full bg-cream-200" aria-hidden />
          ) : user ? (
            <>
              {user.role !== "TRAVELER" && (
                <Link href="/dasbor" className={buttonClass("outline", "sm", "hidden sm:inline-flex")}>
                  <LayoutDashboard className="size-4" aria-hidden /> Dasbor
                </Link>
              )}
              <button
                type="button"
                onClick={async () => {
                  await logout();
                  router.push("/");
                  router.refresh();
                }}
                className={buttonClass("ghost", "sm")}
              >
                <LogOut className="size-4" aria-hidden /> <span className="hidden sm:inline">Keluar</span>
                <span className="sr-only sm:hidden">Keluar</span>
              </button>
            </>
          ) : (
            <>
              <Link href="/masuk" className={buttonClass("ghost", "sm")}>
                Masuk
              </Link>
              <Link href="/daftar" className={buttonClass("accent", "sm")}>
                Daftar
              </Link>
            </>
          )}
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
                {n.short ?? n.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
