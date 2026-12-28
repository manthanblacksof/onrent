"use client"

import Image from "next/image"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useScrollRow } from "@/hooks/use-scroll-row"
import { cn } from "@/lib/utils"

/** Listing photos: native scroll-snap (finger swipe) plus arrows. One photo per view on phones, two from sm up. */
export function PhotoCarousel({ photos, title }: { photos: { path: string; url: string }[]; title: string }) {
  const { ref, more, measure, scrollBy } = useScrollRow()
  const single = photos.length === 1
  const step = (dir: number) => {
    const slide = ref.current?.firstElementChild
    if (slide) scrollBy(dir * (slide.clientWidth + 8)) // 8 = gap-2
  }
  const arrow = "absolute top-1/2 size-10 -translate-y-1/2 rounded-full bg-background/90 shadow-card active:not-aria-[haspopup]:-translate-y-1/2"

  return (
    <div role="group" aria-roledescription="carousel" aria-label={`${photos.length} photos of ${title}`} className="relative">
      <div
        ref={ref}
        onScroll={measure}
        className="flex h-72 snap-x snap-mandatory gap-2 overflow-x-auto overscroll-x-contain rounded-xl [scrollbar-width:none] sm:h-[440px]"
      >
        {photos.map((g, i) => (
          <div key={g.path} className={cn("relative w-full shrink-0 snap-start overflow-hidden rounded-xl bg-muted", !single && "sm:w-[calc(50%-4px)]")}>
            <Image
              src={g.url}
              alt={i === 0 ? title : `${title}, photo ${i + 1}`}
              fill
              priority={i === 0}
              sizes={single ? "100vw" : "(min-width: 640px) 50vw, 100vw"}
              className="object-cover"
            />
            {!single && (
              <span className="absolute right-3 bottom-3 rounded-full bg-scrim/60 px-2 py-0.5 text-xs font-medium text-on-scrim">
                {i + 1} / {photos.length}
              </span>
            )}
          </div>
        ))}
      </div>
      {more.left && (
        <Button variant="outline" size="icon" className={cn(arrow, "left-3")} onClick={() => step(-1)} aria-label="Previous photo">
          <ChevronLeft className="size-5" />
        </Button>
      )}
      {more.right && (
        <Button variant="outline" size="icon" className={cn(arrow, "right-3")} onClick={() => step(1)} aria-label="Next photo">
          <ChevronRight className="size-5" />
        </Button>
      )}
    </div>
  )
}
