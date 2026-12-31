import { Suspense } from "react"
import { Skeleton } from "@/components/ui/skeleton"

// Loading shapes for every page. Each repeats the grid classes of the real thing, so nothing jumps when data arrives.

const times = (n: number) => Array.from({ length: n }, (_, i) => i)

function Loading({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <div role="status" className={className}>
      <span className="sr-only">Loading…</span>
      {children}
    </div>
  )
}

/** Suspense that shows its skeleton again when the URL's search params change (filter, page), not only on first load. */
export function ParamsSuspense(props: { searchParams: Promise<unknown>; fallback: React.ReactNode; children: React.ReactNode }) {
  return (
    <Suspense fallback={props.fallback}>
      <Keyed {...props} />
    </Suspense>
  )
}
async function Keyed({ searchParams, fallback, children }: React.ComponentProps<typeof ParamsSuspense>) {
  return (
    <Suspense key={JSON.stringify(await searchParams)} fallback={fallback}>
      {children}
    </Suspense>
  )
}

// ---- Public pages ----
export const RESULTS_GRID = "grid grid-cols-3 gap-x-2 gap-y-5 sm:gap-x-5 sm:gap-y-8 lg:grid-cols-4"
export const CARDS_GRID = "grid gap-6 sm:grid-cols-2 lg:grid-cols-4"

function PropertyCardSkeleton() {
  return (
    <div className="@container overflow-hidden rounded-md bg-card ring-1 ring-foreground/10">
      <Skeleton className="aspect-[4/3] rounded-none" />
      <div className="space-y-3 p-3 sm:p-4 @max-[11rem]:space-y-2 @max-[11rem]:p-2">
        <Skeleton className="h-5 w-1/2 @max-[11rem]:h-3.5" />
        <Skeleton className="h-4 w-5/6 @max-[11rem]:h-3" />
        <Skeleton className="h-3.5 w-2/3 @max-[11rem]:h-2.5" />
        <Skeleton className="mt-6 h-8 w-full @max-[11rem]:hidden" />
      </div>
    </div>
  )
}

export function PropertyGridSkeleton({ count = 8, className = RESULTS_GRID }: { count?: number; className?: string }) {
  return (
    <Loading className={className}>
      {times(count).map((i) => (
        <PropertyCardSkeleton key={i} />
      ))}
    </Loading>
  )
}

export function ResultsSkeleton() {
  return (
    <div className="mt-6 space-y-6">
      <div className="flex gap-2 overflow-hidden py-1">
        {times(8).map((i) => (
          <Skeleton key={i} className="h-8 w-36 shrink-0" />
        ))}
      </div>
      <Skeleton className="h-4 w-48" />
      <PropertyGridSkeleton count={12} />
    </div>
  )
}

export function PropertyDetailSkeleton() {
  return (
    <Loading className="mx-auto max-w-7xl px-4 py-8">
      <div className="flex h-72 gap-2 sm:h-[440px]">
        <Skeleton className="h-full flex-1 rounded-xl" />
        <Skeleton className="hidden h-full flex-1 rounded-xl sm:block" />
      </div>
      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="min-w-0 space-y-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row">
            <div className="flex-1 space-y-3">
              <Skeleton className="h-5 w-32" />
              <Skeleton className="h-9 w-full max-w-md" />
              <Skeleton className="h-4 w-48" />
            </div>
            <Skeleton className="h-9 w-36" />
          </div>
          <div className="surface grid grid-cols-2 gap-6 p-6 sm:grid-cols-4">
            {times(7).map((i) => (
              <Skeleton key={i} className="h-10" />
            ))}
          </div>
          <div className="space-y-3">
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-4" />
            <Skeleton className="h-4 w-4/5" />
          </div>
        </div>
        <div className="surface h-fit space-y-4 p-6">
          <PersonSkeleton />
          {times(3).map((i) => (
            <Skeleton key={i} className="h-8" />
          ))}
          <Skeleton className="h-20" />
          <Skeleton className="h-8" />
        </div>
      </div>
    </Loading>
  )
}

export function ProfileSkeleton() {
  return (
    <Loading className="mx-auto max-w-7xl px-4 py-12">
      <div className="surface flex flex-col items-center gap-6 p-6 sm:flex-row sm:p-8">
        <Skeleton className="size-28 shrink-0 rounded-full" />
        <div className="flex w-full flex-1 flex-col items-center gap-3 sm:items-start">
          <Skeleton className="h-7 w-48" />
          <Skeleton className="h-4 w-32" />
          <Skeleton className="mt-2 h-10 w-56" />
        </div>
        <Skeleton className="h-9 w-32" />
      </div>
      <Skeleton className="mt-12 mb-4 h-8 w-56" />
      <TilesSkeleton />
      <Skeleton className="mt-12 mb-6 h-8 w-48" />
      <PropertyGridSkeleton count={4} className={CARDS_GRID} />
    </Loading>
  )
}

