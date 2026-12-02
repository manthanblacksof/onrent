import { Suspense } from "react"
import Form from "next/form"
import Link from "next/link"
import { ChevronLeft, ChevronRight, LayoutGrid, Map as MapIcon, SearchX } from "lucide-react"
import { Choice } from "@/components/choice"
import { CurrentLocation } from "@/components/current-location"
import { PropertyMap } from "@/components/map"
import { PropertyCard } from "@/components/property-card"
import { StateCityPicker } from "@/components/state-city-picker"
import { Button, buttonVariants } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { AMENITIES, CATEGORIES, FURNISHING, PROPERTY_TYPES } from "@/lib/catalog"
import { getCities, searchProperties } from "@/lib/server"
import { cn } from "@/lib/utils"

const PAGE_SIZE = 6
const MAP_SIZE = 50 // ponytail: map shows the first 50 matches; "Search this area" narrows it. Cluster markers if that's not enough
const SORTS = [
  { value: "newest", label: "Newest first" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "popular", label: "Most viewed" },
]

type SP = Record<string, string | string[] | undefined>
const one = (v: SP[string]) => (Array.isArray(v) ? v[0] : v) ?? ""
const many = (v: SP[string]) => (Array.isArray(v) ? v : v ? [v] : [])

export default function PropertiesPage(props: PageProps<"/properties">) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <h1 className="text-2xl font-semibold tracking-tight">Browse properties</h1>
      <Suspense fallback={<p className="mt-6 text-muted-foreground">Loading properties…</p>}>
        <Results searchParams={props.searchParams} />
      </Suspense>
    </div>
  )
}

// URL params are the API params; only known keys are forwarded, the API validates values.
const KEYS = ["q", "category", "state", "city", "type", "bhk", "furnishing", "min", "max", "amenity", "sort", "page", "bbox"]
function toQuery(sp: SP, map: boolean) {
  const u = new URLSearchParams({ pageSize: String(map ? MAP_SIZE : PAGE_SIZE) })
  for (const k of KEYS) if (!(map && k === "page")) many(sp[k]).filter(Boolean).forEach((v) => u.append(k, v))
  return u.toString()
}

async function Results({ searchParams }: Pick<PageProps<"/properties">, "searchParams">) {
  const sp = await searchParams
  const map = one(sp.view) === "map"
  const query = toQuery(sp, map)
  const [{ items, total, page, pages }, cities] = await Promise.all([searchProperties(query), getCities()])
  const viewHref = (v: "list" | "map") => {
    const u = new URLSearchParams()
    for (const [k, val] of Object.entries(sp)) if (k !== "view" && k !== "page") many(val).forEach((x) => u.append(k, x))
    if (v === "map") u.set("view", "map")
    return `/properties${u.size ? `?${u}` : ""}`
  }

  const pageHref = (n: number) => {
    const u = new URLSearchParams()
    for (const [k, v] of Object.entries(sp)) if (k !== "page") many(v).forEach((x) => u.append(k, x))
    if (n > 1) u.set("page", String(n))
    return `/properties${u.size ? `?${u}` : ""}`
  }

  return (
    <div className="mt-6 grid gap-8 lg:grid-cols-[260px_1fr]">
      <aside className="lg:sticky lg:top-24 lg:self-start">
        {/* key resets defaultValues when the URL changes */}
        <Form action="/properties" key={JSON.stringify(sp)} className="surface space-y-5 p-5">
          {map && <input type="hidden" name="view" value="map" />}
          <Field label="Search" htmlFor="q">
            <Input id="q" name="q" defaultValue={one(sp.q)} placeholder="Locality or keyword…" />
          </Field>
          <Field label="Looking to" htmlFor="category">
            <Choice any id="category" name="category" defaultValue={one(sp.category)} items={CATEGORIES} />
          </Field>
          <div className="space-y-2">
            <Label>Location</Label>
            <StateCityPicker cities={cities} defaultState={one(sp.state)} defaultCity={one(sp.city)} className="sm:grid-cols-1" />
          </div>
          <Field label="Property type" htmlFor="type">
            <Choice any id="type" name="type" defaultValue={one(sp.type)} items={PROPERTY_TYPES} />
          </Field>
          <Field label="Budget (₹)" htmlFor="min">
            <div className="flex gap-2">
              <Input id="min" name="min" type="number" min={0} defaultValue={one(sp.min)} placeholder="Min" />
              <Input name="max" type="number" min={0} defaultValue={one(sp.max)} placeholder="Max" aria-label="Max budget" />
            </div>
          </Field>
          <Field label="BHK" htmlFor="bhk">
            <Choice any id="bhk" name="bhk" defaultValue={one(sp.bhk)} items={["1", "2", "3", "4"].map((n) => ({ value: n, label: n === "4" ? "4+ BHK" : `${n} BHK` }))} />
          </Field>
          <Field label="Furnishing" htmlFor="furnishing">
            <Choice any id="furnishing" name="furnishing" defaultValue={one(sp.furnishing)} items={FURNISHING} />
          </Field>
          <fieldset className="space-y-2">
            <legend className="mb-2 text-sm font-medium">Amenities</legend>
            {AMENITIES.map((a) => (
              <Label key={a} className="font-normal">
                <Checkbox name="amenity" value={a} defaultChecked={many(sp.amenity).includes(a)} />
                {a}
              </Label>
            ))}
          </fieldset>
          <Field label="Sort by" htmlFor="sort">
            <Choice id="sort" name="sort" defaultValue={one(sp.sort) || "newest"} items={SORTS} />
          </Field>
          <div className="flex gap-2">
            <Button type="submit" className="flex-1">Apply filters</Button>
            <Link href="/properties" className={buttonVariants({ variant: "outline" })}>Clear</Link>
          </div>
        </Form>
      </aside>

      <section>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground">
            {total > 0 &&
              (map ? (
                <>Showing {items.length} of {total} properties on the map{one(sp.bbox) && " in this area"}</>
              ) : (
                <>
                  Showing {(page - 1) * PAGE_SIZE + 1}–{(page - 1) * PAGE_SIZE + items.length} of {total} properties <CurrentLocation lead="· See what’s" />
                </>
              ))}
          </p>
          <div className="flex rounded-lg border p-0.5" role="group" aria-label="View">
            <Link href={viewHref("list")} aria-current={!map ? "page" : undefined} className={buttonVariants({ variant: map ? "ghost" : "secondary", size: "sm" })}>
              <LayoutGrid /> List
            </Link>
            <Link href={viewHref("map")} aria-current={map ? "page" : undefined} className={buttonVariants({ variant: map ? "secondary" : "ghost", size: "sm" })}>
              <MapIcon /> Map
            </Link>
          </div>
        </div>
        {map ? (
          // key: remount per query so the map refits to the new results
          <PropertyMap key={query} items={items} bbox={one(sp.bbox) || undefined} baseQuery={query} />
        ) : items.length ? (
          <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
            {items.map((p) => (
              <PropertyCard key={p.id} p={p} />
            ))}
          </div>
        ) : (
          <div className="surface flex flex-col items-center gap-3 p-12 text-center">
            <SearchX className="size-8 text-muted-foreground" />
            <p className="font-medium">No properties match these filters</p>
            <Link href="/properties" className={buttonVariants({ variant: "outline" })}>Clear filters</Link>
          </div>
        )}

        {!map && pages > 1 && (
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
    </div>
  )
}

function Field({ label, htmlFor, children }: { label: string; htmlFor: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
    </div>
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
