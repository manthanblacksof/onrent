import type { Metadata } from "next"
import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { Logo } from "@/components/site-header"
import { buttonVariants } from "@/components/ui/button"

export const metadata: Metadata = { title: "Page not found | OnRent" }

const enter = "motion-safe:animate-in motion-safe:fade-in motion-safe:fill-mode-both motion-safe:duration-700 motion-safe:ease-out"

/** Every unknown URL and notFound() call. Shipped with every page, so: server component, CSS-only motion. */
export default function NotFound() {
  return (
    <div className="flex min-h-svh flex-1 flex-col overflow-hidden">
      <header className="p-6 sm:p-10">
        <Logo />
      </header>
      <main className="flex flex-1 flex-col items-center justify-center px-6 pb-24 text-center">
        {/* 4-0-4, the zero being a swinging estate agent's board. Sized in em, so it scales with the digits. */}
        <div aria-hidden className="flex items-start gap-[0.06em] text-[clamp(7rem,30vw,17rem)] leading-none font-bold select-none">
          <span className={`${enter} motion-safe:slide-in-from-bottom-12`}>4</span>
          <svg viewBox="0 0 120 170" className={`mt-[0.02em] h-[1em] w-auto overflow-visible text-primary ${enter} motion-safe:slide-in-from-top-12 motion-safe:delay-150`}>
            <g className="origin-top [transform-box:fill-box] motion-safe:animate-sway">
              <path d="M60 4 22 50M60 4l38 46" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
              <circle cx="60" cy="5" r="5" fill="currentColor" />
              <rect x="4" y="48" width="112" height="98" rx="12" fill="currentColor" />
              <path d="M60 66 30 92h9v32h42V92h9z" className="fill-background" />
              <path d="M53 124v-17a7 7 0 0 1 14 0v17z" fill="currentColor" />
            </g>
          </svg>
          <span className={`${enter} motion-safe:slide-in-from-bottom-12 motion-safe:delay-75`}>4</span>
        </div>
        <div className={`${enter} motion-safe:slide-in-from-bottom-4 motion-safe:delay-300`}>
          <h1 className="mt-6 text-2xl font-semibold tracking-tight text-balance sm:text-3xl">There&apos;s nothing at this address</h1>
          <p className="mx-auto mt-2 max-w-md text-pretty text-muted-foreground">The page may have moved, or the listing has been taken down. Plenty of other places are still open.</p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link href="/properties" className={buttonVariants({ size: "lg", className: "px-5" })}>
              Browse properties <ArrowRight />
            </Link>
            <Link href="/" className={buttonVariants({ variant: "outline", size: "lg", className: "px-5" })}>
              Go to home page
            </Link>
          </div>
        </div>
      </main>
    </div>
  )
}
