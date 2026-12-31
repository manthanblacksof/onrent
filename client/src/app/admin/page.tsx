import { Suspense } from "react"
import Form from "next/form"
import Link from "next/link"
import { BriefcaseBusiness, Building2, House, Inbox, Search } from "lucide-react"
import { UsersTable, type AdminUser } from "@/components/admin/users-table"
import { CategoryBreakdown } from "@/components/category-breakdown"
import { Pager } from "@/components/pager"
import { AdminOverviewSkeleton, ParamsSuspense, TableSkeleton } from "@/components/skeletons"
import { buttonVariants } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { ACCOUNT_TYPES, type CategoryCounts, type Paged } from "@/lib/catalog"
import { authedCached, requireAdmin } from "@/lib/server"

type Stats = { listings: number; byCategory: CategoryCounts; owners: number; brokers: number; inquiries: number }
type SP = Awaited<PageProps<"/admin">["searchParams"]>

const one = (v: string | string[] | undefined) => (typeof v === "string" ? v.trim() : "")
const pageOf = (v: string | string[] | undefined) => Math.max(1, Number(one(v)) || 1)

const typeOf = (sp: SP) => ACCOUNT_TYPES.find((t) => t.value === one(sp.type))?.value // anything else in the URL = everyone

/** The user list with this search, account type and page. */
const usersHref = (q: string, type?: string, page = 1) => {
  const u = new URLSearchParams({ ...(q && { q }), ...(type && { type }), ...(page > 1 && { bp: String(page) }) })
  return `/admin${u.size ? `?${u}` : ""}#users`
}

export default function AdminDashboard({ searchParams }: PageProps<"/admin">) {
  return (
    <div className="space-y-10">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Admin dashboard</h1>
        <p className="text-muted-foreground">Listings, owners and brokers across OnRent.</p>
      </div>
      <Suspense fallback={<AdminOverviewSkeleton />}>
        <Overview />
      </Suspense>
      <ParamsSuspense searchParams={searchParams} fallback={<TableSkeleton />}>
        <UserList searchParams={searchParams} />
      </ParamsSuspense>
    </div>
  )
}

async function Overview() {
  await requireAdmin()
  const s = await authedCached<Stats>("/admin/stats")
  const cards = [
    { label: "Total listings", value: s.listings, icon: Building2 },
    { label: "Owners", value: s.owners, icon: House },
    { label: "Brokers", value: s.brokers, icon: BriefcaseBusiness },
    { label: "Customer enquiries", value: s.inquiries, icon: Inbox },
  ]
  return (
    <section className="space-y-4">
      <div className="grid grid-cols-2 gap-2 sm:gap-4 lg:grid-cols-4">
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

async function UserList({ searchParams }: Pick<PageProps<"/admin">, "searchParams">) {
  const me = await requireAdmin()
  const sp = await searchParams
  const q = one(sp.q)
  const type = typeOf(sp)
  const data = await authedCached<Paged<AdminUser>>(`/admin/users?${new URLSearchParams({ ...(q && { q }), ...(type && { type }), page: String(pageOf(sp.bp)), pageSize: "10" })}`)
  return (
    <section id="users" className="scroll-mt-20 space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Owners and brokers</h2>
          <p className="text-sm text-muted-foreground">Verified users get the blue tick and can post listings. Blocking signs a user out and hides all their listings.</p>
        </div>
        <Form action="/admin" className="relative w-full max-w-xs">
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          {type && <input type="hidden" name="type" value={type} />}
          <Input name="q" defaultValue={q} placeholder="Search name or email" className="pl-9" aria-label="Search users" />
        </Form>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="Filter by account type" className="flex gap-2">
          {[{ value: undefined, label: "All" }, ...ACCOUNT_TYPES.map((t) => ({ value: t.value, label: `${t.label}s` }))].map((t) => (
            <Link
              key={t.label}
              href={usersHref(q, t.value)}
              aria-current={type === t.value ? "page" : undefined}
              className={buttonVariants({ variant: type === t.value ? "default" : "outline", size: "sm" })}
            >
              {t.label}
            </Link>
          ))}
        </nav>
        <p className="text-sm text-muted-foreground">{data.total.toLocaleString("en-IN")} {data.total === 1 ? "user" : "users"}</p>
      </div>
      <UsersTable users={data.items} meId={me.id} />
      <Pager page={data.page} pages={data.pages} href={(n) => usersHref(q, type, n)} />
    </section>
  )
}
