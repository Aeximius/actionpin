import { Skeleton } from "@workspace/ui/components/skeleton"

export function PageHeaderSkeleton({
  showAction = true,
}: {
  showAction?: boolean
}) {
  return (
    <header className="flex flex-col gap-4 pb-5 md:flex-row md:items-end md:justify-between">
      <div className="space-y-3">
        <Skeleton className="h-9 w-64 rounded-xl" />
        <Skeleton className="h-4 w-full max-w-3xl" />
        <Skeleton className="h-4 w-2/3 max-w-2xl" />
      </div>
      {showAction ? <Skeleton className="h-10 w-36 rounded-full" /> : null}
    </header>
  )
}

export function MetricTilesSkeleton({ count = 4 }: { count?: number }) {
  return (
    <section className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          className="rounded-2xl border border-border/70 bg-card/90 p-4 shadow-sm backdrop-blur"
        >
          <div className="flex items-center justify-between">
            <Skeleton className="h-3 w-20 rounded-full" />
            <Skeleton className="h-9 w-9 rounded-xl" />
          </div>
          <Skeleton className="mt-4 h-8 w-20 rounded-xl" />
          <Skeleton className="mt-2 h-4 w-28" />
        </div>
      ))}
    </section>
  )
}

export function DataTableSkeleton({
  columns = 4,
  rows = 6,
  showPagination = true,
}: {
  columns?: number
  rows?: number
  showPagination?: boolean
}) {
  return (
    <div className="overflow-hidden rounded-md border bg-card text-card-foreground">
      <div className="border-b">
        <div
          className="grid gap-4 px-4 py-4"
          style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
        >
          {Array.from({ length: columns }).map((_, index) => (
            <Skeleton key={index} className="h-3 w-16 rounded-full" />
          ))}
        </div>
      </div>
      <div className="divide-y">
        {Array.from({ length: rows }).map((_, rowIndex) => (
          <div
            key={rowIndex}
            className="grid gap-4 px-4 py-4"
            style={{
              gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
            }}
          >
            {Array.from({ length: columns }).map((_, columnIndex) => (
              <Skeleton
                key={columnIndex}
                className={`h-4 rounded-full ${
                  columnIndex === 0 ? "w-4/5" : "w-3/5"
                }`}
              />
            ))}
          </div>
        ))}
      </div>
      {showPagination ? (
        <div className="flex flex-col gap-3 border-t px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <Skeleton className="h-8 w-40 rounded-full" />
          <div className="flex items-center gap-3">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-8 w-24 rounded-full" />
            <Skeleton className="h-8 w-20 rounded-full" />
          </div>
        </div>
      ) : null}
    </div>
  )
}

export function DashboardContentSkeleton() {
  return (
    <>
      <PageHeaderSkeleton />
      <MetricTilesSkeleton />
      <section className="mt-5 grid gap-5 xl:grid-cols-[1.2fr_0.8fr]">
        <DataTableSkeleton columns={3} rows={5} showPagination={false} />
        <div className="rounded-md border border-border bg-card p-4">
          <Skeleton className="h-3 w-28 rounded-full" />
          <div className="mt-4 space-y-4">
            {Array.from({ length: 5 }).map((_, index) => (
              <div key={index} className="space-y-2 py-1">
                <Skeleton className="h-4 w-5/6" />
                <Skeleton className="h-3 w-1/3" />
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  )
}

export function SignInCardSkeleton() {
  return (
    <div className="w-full max-w-md rounded-3xl border border-border/70 bg-card px-6 py-6 shadow-sm sm:px-7 sm:py-7">
      <Skeleton className="h-9 w-40 rounded-xl" />
      <Skeleton className="mt-8 h-10 w-40 rounded-2xl" />
      <Skeleton className="mt-3 h-4 w-full" />
      <Skeleton className="mt-2 h-4 w-5/6" />
      <div className="mt-8 grid gap-3">
        <Skeleton className="h-11 rounded-xl" />
        <Skeleton className="h-11 rounded-xl" />
      </div>
      <div className="my-6 flex items-center gap-3">
        <Skeleton className="h-px flex-1" />
        <Skeleton className="h-3 w-20 rounded-full" />
        <Skeleton className="h-px flex-1" />
      </div>
      <div className="grid gap-3">
        <Skeleton className="h-4 w-20 rounded-full" />
        <Skeleton className="h-11 rounded-xl" />
        <Skeleton className="h-11 rounded-xl" />
      </div>
    </div>
  )
}
