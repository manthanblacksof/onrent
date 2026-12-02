import Link from "next/link"
import { Building2, Heart } from "lucide-react"
import { SessionArea } from "@/components/session-area"
import { buttonVariants } from "@/components/ui/button"

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
      <span className="grid size-8 place-items-center rounded-lg bg-primary text-primary-foreground">
        <Building2 className="size-4" />
      </span>
      OnRent
    </Link>
  )
}

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4">
        <Logo />
        <nav className="flex items-center gap-1">
          <Link href="/properties" className={buttonVariants({ variant: "ghost", className: "hidden sm:inline-flex" })}>
            Browse
          </Link>
          <Link href="/shortlist" className={buttonVariants({ variant: "ghost" })}>
            <Heart /> <span className="hidden sm:inline">Shortlist</span>
          </Link>
          <Link href="/broker" className={buttonVariants({ className: "mr-1 ml-1 hidden sm:inline-flex" })}>
            List property
          </Link>
          <SessionArea />
        </nav>
      </div>
    </header>
  )
}
