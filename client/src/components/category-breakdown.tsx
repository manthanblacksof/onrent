import { BedDouble, Briefcase, Home, KeyRound, LandPlot } from "lucide-react"
import { CATEGORIES, type Category, type CategoryCounts } from "@/lib/catalog"
import { cn } from "@/lib/utils"

const STYLE: Record<Category, { icon: typeof Home; tint: string; bar: string }> = {
  SALE: { icon: Home, tint: "bg-sky-500/10 text-sky-600", bar: "bg-sky-500" },
  RENT: { icon: KeyRound, tint: "bg-emerald-500/10 text-emerald-600", bar: "bg-emerald-500" },
  COMMERCIAL: { icon: Briefcase, tint: "bg-violet-500/10 text-violet-600", bar: "bg-violet-500" },
  PLOT: { icon: LandPlot, tint: "bg-amber-500/10 text-amber-600", bar: "bg-amber-500" },
  PG: { icon: BedDouble, tint: "bg-rose-500/10 text-rose-600", bar: "bg-rose-500" },
}

/** One tile per category (Buy, Rent, Commercial, Plots, PG / Co-living) with its count and share of the total. */
export function CategoryBreakdown({ counts, className }: { counts: CategoryCounts; className?: string }) {
  const total = CATEGORIES.reduce((n, c) => n + (counts[c.value] ?? 0), 0) || 1
  return (
    <div className={cn("grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5", className)}>
      {CATEGORIES.map(({ value, label }) => {
        const { icon: Icon, tint, bar } = STYLE[value]
        const n = counts[value] ?? 0
        return (
          <div key={value} className="rounded-lg border bg-background p-3">
            <div className="flex min-h-9 items-center gap-2">
              <span className={cn("grid size-8 shrink-0 place-items-center rounded-md", tint)}>
                <Icon className="size-4" />
              </span>
              <span className="text-sm leading-tight text-muted-foreground">{label}</span>
            </div>
            <p className="mt-2 text-2xl font-semibold tabular-nums">{n.toLocaleString("en-IN")}</p>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
              <div className={cn("h-full rounded-full", bar)} style={{ width: `${(n / total) * 100}%` }} />
            </div>
          </div>
        )
      })}
    </div>
  )
}
