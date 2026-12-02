import { Suspense } from "react"
import Link from "next/link"
import { Building2, Clock, Eye, Inbox, Plus } from "lucide-react"
import { StatusBadge } from "@/components/broker/status-badge"
import { buttonVariants } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import type { Inquiry, ListingStatus } from "@/lib/catalog"
import { authed, getMe } from "@/lib/server"

type Stats = {
  activeListings: number
  inReview: number
  totalViews: number
  inquiries: number
  topListings: { id: string; title: string; status: ListingStatus; viewCount: number; inquiryCount: number }[]
  recentInquiries: Inquiry[]
}

export default function BrokerOverview() {
  return (
    <Suspense fallback={<div className="grid grid-cols-2 gap-4 lg:grid-cols-4">{[0, 1, 2, 3].map((i) => <div key={i} className="surface h-28 animate-pulse" />)}</div>}>
      <Overview />
    </Suspense>
  )
}

const greeting = () => {
  const h = Number(new Intl.DateTimeFormat("en-IN", { hour: "numeric", hourCycle: "h23", timeZone: "Asia/Kolkata" }).format(new Date()))
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening"
}

async function Overview() {
  const [me, s] = await Promise.all([getMe(), authed<Stats>("/broker/stats")])
  const stats = [
    { label: "Active listings", value: s.activeListings, icon: Building2 },
    { label: "Total views", value: s.totalViews, icon: Eye },
    { label: "Enquiries", value: s.inquiries, icon: Inbox },
    { label: "In review", value: s.inReview, icon: Clock },
  ]
  const top = s.topListings
  const maxViews = top[0]?.viewCount || 1

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{greeting()}, {me?.name.split(" ")[0]}</h1>
          <p className="text-muted-foreground">Here&apos;s how your listings are doing.</p>
        </div>
        <Link href="/broker/listings/new" className={buttonVariants({ size: "lg", className: "px-4" })}>
          <Plus /> Add listing
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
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

      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>Top listings by views</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {top.length === 0 && <p className="text-sm text-muted-foreground">No listings yet. <Link href="/broker/listings/new" className="text-primary hover:underline">Add your first one</Link>.</p>}
            {top.map((p) => (
              <div key={p.id} className="space-y-1.5">
                <div className="flex items-center justify-between gap-3 text-sm">
                  <Link href={`/broker/listings/${p.id}/edit`} className="truncate font-medium hover:underline">
                    {p.title}
                  </Link>
                  <span className="shrink-0 tabular-nums text-muted-foreground">
                    {p.viewCount.toLocaleString("en-IN")} views · {p.inquiryCount} enq.
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-muted">
                  <div className="h-full rounded-full bg-primary" style={{ width: `${(p.viewCount / maxViews) * 100}%` }} />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle>Recent enquiries</CardTitle>
            <Link href="/broker/inquiries" className="text-sm font-medium text-primary hover:underline">
              View all
            </Link>
          </CardHeader>
          <CardContent className="divide-y">
            {s.recentInquiries.length === 0 && <p className="text-sm text-muted-foreground">No enquiries yet.</p>}
            {s.recentInquiries.map((i) => (
              <div key={i.id} className="flex gap-3 py-3 first:pt-0 last:pb-0">
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-muted text-sm font-medium">
                  {i.name[0]}
                </span>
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

      {s.inReview > 0 && (
        <Card>
          <CardContent className="flex flex-wrap items-center gap-3 text-sm">
            <StatusBadge status="PENDING" />
            Listings in review usually go live within 24 hours.
          </CardContent>
        </Card>
      )}
    </div>
  )
}
