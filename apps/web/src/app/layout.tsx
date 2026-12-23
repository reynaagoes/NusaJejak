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
  title: { default: "Hanya Mau Tau — Pertanyaan Sepele, Jawaban Bikin Mikir", template: "%s · Hanya Mau Tau" },
  description:
    "Ruang eksplorasi edutainment untuk kamu yang cuma mau tau: video, Shorts, fakta unik, psikologi, sains sehari-hari, dan cerita tersembunyi di seluruh Indonesia.",
  icons: {
    icon: "/mascot.png",
    apple: "/mascot.png",
  },
};

export const viewport: Viewport = { themeColor: "#F35231", width: "device-width", initialScale: 1 };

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
