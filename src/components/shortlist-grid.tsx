"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Heart } from "lucide-react"
import { PropertyCard } from "@/components/property-card"
import { buttonVariants } from "@/components/ui/button"
import { useShortlist } from "@/hooks/use-shortlist"
import { api } from "@/lib/api"
import type { Paged, Property } from "@/lib/catalog"

// Shortlist ids live in localStorage, so this fetches in the browser. Listings that went offline drop out.
export function ShortlistGrid() {
  const { list } = useShortlist()
  const [items, setItems] = useState<Property[]>()
  const [error, setError] = useState(false)
  const key = [...list].sort().join(",")

  useEffect(() => {
    if (!key) return
    const ids = key.split(",")
    const u = new URLSearchParams({ pageSize: "50" })
    ids.slice(0, 50).forEach((id) => u.append("ids", id))
    let live = true
    api<Paged<Property>>(`/properties?${u}`)
      .then((r) => live && setItems(r.items))
      .catch(() => live && setError(true))
    return () => {
      live = false
    }
  }, [key])

  // un-hearting on this page removes the card right away
  const shown = key ? items?.filter((p) => list.includes(p.id)) : []

  if (error) return <p className="text-muted-foreground">Couldn&apos;t load your shortlist. Try again in a moment.</p>
  if (!shown)
    return (
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {list.slice(0, 4).map((id) => (
          <div key={id} className="surface aspect-[3/4] animate-pulse" />
        ))}
      </div>
    )
  if (!shown.length)
    return (
      <div className="surface flex flex-col items-center gap-3 p-12 text-center">
        <Heart className="size-8 text-muted-foreground" />
        <p className="font-medium">Nothing saved yet</p>
        <p className="text-sm text-muted-foreground">Tap the heart on any property to keep it here.</p>
        <Link href="/properties" className={buttonVariants({ variant: "outline" })}>
          Browse properties
        </Link>
      </div>
    )
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
      {shown.map((p) => (
        <PropertyCard key={p.id} p={p} />
      ))}
    </div>
  )
}
