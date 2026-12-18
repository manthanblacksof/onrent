"use client"

import Image from "next/image"
import Link from "next/link"
import { BedDouble, Heart, MapPin, MessageSquare, Ruler } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import { useShortlist } from "@/hooks/use-shortlist"
import { categoryLabel, isMonthly, type Property } from "@/lib/catalog"
import { cn, formatPrice } from "@/lib/utils"

export function PropertyCard({ p }: { p: Property }) {
  const { has, toggle } = useShortlist()
  const saved = has(p.id)

  // @container: below 11rem wide (3-up on phones) the card drops specs + button and shrinks text
  return (
    <div className="group relative @container overflow-hidden rounded-md bg-card text-card-foreground shadow-[0_2px_10px_-2px_oklch(0_0_0/0.14)] ring-1 ring-foreground/10 transition hover:shadow-card-hover hover:ring-transparent">
      <Link href={`/properties/${p.id}`} className="block">
        <div className="relative aspect-[4/3] overflow-hidden bg-muted">
          <Image
            src={p.images[0]?.url ?? ""}
            alt={p.title}
            fill
            sizes="(min-width: 1024px) 25vw, 33vw"
            className="object-cover transition duration-500 group-hover:scale-105"
          />
          <Badge className="absolute top-3 left-3 bg-background/90 text-foreground @max-[11rem]:top-1.5 @max-[11rem]:left-1.5 @max-[11rem]:h-4 @max-[11rem]:px-1.5 @max-[11rem]:text-[10px]">{categoryLabel(p.category)}</Badge>
        </div>
        <div className="space-y-2 p-3 sm:p-4 @max-[11rem]:space-y-0.5 @max-[11rem]:p-2">
          <div className="flex items-baseline gap-1">
            <span className="text-lg font-semibold @max-[11rem]:text-sm">{formatPrice(p.price)}</span>
            {isMonthly(p.category) && <span className="text-sm text-muted-foreground @max-[11rem]:text-[10px]">/mo<span className="@max-[11rem]:hidden">nth</span></span>}
          </div>
          <h3 className="line-clamp-1 font-medium @max-[11rem]:text-xs">{p.title}</h3>
          <p className="flex items-center gap-1 text-sm text-muted-foreground @max-[11rem]:text-[11px]">
            <MapPin className="size-3.5 shrink-0 @max-[11rem]:size-3" /> <span className="truncate">{p.locality}, {p.city}</span>
          </p>
          <div className="flex flex-wrap gap-x-4 gap-y-1 border-t pt-3 text-sm text-muted-foreground @max-[11rem]:hidden">
            {p.bhk && (
              <span className="flex items-center gap-1">
                <BedDouble className="size-4" /> {p.bhk} BHK
              </span>
            )}
            <span className="flex items-center gap-1">
              <Ruler className="size-4" /> {p.areaSqft.toLocaleString("en-IN")} sq.ft
            </span>
          </div>
        </div>
      </Link>
      <div className="px-3 pb-3 sm:px-4 sm:pb-4 @max-[11rem]:hidden">
        <Link href={`/properties/${p.id}#enquire`} className={buttonVariants({ variant: "secondary", className: "w-full hover:bg-foreground/10" })}>
          <MessageSquare /> Enquire now
        </Link>
      </div>
      <button
        onClick={() => toggle(p.id)}
        aria-label={saved ? "Remove from favorites" : "Add to favorites"}
        aria-pressed={saved}
        // Bottom-right of the photo: the photo is 4:3, so its bottom edge is 75% of the card width (cqw)
        className="absolute top-[calc(75cqw-2.5rem)] right-3 grid size-7 place-items-center rounded-full bg-background/90 shadow-card transition hover:scale-110 @max-[11rem]:top-[calc(75cqw-1.875rem)] @max-[11rem]:right-1.5 @max-[11rem]:size-6"
      >
        <Heart className={cn("size-3.5 @max-[11rem]:size-3", saved && "fill-favorite text-favorite")} />
      </button>
    </div>
  )
}
