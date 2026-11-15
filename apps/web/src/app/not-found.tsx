import { MapPinOff } from "lucide-react";
import { ButtonLink, Container, EmptyState } from "@/components/ui";

export default function NotFound() {
  return (
    <Container className="py-20">
      <EmptyState
        icon={MapPinOff}
        title="Halaman tidak ditemukan"
        description="Jejak yang Anda cari tidak ada atau sudah dipindahkan."
        action={<ButtonLink href="/jelajahi">Jelajahi destinasi</ButtonLink>}
      />
    </Container>
  );
}
