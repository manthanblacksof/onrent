"use client"

import { useEffect, useState } from "react"
import { SlidersHorizontal, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

/**
 * Browse filters: a slide-in sidebar below lg (opened by the "Filters" button), a normal sticky column on desktop.
 * The filter form is rendered once, as children, so there are no duplicate fields or ids.
 */
export function FilterDrawer({ active, children }: { active: number; children: React.ReactNode }) {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false)
    document.addEventListener("keydown", onKey)
    document.body.style.overflow = "hidden" // no page scroll behind the panel
    return () => {
      document.removeEventListener("keydown", onKey)
      document.body.style.overflow = ""
    }
  }, [open])

  return (
    <>
      <Button variant="outline" className="w-full lg:hidden" onClick={() => setOpen(true)} aria-expanded={open} aria-controls="filters">
        <SlidersHorizontal /> Filters{active > 0 && ` (${active})`}
      </Button>

      {/* backdrop (mobile only) */}
      <div
        aria-hidden
        onClick={() => setOpen(false)}
        className={cn("fixed inset-0 z-50 bg-black/40 transition-opacity lg:hidden", open ? "opacity-100" : "pointer-events-none opacity-0")}
      />

      <aside
        id="filters"
        aria-label="Filters"
        // Submitting closes it: the results reload behind it.
        onSubmit={() => setOpen(false)}
        className={cn(
          "max-lg:fixed max-lg:inset-y-0 max-lg:left-0 max-lg:z-50 max-lg:w-[85%] max-lg:max-w-sm max-lg:overflow-y-auto max-lg:bg-background max-lg:shadow-xl max-lg:transition-transform",
          open ? "max-lg:translate-x-0" : "max-lg:invisible max-lg:-translate-x-full", // invisible: closed panel leaves the tab order
          "lg:sticky lg:top-24 lg:self-start"
        )}
      >
        <div className="flex items-center justify-between border-b px-5 py-3 lg:hidden">
          <p className="font-semibold">Filters</p>
          <Button variant="ghost" size="icon" onClick={() => setOpen(false)} aria-label="Close filters">
            <X />
          </Button>
        </div>
        {children}
      </aside>
    </>
  )
}
