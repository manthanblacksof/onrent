"use client"

import { useRef } from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { PropertyCard } from "@/components/property-card"
import { Button } from "@/components/ui/button"
import type { Property } from "@/lib/catalog"

// Native scroll-snap carousel; buttons just scroll by one viewport.
export function PropertyCarousel({ items }: { items: Property[] }) {
  const ref = useRef<HTMLDivElement>(null)
  const scroll = (dir: number) => ref.current?.scrollBy({ left: dir * ref.current.clientWidth, behavior: "smooth" })

  return (
    <div className="relative">
      <div ref={ref} className="-mx-4 flex snap-x snap-mandatory gap-6 overflow-x-auto scroll-px-4 px-4 pb-2 [scrollbar-width:none]">
        {items.map((p) => (
          <div key={p.id} className="w-[85%] shrink-0 snap-start sm:w-[calc(50%-12px)] lg:w-[calc(33.333%-16px)]">
            <PropertyCard p={p} />
          </div>
        ))}
      </div>
      <div className="mt-4 flex justify-end gap-2">
        <Button variant="outline" size="icon" onClick={() => scroll(-1)} aria-label="Previous">
          <ChevronLeft />
        </Button>
        <Button variant="outline" size="icon" onClick={() => scroll(1)} aria-label="Next">
          <ChevronRight />
        </Button>
      </div>
    </div>
  )
}
