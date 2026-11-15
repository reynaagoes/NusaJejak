"use client";

import { CloudOff } from "lucide-react";
import { Button, Container, EmptyState } from "@/components/ui";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <Container className="py-20">
      <EmptyState
        icon={CloudOff}
        title="Terjadi kendala"
        description="Halaman tidak dapat dimuat. Server mungkin sedang tidak tersedia — silakan coba lagi."
        action={<Button onClick={reset}>Coba lagi</Button>}
      />
    </Container>
  );
}
