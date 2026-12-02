"use client"

import { Suspense } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Building2, ClipboardCheck, Inbox, LayoutDashboard, Plus, Settings, Users } from "lucide-react"
import { cn } from "@/lib/utils"

const AREAS = {
  broker: [
  { href: "/broker", label: "Overview", icon: LayoutDashboard },
  { href: "/broker/listings", label: "My listings", icon: Building2 },
  { href: "/broker/listings/new", label: "Add listing", icon: Plus },
  { href: "/broker/inquiries", label: "Enquiries", icon: Inbox },
  { href: "/broker/settings", label: "Profile settings", icon: Settings },
  ],
  admin: [
    { href: "/admin", label: "Review queue", icon: ClipboardCheck },
    { href: "/admin/users", label: "Users", icon: Users },
  ],
}
type Area = keyof typeof AREAS

// Pathname is request data on dynamic routes, so the highlighted nav streams in; same links, unhighlighted, until then.
export function BrokerNav({ area = "broker" }: { area?: Area }) {
  return (
    <Suspense fallback={<Links area={area} />}>
      <ActiveLinks area={area} />
    </Suspense>
  )
}

function ActiveLinks({ area }: { area: Area }) {
  const path = usePathname()
  // longest matching prefix wins, so /listings/new doesn't also light up /listings
  return <Links area={area} active={AREAS[area].filter((l) => path === l.href || path.startsWith(l.href + "/")).at(-1)?.href} />
}

function Links({ area, active }: { area: Area; active?: string }) {
  return (
    <nav className="grid gap-1">
      {AREAS[area].map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          className={cn(
            "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition",
            active === href ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground"
          )}
        >
          <Icon className="size-4" /> {label}
        </Link>
      ))}
    </nav>
  )
}
