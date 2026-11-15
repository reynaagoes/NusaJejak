import { Container, Skeleton } from "@/components/ui";

export default function Loading() {
  return (
    <>
      <span className="sr-only" role="status">Memuat destinasi…</span>
      <Skeleton className="h-[42vh] min-h-[280px] w-full rounded-none" />
      <Container className="mt-8 grid gap-8 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6"><Skeleton className="h-48" /><Skeleton className="h-96" /></div>
        <div className="space-y-6"><Skeleton className="h-32" /><Skeleton className="h-56" /></div>
      </Container>
    </>
  );
}
