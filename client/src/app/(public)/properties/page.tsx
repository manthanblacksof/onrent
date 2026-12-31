import { Suspense } from "react"
import Link from "next/link"
import { ChevronLeft, ChevronRight, SearchX } from "lucide-react"
import { CurrentLocation } from "@/components/current-location"
import { FilterBar } from "@/components/filter-bar"
import { NearbyResults, RememberArea } from "@/components/nearby-results"
import { PropertyCard } from "@/components/property-card"
import { PropertyGridSkeleton, RESULTS_GRID, ResultsSkeleton } from "@/components/skeletons"
import { buttonVariants } from "@/components/ui/button"
import { placeName } from "@/lib/geo"
import { getCities, searchProperties } from "@/lib/server"
import { cn } from "@/lib/utils"

const PAGE_SIZE = 12 // divides into 2, 3 and 4 columns

type SP = Record<string, string | string[] | undefined>
const one = (v: SP[string]) => (Array.isArray(v) ? v[0] : v) ?? ""
const many = (v: SP[string]) => (Array.isArray(v) ? v : v ? [v] : [])

export default function PropertiesPage(props: PageProps<"/properties">) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <h1 className="text-2xl font-semibold tracking-tight">Browse properties</h1>
      <Suspense fallback={<ResultsSkeleton />}>
        <Results searchParams={props.searchParams} />
      </Suspense>
    </div>
  )
}

// URL params are the API params; only known keys are forwarded, the API validates values.
const KEYS = ["q", "category", "state", "city", "type", "bhk", "furnishing", "postedBy", "min", "max", "amenity", "sort", "page", "bbox"]
function toQuery(sp: SP) {
  const u = new URLSearchParams({ pageSize: String(PAGE_SIZE) })
  for (const k of KEYS) many(sp[k]).filter(Boolean).forEach((v) => u.append(k, v))
  return u.toString()
}

async function Results({ searchParams }: Pick<PageProps<"/properties">, "searchParams">) {
  const sp = await searchParams
  const query = toQuery(sp)
  const search = searchProperties(query) // started here, so it doesn't wait for the cities
  search.catch(() => {}) // List awaits it and reports the error
  const cities = await getCities()
  return (
    <div className="mt-6 space-y-6">
      {/* key: fresh defaults whenever the URL changes (Clear, header links) */}
      <FilterBar key={JSON.stringify(sp)} sp={Object.fromEntries(Object.entries(sp).map(([k, v]) => [k, many(v)]))} cities={cities} />
      {/* key: a new search shows the skeleton at once, under a filter bar that already has the new values */}
      <Suspense key={query} fallback={<PropertyGridSkeleton count={PAGE_SIZE} />}>
        <List sp={sp} query={query} search={search} />
      </Suspense>
    </div>
  )
}

async function List({ sp, query, search }: { sp: SP; query: string; search: ReturnType<typeof searchProperties> }) {
  const { items, total, page, pages } = await search
  const pageHref = (n: number) => {
    const u = new URLSearchParams()
    for (const [k, v] of Object.entries(sp)) if (k !== "page") many(v).forEach((x) => u.append(k, x))
    if (n > 1) u.set("page", String(n))
    return `/properties${u.size ? `?${u}` : ""}`
  }
  // the searched area, for "nearby" suggestions when nothing matches
  const city = one(sp.city)
  const words = placeName(one(sp.q))
  const place = words.toLowerCase().includes(city.toLowerCase()) ? words : `${words} ${city}`.trim()
  const otherFilters = new URLSearchParams(query)
  for (const k of ["q", "state", "city", "page", "pageSize"]) otherFilters.delete(k)

  return (
    <section>
        {place && <RememberArea place={place} />}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground">
            {total > 0 && (
              <>
                Showing {(page - 1) * PAGE_SIZE + 1}–{(page - 1) * PAGE_SIZE + items.length} of {total} properties{one(sp.bbox) && " near you"}{" "}
                {!one(sp.bbox) && <CurrentLocation lead="· See what’s" />}
              </>
            )}
          </p>
        </div>
        {items.length ? (
          <div className={RESULTS_GRID}>
            {items.map((p) => (
              <PropertyCard key={p.id} p={p} />
            ))}
          </div>
        ) : (
          <>
          <div className="surface flex flex-col items-center gap-3 p-12 text-center">
            <SearchX className="size-8 text-muted-foreground" />
            <p className="font-medium">No properties match these filters</p>
            <Link href="/properties" className={buttonVariants({ variant: "outline" })}>Clear filters</Link>
          </div>
          {place && !one(sp.bbox) && <NearbyResults key={query} place={place} filters={otherFilters.toString()} />}
          </>
        )}

        {pages > 1 && (
          <nav aria-label="Pagination" className="mt-10 flex items-center justify-center gap-1">
            <PageLink href={pageHref(page - 1)} disabled={page === 1} label="Previous page">
              <ChevronLeft />
            </PageLink>
            {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
              <Link
                key={n}
                href={pageHref(n)}
                aria-current={n === page ? "page" : undefined}
                className={buttonVariants({ variant: n === page ? "default" : "ghost", size: "icon" })}
              >
                {n}
              </Link>
            ))}
            <PageLink href={pageHref(page + 1)} disabled={page === pages} label="Next page">
              <ChevronRight />
            </PageLink>
          </nav>
        )}
    </section>
  )
}

function PageLink({ href, disabled, label, children }: { href: string; disabled: boolean; label: string; children: React.ReactNode }) {
  const cls = buttonVariants({ variant: "ghost", size: "icon", className: cn(disabled && "pointer-events-none opacity-40") })
  return disabled ? (
    <span aria-disabled className={cls}>{children}</span>
  ) : (
    <Link href={href} aria-label={label} className={cls}>{children}</Link>
  )
}
