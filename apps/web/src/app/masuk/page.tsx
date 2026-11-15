import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthForm } from "@/features/auth/auth-form";
import { Container } from "@/components/ui";

export const metadata: Metadata = { title: "Masuk" };

export default function LoginPage() {
  return (
    <Container className="py-14">
      <Suspense>
        <AuthForm mode="login" />
      </Suspense>
      {process.env.NODE_ENV !== "production" && (
        <p className="mx-auto mt-6 max-w-md text-center text-xs text-ink-muted">
          Akun demo (setelah seed): wisatawan@nusajejak.test, kontributor@nusajejak.test, admin@nusajejak.test — kata sandi sesuai SEED_DEMO_PASSWORD.
        </p>
      )}
    </Container>
  );
}
