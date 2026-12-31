"use client"

import { useLayoutEffect } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ChevronDown, ChevronLeft, ChevronRight, X } from "lucide-react"
import { Choice } from "@/components/choice"
import { StateCityPicker } from "@/components/state-city-picker"
import { Button, buttonVariants } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { useScrollRow } from "@/hooks/use-scroll-row"
import { ACCOUNT_TYPES, AMENITIES, CATEGORIES, FURNISHING, PROPERTY_TYPES, type City } from "@/lib/catalog"
import { cn } from "@/lib/utils"

type SP = Record<string, string[]>

export const SORTS = [
  { value: "newest", label: "Newest first" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "popular", label: "Most viewed" },
]
const BHK = ["1", "2", "3", "4"].map((n) => ({ value: n, label: n === "4" ? "4+ BHK" : `${n} BHK` }))
export const FILTER_KEYS = ["category", "state", "city", "type", "min", "max", "bhk", "furnishing", "postedBy", "amenity"]

// The bar remounts on every URL change (fresh defaults); this keeps its horizontal scroll where the user left it.
let scrollX = 0

/** One scrollable row of filters (Amazon style), with an arrow over each edge that has more to show. Every change goes straight into the URL; text boxes apply on Enter or blur. */
export function FilterBar({ sp, cities }: { sp: SP; cities: City[] }) {
  const router = useRouter()
  const one = (k: string) => sp[k]?.[0] ?? ""

  const { ref: row, more, measure, scrollBy } = useScrollRow()
  useLayoutEffect(() => {
    row.current?.scrollTo({ left: scrollX })
  }, [row])
  const scroll = (dir: number) => scrollBy(dir * row.current!.clientWidth * 0.7)

  function apply(changes: Record<string, string | string[] | null>) {
    const u = new URLSearchParams()
    for (const [k, vs] of Object.entries(sp)) if (k !== "page" && !(k in changes)) vs.forEach((v) => u.append(k, v))
    for (const [k, v] of Object.entries(changes)) [v ?? []].flat().filter(Boolean).forEach((x) => u.append(k, x))
    router.push(`/properties${u.size ? `?${u}` : ""}`, { scroll: false })
  }

  const text = (name: string) => ({
    name,
    defaultValue: one(name),
    onKeyDown: (e: React.KeyboardEvent<HTMLInputElement>) => e.key === "Enter" && e.currentTarget.blur(),
    onBlur: (e: React.FocusEvent<HTMLInputElement>) => e.target.value.trim() !== one(name) && apply({ [name]: e.target.value.trim() }),
  })

  const amenities = sp.amenity ?? []
  const active = FILTER_KEYS.reduce((n, k) => n + (sp[k]?.filter(Boolean).length ?? 0), 0)

  return (
    <div className="relative -mx-4">
      <div
        ref={row}
        onScroll={(e) => {
          scrollX = e.currentTarget.scrollLeft
          measure()
        }}
        // relative: the selects' hidden absolute inputs must be clipped by this scroller, not widen the page
        className="relative flex scroll-px-14 items-center gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none] [&>*]:shrink-0"
      >
        <Input type="search" placeholder="Locality or keyword…" aria-label="Search" className="w-48" {...text("q")} />
        <div className="w-36">
          <Choice name="category" any="Buy or rent" label="Looking to" defaultValue={one("category")} items={CATEGORIES} onValueChange={(v) => apply({ category: v })} />
        </div>
        <StateCityPicker
          cities={cities}
          defaultState={one("state")}
          defaultCity={one("city")}
          className="w-80 grid-cols-2"
          onChange={(state, city) => apply({ state, city })}
        />
        <div className="w-40">
          <Choice name="type" any="Property type" label="Property type" defaultValue={one("type")} items={PROPERTY_TYPES} onValueChange={(v) => apply({ type: v })} />
        </div>
        <Input type="number" min={0} placeholder="Min ₹" aria-label="Min budget" className="w-28" {...text("min")} />
        <Input type="number" min={0} placeholder="Max ₹" aria-label="Max budget" className="w-28" {...text("max")} />
        <div className="w-28">
          <Choice name="bhk" any="BHK" label="BHK" defaultValue={one("bhk")} items={BHK} onValueChange={(v) => apply({ bhk: v })} />
        </div>
        <div className="w-40">
          <Choice name="furnishing" any="Furnishing" label="Furnishing" defaultValue={one("furnishing")} items={FURNISHING} onValueChange={(v) => apply({ furnishing: v })} />
        </div>
        <div className="w-36">
          <Choice name="postedBy" any="Posted by" label="Posted by" defaultValue={one("postedBy")} items={ACCOUNT_TYPES} onValueChange={(v) => apply({ postedBy: v })} />
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button variant="outline" />}>
            Amenities{amenities.length > 0 && ` (${amenities.length})`} <ChevronDown />
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-48">
            {AMENITIES.map((a) => (
              <DropdownMenuCheckboxItem
                key={a}
                checked={amenities.includes(a)}
                onCheckedChange={(on) => apply({ amenity: on ? [...amenities, a] : amenities.filter((x) => x !== a) })}
              >
                {a}
              </DropdownMenuCheckboxItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
        <div className="w-44">
          <Choice name="sort" label="Sort by" defaultValue={one("sort") || "newest"} items={SORTS} onValueChange={(v) => apply({ sort: v === "newest" ? null : v })} />
        </div>
        {(active > 0 || one("q")) && (
          <Link href="/properties" scroll={false} className={buttonVariants({ variant: "ghost" })}>
            <X /> Clear{active > 0 && ` (${active})`}
          </Link>
        )}
      </div>
      {more.left && <Arrow side="left" onClick={() => scroll(-1)} />}
      {more.right && <Arrow side="right" onClick={() => scroll(1)} />}
    </div>
  )
}

function Arrow({ side, onClick }: { side: "left" | "right"; onClick: () => void }) {
  const left = side === "left"
  return (
    // the fade lets clicks through; only the button takes them
    <div
      className={cn(
        "pointer-events-none absolute inset-y-0 flex w-20 items-center from-background from-60% to-transparent px-4",
        left ? "left-0 bg-gradient-to-r" : "right-0 justify-end bg-gradient-to-l"
      )}
    >
      <Button variant="outline" size="icon" className="pointer-events-auto rounded-full shadow-card" onClick={onClick} aria-label={left ? "Previous filters" : "More filters"}>
        {left ? <ChevronLeft /> : <ChevronRight />}
      </Button>
    </div>
  )
}
