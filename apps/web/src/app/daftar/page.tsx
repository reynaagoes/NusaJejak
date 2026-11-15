import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthForm } from "@/features/auth/auth-form";
import { Container } from "@/components/ui";

export const metadata: Metadata = { title: "Daftar" };

export default function RegisterPage() {
  return (
    <Container className="py-14">
      <Suspense>
        <AuthForm mode="register" />
      </Suspense>
    </Container>
  );
}
