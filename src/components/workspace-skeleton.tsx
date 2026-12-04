import { Skeleton } from "@/components/ui/skeleton";

export function WorkspaceSkeleton() {
  return (
    <div className="flex min-w-0 flex-1 flex-col">
      <header className="flex h-[72px] items-center justify-between border-b px-7">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="size-9 rounded-full" />
      </header>
      <main className="mx-auto w-full max-w-[1440px] flex-1 space-y-7 px-4 py-7 sm:px-7 sm:py-9">
        <Skeleton className="h-36 w-full" />
        <div className="grid divide-y border-y sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
        </div>
        <Skeleton className="h-80 w-full" />
      </main>
    </div>
  );
}

export function WorkspacePageSkeleton() {
  return (
    <div className="space-y-7">
      <Skeleton className="h-36 w-full" />
      <div className="grid divide-y border-y sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        <Skeleton className="h-28" />
        <Skeleton className="h-28" />
        <Skeleton className="h-28" />
      </div>
      <Skeleton className="h-80 w-full" />
    </div>
  );
}
