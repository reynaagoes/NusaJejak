import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { AuthProvider } from "@/features/auth/auth-context";
import { BottomNav, SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { MotionProvider } from "@/features/motion/motion";
import { INTRO_GATE_SCRIPT } from "@/features/intro/scenes";
import { IntroExperience } from "@/features/intro/intro-experience";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta", display: "swap" });

export const metadata: Metadata = {
  title: { default: "NusaJejak — Jejak Budaya & Wisata Tersembunyi Nusantara", template: "%s · NusaJejak" },
  description:
    "Temukan destinasi tersembunyi, narasi budaya lokal, etika berkunjung, akses transportasi, dan kegiatan pertukaran budaya di Indonesia.",
};

export const viewport: Viewport = { themeColor: "#123B52", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={jakarta.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: INTRO_GATE_SCRIPT }} />
      </head>
      <body className="flex min-h-dvh flex-col font-sans">
        <MotionProvider>
          <IntroExperience />
          <AuthProvider>
            <SiteHeader />
            <main id="konten" className="flex-1">
              {children}
            </main>
            <SiteFooter />
            <BottomNav />
          </AuthProvider>
        </MotionProvider>
      </body>
    </html>
  );
}