function PersonSkeleton() {
  return (
    <div className="flex items-center gap-3">
      <Skeleton className="size-10 shrink-0 rounded-full" />
      <div className="flex-1 space-y-2">
        <Skeleton className="h-4 w-2/3 max-w-40" />
        <Skeleton className="h-3 w-1/2 max-w-28" />
      </div>
    </div>
  )
}

// ---- Dashboards ----
/** CategoryBreakdown */
function TilesSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {times(5).map((i) => (
        <div key={i} className="space-y-3 rounded-lg border bg-background p-3">
          <Skeleton className="h-8 w-3/4" />
          <Skeleton className="h-7 w-10" />
          <Skeleton className="h-1.5" />
        </div>
      ))}
    </div>
  )
}

function StatSkeleton() {
  return (
    <div className="surface space-y-3 p-4">
      <Skeleton className="h-4 w-2/3" />
      <Skeleton className="h-8 w-12" />
    </div>
  )
}

export function AdminOverviewSkeleton() {
  return (
    <Loading className="space-y-4">
      <div className="grid grid-cols-2 gap-2 sm:gap-4 lg:grid-cols-4">
        {times(4).map((i) => (
          <StatSkeleton key={i} />
        ))}
      </div>
      <TilesSkeleton />
    </Loading>
  )
}

export function BrokerOverviewSkeleton() {
  return (
    <Loading className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <Skeleton className="h-8 w-64 max-w-full" />
          <Skeleton className="h-4 w-52" />
        </div>
        <Skeleton className="h-9 w-32" />
      </div>
      <div className="grid gap-4 lg:grid-cols-[220px_1fr]">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-1">
          <StatSkeleton />
          <StatSkeleton />
        </div>
        <div className="surface space-y-4 p-4">
          <Skeleton className="h-5 w-32" />
          <TilesSkeleton />
        </div>
      </div>
      <div className="surface space-y-4 p-4">
        <Skeleton className="h-5 w-36" />
        <div className="grid gap-6 sm:grid-cols-2">
          {times(4).map((i) => (
            <PersonSkeleton key={i} />
          ))}
        </div>
      </div>
    </Loading>
  )
}

/** A heading or search row, then table rows: one block per row on phones, extra columns from lg like the real tables. */
export function TableSkeleton({ rows = 8, photo }: { rows?: number; photo?: boolean }) {
  return (
    <Loading className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Skeleton className="h-8 w-full max-w-xs" />
        <Skeleton className="hidden h-4 w-24 sm:block" />
      </div>
      <div className="surface divide-y overflow-hidden">
        {times(rows).map((i) => (
          <div key={i} className="flex items-center gap-4 p-4">
            {photo && <Skeleton className="h-[42px] w-14 shrink-0" />}
            <div className="min-w-0 flex-1 space-y-2">
              <Skeleton className="h-4 w-3/4 max-w-56" />
              <Skeleton className="h-3 w-1/2 max-w-36" />
            </div>
            {times(3).map((c) => (
              <Skeleton key={c} className="hidden h-4 w-20 lg:block" />
            ))}
            <Skeleton className="h-5 w-10 shrink-0 rounded-full" />
          </div>
        ))}
      </div>
    </Loading>
  )
}

export function InquiriesSkeleton() {
  return (
    <Loading className="space-y-3">
      {times(4).map((i) => (
        <div key={i} className="surface space-y-4 p-5">
          <PersonSkeleton />
          <Skeleton className="h-4 w-full max-w-lg" />
          <div className="flex flex-wrap gap-2">
            {times(3).map((b) => (
              <Skeleton key={b} className="h-9 w-28" />
            ))}
          </div>
        </div>
      ))}
    </Loading>
  )
}

/** Cards of labelled inputs: listing form, settings. */
export function FormSkeleton({ heading, cards = 3 }: { heading?: boolean; cards?: number }) {
  return (
    <Loading className="space-y-6">
      {heading && (
        <div className="space-y-2">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-4 w-64 max-w-full" />
        </div>
      )}
      {times(cards).map((i) => (
        <div key={i} className="surface space-y-5 p-4">
          <Skeleton className="h-5 w-32" />
          <div className="grid gap-4 sm:grid-cols-2">
            {times(4).map((f) => (
              <div key={f} className="space-y-2">
                <Skeleton className="h-3.5 w-24" />
                <Skeleton className="h-8" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </Loading>
  )
}

/** DashboardShell while the admin role is being checked: no labels, so it gives nothing away. */
export function ShellSkeleton() {
  return (
    <div className="flex min-h-svh bg-muted/30">
      <div className="hidden w-60 shrink-0 space-y-3 border-r bg-background p-4 md:block">
        <Skeleton className="mb-8 h-6 w-28" />
        {times(3).map((i) => (
          <Skeleton key={i} className="h-9" />
        ))}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex h-14 items-center justify-end border-b bg-background px-4">
          <Skeleton className="size-8 rounded-full" />
        </div>
        <div className="mx-auto max-w-6xl p-4 sm:p-6 lg:p-8">
          <AdminOverviewSkeleton />
        </div>
      </div>
    </div>
  )
}
