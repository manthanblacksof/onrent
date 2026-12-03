import Link from "next/link"
import { ExternalLink } from "lucide-react"
import { BrokerNav } from "@/components/broker/broker-nav"
import { MobileMenu } from "@/components/mobile-menu"
import { SessionArea } from "@/components/session-area"
import { Logo, menuItem } from "@/components/site-header"

// Sidebar + top bar shared by the broker dashboard and the admin area.
export function DashboardShell({ area, children }: { area: "broker" | "admin"; children: React.ReactNode }) {
  return (
    <div className="flex min-h-svh bg-muted/30">
      <aside className="sticky top-0 hidden h-svh w-60 shrink-0 flex-col gap-6 border-r bg-background p-4 md:flex">
        <Logo />
        <BrokerNav area={area} />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b bg-background/80 px-4 backdrop-blur">
          <MobileMenu className="md:hidden">
            <Logo />
            <BrokerNav area={area} />
            <Link href="/" className={menuItem}>
              <ExternalLink /> View site
            </Link>
          </MobileMenu>
          <div className="ml-auto flex items-center gap-2">
            <Link href="/" className="hidden items-center gap-1 text-sm text-muted-foreground hover:text-foreground sm:flex">
              View site <ExternalLink className="size-3.5" />
            </Link>
            <SessionArea />
          </div>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  )
}
