import Image from "next/image"
import Link from "next/link"
import { Heart, Search } from "lucide-react"
import { VisitorRegion } from "@/components/current-location"
import { MobileMenu } from "@/components/mobile-menu"
import { MobileAccountLink, SessionArea } from "@/components/session-area"
import { buttonVariants } from "@/components/ui/button"

export function Logo() {
  return (
    <Link href="/" className="flex items-center" aria-label="OnRent home">
      <Image src="/logo.png" alt="OnRent" width={776} height={192} priority className="h-5 w-auto sm:h-6" />
    </Link>
  )
}

export const menuItem = "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground [&_svg]:size-4"

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-4">
        <div className="min-w-0">
          <Logo />
          <VisitorRegion className="mt-0.5 max-w-40 truncate text-[11px] leading-tight text-muted-foreground sm:max-w-72" />
        </div>
        <nav className="flex shrink-0 items-center gap-1">
          <Link href="/properties" className={buttonVariants({ variant: "ghost", className: "hidden sm:inline-flex" })}>
            Browse
          </Link>
          <Link href="/favorites" className={buttonVariants({ variant: "ghost", className: "hidden sm:inline-flex" })}>
            <Heart /> Favorites
          </Link>
          <SessionArea />
          <MobileMenu side="right" className="sm:hidden">
            <Logo />
            <nav className="grid gap-1">
              <Link href="/properties" className={menuItem}>
                <Search /> Browse properties
              </Link>
              <Link href="/favorites" className={menuItem}>
                <Heart /> Favorites
              </Link>
              <MobileAccountLink className={menuItem} />
            </nav>
          </MobileMenu>
        </nav>
      </div>
    </header>
  )
}
