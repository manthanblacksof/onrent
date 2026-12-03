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

  return (
    <div className="group surface surface-interactive relative overflow-hidden">
      <Link href={`/properties/${p.id}`} className="block">
        <div className="relative aspect-[4/3] overflow-hidden bg-muted">
          <Image
            src={p.images[0]?.url ?? ""}
            alt={p.title}
            fill
            sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
            className="object-cover transition duration-500 group-hover:scale-105"
          />
          <Badge className="absolute top-3 left-3 bg-background/90 text-foreground">{categoryLabel(p.category)}</Badge>
        </div>
        <div className="space-y-2 p-4">
          <div className="flex items-baseline gap-1">
            <span className="text-lg font-semibold">{formatPrice(p.price)}</span>
            {isMonthly(p.category) && <span className="text-sm text-muted-foreground">/month</span>}
          </div>
          <h3 className="line-clamp-1 font-medium">{p.title}</h3>
          <p className="flex items-center gap-1 text-sm text-muted-foreground">
            <MapPin className="size-3.5" /> {p.locality}, {p.city}
          </p>
          <div className="flex gap-4 border-t pt-3 text-sm text-muted-foreground">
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
      <div className="px-4 pb-4">
        <Link href={`/properties/${p.id}#enquire`} className={buttonVariants({ variant: "secondary", className: "w-full hover:bg-foreground/10" })}>
          <MessageSquare /> Enquire now
        </Link>
      </div>
      <button
        onClick={() => toggle(p.id)}
        aria-label={saved ? "Remove from favorites" : "Add to favorites"}
        aria-pressed={saved}
        className="absolute top-3 right-3 grid size-9 place-items-center rounded-full bg-background/90 shadow-card transition hover:scale-110"
      >
        <Heart className={cn("size-4", saved && "fill-favorite text-favorite")} />
      </button>
    </div>
  )
}
