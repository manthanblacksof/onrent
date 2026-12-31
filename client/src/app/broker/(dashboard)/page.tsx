import { Suspense } from "react"
import Link from "next/link"
import { Building2, Inbox, Plus } from "lucide-react"
import { ListingsTable } from "@/components/broker/listings-table"
import { VerifyTag } from "@/components/broker/verify-email"
import { CategoryBreakdown } from "@/components/category-breakdown"
import { Pager } from "@/components/pager"
import { BrokerOverviewSkeleton, ParamsSuspense, TableSkeleton } from "@/components/skeletons"
import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { userLabel, type CategoryCounts, type Inquiry, type Paged, type Property } from "@/lib/catalog"
import { authedCached, getMe } from "@/lib/server"

type Stats = {
  activeListings: number
  byCategory: CategoryCounts
  inquiries: number
  recentInquiries: Inquiry[]
}

const PAGE_SIZE = 8

export default function BrokerOverview({ searchParams }: PageProps<"/broker">) {
  return (
    <div className="space-y-8">
      <Suspense fallback={<BrokerOverviewSkeleton />}>
        <Overview />
      </Suspense>
      <ParamsSuspense searchParams={searchParams} fallback={<TableSkeleton rows={PAGE_SIZE} photo />}>
        <MyListings searchParams={searchParams} />
      </ParamsSuspense>
    </div>
  )
}

const greeting = () => {
  const h = Number(new Intl.DateTimeFormat("en-IN", { hour: "numeric", hourCycle: "h23", timeZone: "Asia/Kolkata" }).format(new Date()))
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening"
}

async function Overview() {
  const [me, s] = await Promise.all([getMe(), authedCached<Stats>("/broker/stats")])
  const owner = me?.accountType === "OWNER"
  const stats = [
    { label: owner ? "Live properties" : "Active listings", value: s.activeListings, icon: Building2 },
    { label: "Enquiries", value: s.inquiries, icon: Inbox },
  ]

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="flex flex-wrap items-center gap-2 text-2xl font-semibold tracking-tight">
            {greeting()}, {me?.name.split(" ")[0]} {me && <Badge variant="secondary">{userLabel(me)}</Badge>} {me && <VerifyTag verified={me.emailVerified} />}
          </h1>
          <p className="text-muted-foreground">{owner ? "Here's how your properties are doing." : "Here's how your listings are doing."}</p>
        </div>
        <Link href="/broker/listings/new" className={buttonVariants({ size: "lg", className: "px-4" })}>
          <Plus /> {owner ? "Add property" : "Add listing"}
        </Link>
      </div>

      <div className="grid gap-4 lg:grid-cols-[220px_1fr]">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-1">
          {stats.map(({ label, value, icon: Icon }) => (
            <Card key={label}>
              <CardContent className="space-y-3">
                <div className="flex items-center justify-between text-sm text-muted-foreground">
                  {label} <Icon className="size-4" />
                </div>
                <p className="text-3xl font-semibold tabular-nums">{value.toLocaleString("en-IN")}</p>
              </CardContent>
            </Card>
          ))}
        </div>
        <Card>
          <CardHeader>
            <CardTitle>{owner ? "Properties by type" : "Listings by type"}</CardTitle>
          </CardHeader>
          <CardContent>
            <CategoryBreakdown counts={s.byCategory} />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent enquiries</CardTitle>
          <CardAction>
            <Link href="/broker/inquiries" className="text-sm font-medium text-primary hover:underline">
              View all
            </Link>
          </CardAction>
        </CardHeader>
        <CardContent className="grid gap-x-6 divide-y sm:grid-cols-2 sm:divide-y-0">
          {s.recentInquiries.length === 0 && <p className="text-sm text-muted-foreground">No enquiries yet.</p>}
          {s.recentInquiries.map((i) => (
            <div key={i.id} className="flex gap-3 py-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-muted text-sm font-medium">{i.name[0]}</span>
              <div className="min-w-0 text-sm">
                <p className="flex items-center gap-2 font-medium">
                  {i.name} {!i.isRead && <span className="size-2 rounded-full bg-primary" aria-label="unread" />}
                </p>
                <p className="truncate text-muted-foreground">{i.property?.title ?? "Your profile"}</p>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  )
}

async function MyListings({ searchParams }: Pick<PageProps<"/broker">, "searchParams">) {
  const page = Math.max(1, Number((await searchParams).page) || 1)
  const [me, data] = await Promise.all([getMe(), authedCached<Paged<Property>>(`/broker/listings?page=${page}&pageSize=${PAGE_SIZE}`)])
  return (
    <section id="listings" className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold">{me?.accountType === "OWNER" ? "My properties" : "My listings"}</h2>
        <p className="text-sm text-muted-foreground">{data.total} in total. Edit, pause or remove your properties.</p>
      </div>
      {/* key: a new page replaces the table's optimistic row state */}
      <ListingsTable key={page} initial={data.items} />
      <Pager page={data.page} pages={data.pages} href={(n) => `/broker${n > 1 ? `?page=${n}` : ""}#listings`} />
    </section>
  )
}
