"use client"

import { useTransition } from "react"
import Link from "next/link"
import { Bell, Check, ChevronLeft, ChevronRight, Mail, MessageCircle, Phone, Send } from "lucide-react"
import { toast } from "sonner"
import { Button, buttonVariants } from "@/components/ui/button"
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { shareDetails } from "@/lib/actions"
import type { Inquiry, Paged } from "@/lib/catalog"
import { cn } from "@/lib/utils"

// The 4 latest enquiries each get their own accent (left bar + avatar); older ones stay neutral.
const TOP4 = [
  "border-l-sky-500 [&_.avatar]:bg-sky-500 [&_.avatar]:text-white",
  "border-l-violet-500 [&_.avatar]:bg-violet-500 [&_.avatar]:text-white",
  "border-l-amber-500 [&_.avatar]:bg-amber-500 [&_.avatar]:text-white",
  "border-l-rose-500 [&_.avatar]:bg-rose-500 [&_.avatar]:text-white",
]

const fmt = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })

function InquiryItem({ i }: { i: Inquiry }) {
  const [sharing, startShare] = useTransition()
  const onShare = () =>
    startShare(async () => {
      const r = await shareDetails(i.id)
      if (r.ok) toast.success(`Your contact details were emailed to ${i.name.split(" ")[0]}`, { description: i.email })
      else toast.error(r.error)
    })
  const tel = i.phone.replace(/[^\d+]/g, "")
  const size = "lg"
  return (
    <div className="flex gap-3">
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary/10 font-semibold text-primary">{i.name[0]}</span>
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <p className="font-medium">{i.name}</p>
          {!i.isRead && <span className="rounded-full bg-primary px-2 py-0.5 text-xs text-primary-foreground">New</span>}
          <time suppressHydrationWarning className="text-xs text-muted-foreground">{fmt.format(new Date(i.createdAt))}</time>
        </div>
        <p className="text-sm text-muted-foreground">Re: {i.property ? <Link href={`/properties/${i.property.id}`} className="hover:underline">{i.property.title}</Link> : "Your profile"}</p>
        <p className="text-sm">{i.message}</p>
        <p className="flex flex-wrap gap-x-4 gap-y-1 pt-1 text-sm text-muted-foreground">
          <span className="flex items-center gap-1"><Phone className="size-3.5" /> {i.phone}</span>
          <span className="flex min-w-0 items-center gap-1"><Mail className="size-3.5 shrink-0" /> <span className="truncate">{i.email}</span></span>
        </p>
        <div className="flex flex-wrap gap-2 pt-2">
          <a href={`tel:${tel}`} className={buttonVariants({ variant: "outline", size })}>
            <Phone /> Call
          </a>
          <a href={`https://wa.me/${tel.replace("+", "")}`} target="_blank" rel="noreferrer" className={buttonVariants({ variant: "outline", size })}>
            <MessageCircle /> WhatsApp
          </a>
          <Button size={size} variant={i.sharedAt ? "secondary" : "default"} disabled={!!i.sharedAt || sharing} onClick={onShare}>
            {i.sharedAt ? <><Check /> Details sent</> : <><Send /> Email my details</>}
          </Button>
        </div>
      </div>
    </div>
  )
}

// Server-paginated: page links change ?page=, the page component refetches.
export function InquiryList({ data, pageSize }: { data: Paged<Inquiry>; pageSize: number }) {
  const { items, total, page: current, pages } = data
  if (!total) return <p className="text-muted-foreground">No enquiries yet.</p>
  const href = (n: number) => (n > 1 ? `/broker/inquiries?page=${n}` : "/broker/inquiries")

  return (
    <div className="space-y-3">
      {items.map((i) => (
        <div key={i.id} className={cn("surface p-5", !i.isRead && "border-primary/40")}>
          <InquiryItem i={i} />
        </div>
      ))}
      {pages > 1 && (
        <nav aria-label="Pagination" className="flex items-center justify-between pt-3">
          <p className="text-sm text-muted-foreground">
            {(current - 1) * pageSize + 1}–{Math.min(current * pageSize, total)} of {total}
          </p>
          <div className="flex items-center gap-1">
            <PageLink href={href(current - 1)} disabled={current === 1} label="Previous page"><ChevronLeft /></PageLink>
            {Array.from({ length: pages }, (_, n) => n + 1).map((n) => (
              <Link key={n} href={href(n)} aria-current={n === current ? "page" : undefined} className={buttonVariants({ variant: n === current ? "default" : "ghost", size: "icon" })}>
                {n}
              </Link>
            ))}
            <PageLink href={href(current + 1)} disabled={current === pages} label="Next page"><ChevronRight /></PageLink>
          </div>
        </nav>
      )}
    </div>
  )
}

function PageLink({ href, disabled, label, children }: { href: string; disabled: boolean; label: string; children: React.ReactNode }) {
  const cls = buttonVariants({ variant: "ghost", size: "icon", className: cn(disabled && "pointer-events-none opacity-40") })
  return disabled ? <span aria-disabled className={cls}>{children}</span> : <Link href={href} aria-label={label} className={cls}>{children}</Link>
}

export function NotificationBell({ inquiries, unread }: { inquiries: Inquiry[]; unread: number }) {
  return (
    // Stays "New" (green) until the broker emails their details
    <Sheet>
      <SheetTrigger render={<Button variant="ghost" size="icon" className="relative rounded-full" aria-label={`Notifications${unread ? `, ${unread} new` : ""}`} />}>
        <Bell />
        {unread > 0 && (
          <span className="absolute -top-0.5 -right-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-primary px-1 text-[10px] font-semibold text-primary-foreground">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </SheetTrigger>
      <SheetContent className="gap-0 data-[side=right]:w-full data-[side=right]:sm:max-w-md">
        <SheetHeader className="border-b">
          <SheetTitle>Notifications</SheetTitle>
          <SheetDescription>{unread ? `${unread} new enquir${unread === 1 ? "y" : "ies"}` : "You're all caught up"}</SheetDescription>
        </SheetHeader>
        <ul className="flex-1 divide-y overflow-y-auto">
          {inquiries.map((i, n) => (
            <li
              key={i.id}
              className={cn(
                "flex items-start gap-3 border-l-4 border-l-transparent px-4 py-3 text-sm",
                TOP4[n],
                !i.isRead && "bg-primary/5" // unread
              )}
            >
              <span className="avatar grid size-8 shrink-0 place-items-center rounded-full bg-primary/10 text-xs font-semibold text-primary">{i.name[0]}</span>
              <div className="min-w-0 flex-1">
                <p>
                  <span className="font-medium">{i.name}</span> tried to contact you
                  {!i.isRead && <span className="ml-2 rounded-full bg-primary px-1.5 py-0.5 text-[10px] font-semibold text-primary-foreground">New</span>}
                </p>
                <a href={`tel:${i.phone.replace(/[^\d+]/g, "")}`} className="font-medium text-primary hover:underline">
                  {i.phone}
                </a>
              </div>
              <time suppressHydrationWarning className="shrink-0 text-xs text-muted-foreground">{fmt.format(new Date(i.createdAt))}</time>
            </li>
          ))}
        </ul>
        <SheetFooter className="border-t">
          <SheetClose render={<Link href="/broker/inquiries" className={buttonVariants({ variant: "outline" })} />}>View all enquiries</SheetClose>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
