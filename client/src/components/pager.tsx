import Link from "next/link"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

/** Prev / next links for server-paginated lists. `href(n)` builds the URL for page n. */
export function Pager({ page, pages, href }: { page: number; pages: number; href: (n: number) => string }) {
  if (pages <= 1) return null
  const cls = (off: boolean) => buttonVariants({ variant: "outline", size: "sm", className: cn(off && "pointer-events-none opacity-40") })
  return (
    <nav aria-label="Pagination" className="flex items-center justify-end gap-2 pt-2 text-sm text-muted-foreground">
      Page {page} of {pages}
      <Link href={href(page - 1)} aria-disabled={page === 1} tabIndex={page === 1 ? -1 : undefined} className={cls(page === 1)}>
        <ChevronLeft /> Previous
      </Link>
      <Link href={href(page + 1)} aria-disabled={page === pages} tabIndex={page === pages ? -1 : undefined} className={cls(page === pages)}>
        Next <ChevronRight />
      </Link>
    </nav>
  )
}
