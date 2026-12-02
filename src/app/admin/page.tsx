import { Suspense } from "react"
import Link from "next/link"
import { ClipboardCheck } from "lucide-react"
import { ReviewCard, type AdminListing } from "@/components/admin/review-card"
import { Pager } from "@/components/pager"
import type { ListingStatus, Paged } from "@/lib/catalog"
import { authed, requireAdmin } from "@/lib/server"
import { cn } from "@/lib/utils"

const TABS: { value: ListingStatus; label: string }[] = [
  { value: "PENDING", label: "Pending" },
  { value: "ACTIVE", label: "Live" },
  { value: "REJECTED", label: "Rejected" },
  { value: "INACTIVE", label: "Hidden by owner" },
]

export default function ReviewQueuePage({ searchParams }: PageProps<"/admin">) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Review queue</h1>
        <p className="text-muted-foreground">New and edited listings wait here until approved. Oldest first.</p>
      </div>
      <Suspense fallback={<div className="surface h-64 animate-pulse" />}>
        <Queue searchParams={searchParams} />
      </Suspense>
    </div>
  )
}

async function Queue({ searchParams }: Pick<PageProps<"/admin">, "searchParams">) {
  await requireAdmin()
  const sp = await searchParams
  const status = TABS.find((t) => t.value === sp.status)?.value ?? "PENDING"
  const page = Math.max(1, Number(sp.page) || 1)
  const data = await authed<Paged<AdminListing>>(`/admin/listings?status=${status}&page=${page}&pageSize=10`)
  const href = (s: string, n = 1) => `/admin?status=${s}${n > 1 ? `&page=${n}` : ""}`

  return (
    <>
      <nav className="flex flex-wrap gap-1 border-b" aria-label="Listing status">
        {TABS.map((t) => (
          <Link
            key={t.value}
            href={href(t.value)}
            aria-current={t.value === status ? "page" : undefined}
            className={cn(
              "-mb-px border-b-2 px-3 py-2 text-sm font-medium transition",
              t.value === status ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"
            )}
          >
            {t.label}
            {t.value === status && <span className="ml-1.5 text-muted-foreground">{data.total}</span>}
          </Link>
        ))}
      </nav>
      {data.items.length ? (
        <div className="space-y-4">
          {data.items.map((p) => (
            <ReviewCard key={p.id} p={p} />
          ))}
          <Pager page={data.page} pages={data.pages} href={(n) => href(status, n)} />
        </div>
      ) : (
        <div className="surface flex flex-col items-center gap-3 p-12 text-center">
          <ClipboardCheck className="size-8 text-muted-foreground" />
          <p className="font-medium">{status === "PENDING" ? "All caught up" : "Nothing here"}</p>
        </div>
      )}
    </>
  )
}
