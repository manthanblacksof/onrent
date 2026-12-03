import { Suspense } from "react"
import Link from "next/link"
import { LogIn } from "lucide-react"
import { AccountMenu } from "@/components/account-menu"
import { NotificationBell } from "@/components/broker/inquiries"
import { buttonVariants } from "@/components/ui/button"
import type { Inquiry, Paged } from "@/lib/catalog"
import { authed, getMe } from "@/lib/server"

// Header account controls. Reads the session cookie, so it streams in behind Suspense and the rest of the page stays static.
export function SessionArea() {
  return (
    <Suspense fallback={<div className="size-9" />}>
      <Account />
    </Suspense>
  )
}

async function Account() {
  const me = await getMe()
  if (!me)
    return (
      <Link href="/broker/login" className={buttonVariants({ variant: "outline" })}>
        <LogIn /> Login as broker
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
