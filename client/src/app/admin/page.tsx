import { Suspense } from "react"
import Form from "next/form"
import { Building2, Inbox, Search, Users } from "lucide-react"
import { UsersTable, type AdminUser } from "@/components/admin/users-table"
import { CategoryBreakdown } from "@/components/category-breakdown"
import { Pager } from "@/components/pager"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import type { CategoryCounts, Paged } from "@/lib/catalog"
import { authedCached, requireAdmin } from "@/lib/server"

type Stats = { listings: number; byCategory: CategoryCounts; brokers: number; inquiries: number }
type SP = Awaited<PageProps<"/admin">["searchParams"]>

const one = (v: string | string[] | undefined) => (typeof v === "string" ? v.trim() : "")
const pageOf = (v: string | string[] | undefined) => Math.max(1, Number(one(v)) || 1)

/** Same page, one param changed: the brokers and enquiries pagers don't reset each other. */
const hrefWith = (sp: SP, key: string, n: number) => {
  const u = new URLSearchParams()
  for (const k of ["q", "bp"]) if (one(sp[k])) u.set(k, one(sp[k]))
  if (n > 1) u.set(key, String(n))
  else u.delete(key)
  return `/admin${u.size ? `?${u}` : ""}`
}

export default function AdminDashboard({ searchParams }: PageProps<"/admin">) {
  return (
    <div className="space-y-10">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Admin dashboard</h1>
        <p className="text-muted-foreground">Listings and brokers across OnRent.</p>
      </div>
      <Suspense fallback={<div className="surface h-48 animate-pulse" />}>
        <Overview />
      </Suspense>
      <Suspense fallback={<div className="surface h-64 animate-pulse" />}>
        <Brokers searchParams={searchParams} />
      </Suspense>
    </div>
  )
}

async function Overview() {
  await requireAdmin()
  const s = await authedCached<Stats>("/admin/stats")
  const cards = [
    { label: "Total listings", value: s.listings, icon: Building2 },
    { label: "Brokers", value: s.brokers, icon: Users },
    { label: "Customer enquiries", value: s.inquiries, icon: Inbox },
  ]
  return (
    <section className="space-y-4">
      <div className="grid grid-cols-3 gap-2 sm:gap-4">
        {cards.map(({ label, value, icon: Icon }) => (
          <Card key={label}>
            <CardContent className="space-y-3">
              <div className="flex items-start justify-between gap-1 text-xs text-muted-foreground sm:text-sm">
                {label} <Icon className="hidden size-4 shrink-0 sm:block" />
              </div>
              <p className="text-2xl font-semibold tabular-nums sm:text-3xl">{value.toLocaleString("en-IN")}</p>
            </CardContent>
          </Card>
        ))}
      </div>
      <CategoryBreakdown counts={s.byCategory} />
    </section>
  )
}

async function Brokers({ searchParams }: Pick<PageProps<"/admin">, "searchParams">) {
  const me = await requireAdmin()
  const sp = await searchParams
  const q = one(sp.q)
  const data = await authedCached<Paged<AdminUser>>(`/admin/users?${new URLSearchParams({ ...(q && { q }), page: String(pageOf(sp.bp)), pageSize: "10" })}`)
  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Brokers</h2>
          <p className="text-sm text-muted-foreground">Verified brokers get the blue tick and can post listings. Blocking signs a broker out and hides all their listings.</p>
        </div>
        <Form action="/admin" className="relative w-full max-w-xs">
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input name="q" defaultValue={q} placeholder="Search name or email" className="pl-9" aria-label="Search brokers" />
        </Form>
      </div>
      <UsersTable users={data.items} meId={me.id} />
      <Pager page={data.page} pages={data.pages} href={(n) => hrefWith(sp, "bp", n)} />
    </section>
  )
}
