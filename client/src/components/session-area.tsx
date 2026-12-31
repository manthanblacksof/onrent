import { Suspense } from "react"
import Link from "next/link"
import { LayoutDashboard, LogIn } from "lucide-react"
import { AccountMenu } from "@/components/account-menu"
import { NotificationBell } from "@/components/broker/inquiries"
import { buttonVariants } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import type { Inquiry, Paged } from "@/lib/catalog"
import { authed, getMe } from "@/lib/server"

// Header account controls. Reads the session cookie, so it streams in behind Suspense and the rest of the page stays static.
export function SessionArea() {
  return (
    <Suspense fallback={<Skeleton className="m-0.5 size-8 rounded-full" />}>
      <Account />
    </Suspense>
  )
}

async function Account() {
  const me = await getMe()
  if (!me)
    return (
      // on phones the login link lives in the mobile menu instead
      <Link href="/broker/login" className={buttonVariants({ variant: "outline", className: "hidden sm:inline-flex" })}>
        <LogIn /> Login
      </Link>
    )
  const inbox = await authed<Paged<Inquiry> & { unread: number }>("/broker/inquiries?pageSize=10")
  return (
    <>
      <NotificationBell inquiries={inbox.items} unread={inbox.unread} />
      <AccountMenu me={me} />
    </>
  )
}

// The account entry inside the mobile menu: login when signed out, dashboard when signed in.
export function MobileAccountLink({ className }: { className?: string }) {
  return (
    <Suspense>
      <AccountLink className={className} />
    </Suspense>
  )
}

async function AccountLink({ className }: { className?: string }) {
  const me = await getMe()
  return me ? (
    <Link href="/broker" className={className}>
      <LayoutDashboard /> My dashboard
    </Link>
  ) : (
    <Link href="/broker/login" className={className}>
      <LogIn /> Login
    </Link>
  )
}
