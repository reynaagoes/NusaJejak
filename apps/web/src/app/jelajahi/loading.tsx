import { Container, Skeleton } from "@/components/ui";

export default function Loading() {
  return (
    <Container className="py-10" >
      <span className="sr-only" role="status">Memuat destinasi…</span>
      <Skeleton className="mb-8 h-24 w-full" />
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="overflow-hidden rounded-[var(--radius-card)] bg-white">
            <Skeleton className="aspect-[4/3] rounded-none" />
            <div className="space-y-2 p-5">
              <Skeleton className="h-3 w-1/3" />
              <Skeleton className="h-5 w-2/3" />
              <Skeleton className="h-4 w-full" />
            </div>
          </div>
        ))}
      </div>
    </Container>
  );
}
